# Architecture

Clinic Queue is one Node.js process with one SQLite file. A small clinic has a handful of rooms and a few hundred queue events a day, so a single process with SQLite in WAL mode carries the load comfortably, and it keeps the system easy to run on a clinic's own machine or a small VM. The queue's append-only event log is the source of truth; everything a screen shows is a projection of it.

```mermaid
flowchart LR
  subgraph Browsers
    P[Patient phone]
    D[Front desk]
    R[Doctor room]
    T[Waiting-room TV]
  end
  subgraph API["API process (Hono on Node.js)"]
    H[HTTP routes and guards]
    Q[Queue service]
    E["decide + reduce (pure)"]
    PR[Projections: display, staff, patient]
    F[Fan-out]
    O[Outbox dispatcher]
  end
  DB[(SQLite: events, catalog, appointments, outbox, audit)]
  N[TNotifier port: console outbox]
  P & D & R -->|JSON over HTTP| H
  H --> Q --> E
  Q -->|one transaction| DB
  Q --> F --> PR -->|Server-Sent Events| P & D & R & T
  O --> DB
  O --> N
```

| Package | Holds |
| --- | --- |
| `packages/contracts` | Keys (`ROLE`, `TICKET_STATUS`, `QUEUE_EVENT`, ...), zod input schemas, wire types for every view, API paths and clinic time helpers. The API and the web app import the same definitions |
| `api/src/queue` | The queue engine: state types, `decide`, the reducer, the ordering policy and walk-in slot assignment. No I/O |
| `api/src/queue-app` | The application layer around the engine: event store, day plan, read models, the queue service, replay |
| `api/src/waiting`, `api/src/noshow` | Wait simulation and the no-show and overbooking model. Pure functions |
| `api/src/projections` | What each audience may see: TV, staff and patient views |
| `api/src/appointments`, `auth`, `catalog`, `notify`, `audit`, `realtime`, `insights` | Booking and check-in, tokens and sessions, clinics and schedules, the outbox, the audit log, SSE fan-out, insight read models |
| `api/src/platform` | Config, logger and redaction, SQLite access and migrations, HMAC signing and PIN hashing, HTTP error mapping |
| `web/src` | React app: `features/<screen>/` with `_components` and `_hooks`, shared `components/`, `messages/` in two languages, `styles/tokens.css` |

## Write path

Every change to a queue goes through `api/src/queue-app/queue-service.ts`:

1. The route validates the body with the shared zod schema and resolves the staff session and its clinic
2. The service loads today's queue state for the clinic (kept in memory, rebuilt from the log on a miss). On the first read or command of a service day it appends `day_opened`, which freezes the day plan: rooms, doctors, sessions, slot grids and the slots already booked
3. `decide(state, command, { at, actor })` returns either the events to append or a refusal code such as `room_busy` or `skip_limit_reached`. It never throws and never reads a clock or a database
4. One SQLite transaction appends the events, folds them into the new state, updates the read models (appointment statuses, consultation durations), writes any notifications to the outbox and records the audit row
5. After the commit the fan-out publishes the new state to the clinic's SSE channels and the outbox dispatcher is nudged
6. Events are keyed by `(clinic_id, service_date, seq)`. If another writer appended the same `seq` first, the primary key rejects the insert, the service reloads the log and decides again, up to three attempts

Booking, cancelling and checking in go through the same service as system commands (`book_slot`, `release_slot`, `check_in`), so the queue's view of which slots are taken never drifts from the appointments table.

## Queue engine

### Events

The stream is per clinic and service date. Each event carries `seq`, `at`, the actor (staff, patient or system) and a payload.

| Event | Records |
| --- | --- |
| `day_opened` | The frozen plan: rooms, doctors, sessions, slot length and type, booked slots, the queue policy |
| `slot_booked`, `slot_released` | A slot taken or freed during the day |
| `room_opened`, `room_closed` | A doctor starting or ending a session in a room |
| `ticket_issued` | Ticket number, kind (appointment or walk-in), room, patient initials, and the ordering decision: slot key, order basis, taken slot |
| `priority_flagged` | Flag, reason, offset minutes and the resulting sort key |
| `ticket_called`, `ticket_recalled`, `service_started` | The call and the start of the consultation |
| `ticket_skipped` | The new sort key and order sequence after moving the patient back |
| `ticket_transferred` | The new room and reason |
| `ticket_completed`, `ticket_no_show`, `ticket_cancelled` | Terminal outcomes |
| `day_closed` | Every unfinished ticket becomes `unserved`; later commands are refused |

The rule that keeps replay exact: **an event stores every decision that depended on state or policy at the time**. The slot a walk-in received, the sort key after a skip and the offset a flag applied are all in the payload, so the reducer only copies values and never re-derives them. Changing the policy tomorrow cannot change what yesterday's log means.

### Commands and refusals

| Command | Who | Refused when |
| --- | --- | --- |
| Open a room | Doctor, desk, admin | Already open |
| Close a room | Doctor, desk, admin | Not open; a patient is still called or in service |
| Call next | Doctor, desk, admin | Room not open; a patient is already called or in service; nobody waiting |
| Complete and call next | Doctor, desk, admin | Room not open. With nobody in the room it simply calls the next patient |
| Recall | Doctor, desk, admin | The ticket is not the called one; it has been recalled twice already |
| Skip (patient not there) | Doctor, desk, admin | Not called; skipped twice already, so staff record a no-show instead |
| Start the consultation | Doctor, desk, admin | Not called |
| Complete | Doctor, desk, admin | Not called or in service |
| No-show | Doctor, desk, admin | Not waiting or called |
| Cancel | Doctor, desk, admin | Not waiting or called; reason shorter than 3 characters |
| Transfer | Doctor, desk, admin | Unknown room; same room; reason shorter than 3 characters |
| Priority flag | Doctor, desk, admin | Not waiting; the same flag twice; reason shorter than 3 characters |
| Close the day | Admin | Day already closed |

Any command on a finished ticket is refused with `ticket_finished`, and any command after `day_closed` with `day_closed`. Every refusal is a code in `ERROR_CODE` with its own HTTP status and copy, so the desk sees why an action did not happen rather than a generic error.

### Ticket lifecycle

`waiting` to `called` to `in_service` to `done` is the normal path, and a doctor may also complete straight from `called`. From `called`, a recall stays `called` and a skip goes back to `waiting` a few places later. A no-show or a cancellation ends a ticket that is waiting or called. `unserved` is set only by `day_closed`. `done`, `no_show`, `cancelled` and `unserved` are terminal: the reducer ignores any later event for a terminal ticket, and `decide` refuses commands on one.

### Ordering policy

The waiting line in each room is sorted by the tuple `(sortKey, orderSeq, issueSeq)`.

- **Bookings keep their slot.** A booked patient who checks in no later than the slot start plus the grace window gets the slot start as the sort key, so arriving early does not let anyone jump ahead and arriving a little late does not lose the place
- **Late bookings and walk-ins take the next unbooked slot.** They get the first slot in the room's grid that has not ended yet, is not booked, has not been given to another walk-in, and comes after the previous walk-in's key. Walk-ins therefore take unbooked or released slots first come, first served, and never push a booking back. A booked slot stays reserved for its patient even when that patient has not arrived; an absent booking has no ticket, so the line simply moves up past it. When every slot is taken, walk-ins go after the end of the last session, in arrival order
- **Priority flags move a patient forward by a fixed offset.** Elderly, pregnant and disability flags subtract 20 minutes from the sort key and urgent subtracts 120. The reason is mandatory and recorded in the event and the audit log. A second, smaller flag does not undo a larger one
- **A skip moves the patient back three places**, behind the third waiting patient, using a fresh `orderSeq` or the midpoint between two neighbours with the same key. After two skips the only way forward is a no-show
- **A transfer keeps the sort key** in the new room, so a patient sent from the doctor to the procedure room is not penalised for the move

| Policy value | Default |
| --- | --- |
| Grace window | 10 minutes |
| Offsets | elderly 20, pregnant 20, disability 20, urgent 120 minutes |
| Requeue places after a skip | 3 |
| Recalls, skips | 2 each |
| "Almost your turn" message | At position 3 |

The policy is stored per clinic (`clinics.policy_json`, validated with the shared zod schema when it is read) and copied into `day_opened`, so a change would apply from the next service day. There is no screen or endpoint to edit it yet, so every seeded clinic runs these defaults. `api/test/queue/queue-ordering.test.ts` runs a day with a different grace window, elderly offset and requeue distance to show that the engine takes the values from the policy, not from constants.

### Replay

`replay(events)` folds a log into state and `replayUntil(events, seq)` stops at any earlier event. The audit screen uses it to show the queue as it stood at any moment of the day, and the property tests use it to check that the stored log and the live state never disagree.

### What the property tests check

`api/test/queue/queue-properties.test.ts` drives the engine with random command sequences from fast-check (bookings and releases, walk-ins, check-ins, flags, calls, recalls, skips, transfers, completions, no-shows, cancellations, room changes and day close), 300 runs for each of the three properties, and checks after every step:

- Ticket numbers are unique, and a room never has more than one called or in-service patient
- A ticket that has ended never changes again
- "Call next" always takes the head of the line
- Walk-ins without a flag are served in arrival order, and a booking stays ahead of every unflagged walk-in who arrived after its slot time
- A flag needs a reason and never moves a patient back; a skip puts the patient exactly at place `min(3, others waiting) + 1`
- After `day_closed` every ticket has exactly one ending and an end time
- Replaying the whole log gives the live state, and replaying the log up to any earlier event gives the live state recorded at that moment

Mutating the ordering rule or the skip placement during development made these properties fail, which is how their strength was checked.

Example tests sit beside the properties. `api/test/queue/queue-refusals.test.ts` asserts every refusal code `decide` can return (19 codes in 28 cases), and `api/test/queue/queue-day.test.ts` runs one ordinary day through every queue action and checks that its log holds all 16 event types and replays to the live state.

## Wait ranges

A patient sees "35 to 45 minutes", not "40 minutes". The range is the 50th and 90th percentile of a simulated wait.

1. **Samples.** Consultation durations, measured from call to completion, from the room's doctor over the last 14 days, newest 120 at most. With fewer than 8, the clinic's pooled durations are used; with fewer than 8 there too, a prior shaped around the session's slot length. The patient page says which basis was used
2. **Simulation.** 1,000 runs. Each run draws the remaining time of the current consultation from past durations longer than the time already spent (a consultation that has run 12 minutes is not about to finish in 2), then adds one drawn duration per patient ahead
3. **Quantiles.** For each position the 50th and 90th percentiles are read from the simulated totals. Percentiles of a sum are not the sum of percentiles, which is why this is simulated rather than added up; a unit test pins the difference
4. **Display.** The low end is rounded down and the high end up to 5 minutes, never a zero-width range. A range that starts at zero reads "less than 10 minutes" rather than "0 to 10 minutes"
5. **Honesty rules.** No estimate is shown while the doctor has not opened the room; the TV and the patient page say "Dokter belum mulai" instead. The random seed is derived from the clinic, room and event sequence, so the same queue state always shows the same range and the numbers do not jitter between refreshes

## No-shows and overbooking

The insights screen counts booked appointments with a recorded outcome over the last 60 days, per slot type (general, follow-up, dental, children). Raw rates from small groups are noisy, so each slot type's rate is shrunk toward the clinic's pooled rate with a Beta prior worth 20 bookings: `(noShows + clinicRate * 20) / (booked + 20)`.

For each upcoming session the advice uses a newsvendor rule. With `B` bookings and show probability `p`, the number of patients who come is binomial. An idle slot costs 1 and an overflow patient costs 2, so the critical ratio is 2/3: one more booking is advised while the probability that at least one slot would otherwise stay empty, `P(shows <= capacity - 1)`, is above 2/3. Extra bookings are capped at the smaller of two per session and 15 percent of capacity rounded down, so a session needs at least 7 slots before any extra booking is advised, and the screen shows the overflow risk and the expected overflow it accepts. The advice is never applied automatically; the booking page always respects capacity.

## Check-in

- **At the desk.** The desk checks in a booking from today's list, or registers a walk-in with an optional priority flag and reason
- **Self check-in.** The desk screen shows a QR code that links to `/check-in` with a signed key. A key is valid for 2 minutes and a new one appears every minute, so a photo forwarded from home stops working. A booked patient enters the booking code and the last four digits of their phone number; a walk-in fills in their details and picks a room
- **Guessing limits.** A booking code stops accepting self check-in after 5 wrong attempts within 15 minutes, and a QR key stops accepting booking codes after 20 wrong attempts during its 2-minute life. Both answer `429 too_many_attempts` and send the patient to the desk, where check-in still works. The counters live in the API process's memory (`api/src/auth/attempt-limiter.ts`), like the live updates
- **Late or early.** Arrival time against the slot decides the ordering basis, as described above, and the basis is shown to staff ("Janji temu", "Datang langsung, setelah sesi") so a complaint about the order can be answered from the screen

## Real-time updates

| Stream | Audience | Content |
| --- | --- | --- |
| `GET /api/public/clinics/:slug/display/stream` | TV, no sign-in | Display view: ticket numbers, initials, rooms, recent calls. `?rooms=` limits it to some rooms for a screen in one corridor |
| `GET /api/public/status/stream?token=` | One patient | That patient's status view only |
| `GET /api/clinics/:clinicId/queue/stream` | Signed-in staff of that clinic | Staff view with names, masked phone numbers and wait ranges |

Each committed change publishes the new state to the clinic's channels; every open stream projects its own view from it and sends a full snapshot with the event `seq` as the SSE id. Snapshots rather than diffs keep the clients simple and make a missed message harmless: the next one is complete. Streams send a ping every 15 seconds, suggest a 3-second retry, and unsubscribe when the client disconnects. A patient's stream closes when the status link expires. The web app keeps one `EventSource` per screen and shows "Live", "Connecting" or "Reconnecting"; the TV also re-reads the snapshot after a reconnect and announces only calls made in the last two minutes, oldest first, one at a time.

## Notifications

The planner turns queue events into notification intents: checked in with the ticket number, almost your turn (position 3), called, recalled and transferred. Booking confirmations and the day-before reminders come from the booking service and the reminder action on the desk. Intents become rows in `outbox` inside the same transaction as the events, with a unique `(clinic_id, dedupe_key)` so a retried command cannot send a message twice. Only patients who gave WhatsApp consent get messages, and the templates in `api/src/messages/notifications/message.ts` never contain a complaint, a diagnosis or a doctor's specialty beyond the room name.

A dispatcher drains the outbox in batches after each commit and every 5 seconds, through the `TNotifier` port. The only adapter is `consoleOutboxNotifier`, which writes a structured log line with the phone number masked and marks the row sent; the desk's "Pesan WhatsApp" tab shows the outbox. A real provider would be a second adapter with the same signature.

## Security and privacy

- **Staff sign-in.** Clinic, username and a 4 to 8 digit PIN. PINs are hashed with scrypt (N = 16384) and a per-PIN salt; an unknown username is checked against a decoy hash so the response time does not reveal which part was wrong. Failed attempts are audited
- **Sessions.** A signed token with staff id, clinic id and role, valid 12 hours, sent as an `HttpOnly`, `SameSite=Strict` cookie (or a bearer header for scripts). Tokens are stateless, so signing out clears the cookie but cannot revoke a copied token before it expires
- **Signing.** HMAC-SHA256 with a separate key derived per purpose (staff session, patient status, check-in key), compared in constant time, with an expiry in every token. A token signed for one purpose is rejected for another
- **Patient status links.** Bound to the clinic, the service date and the ticket or appointment, and valid until the end of that service day in the clinic's time zone. The link is the only way to see the status, which is why the page says so
- **Tenant isolation.** Every staff route is under `/api/clinics/:clinicId/` and the guard refuses a session from another clinic with 403. Every repository read takes the clinic id, so an id from another clinic in a valid path returns 404. SSE channels are per clinic
- **What leaves the building.** The TV shows ticket numbers and initials. Patient views contain only the patient's own ticket. Staff views mask phone numbers. Logs redact secrets, tokens, PINs, names, phone numbers and e-mail addresses by key and by pattern
- **Audit.** Sign-ins, failed sign-ins, bookings, cancellations, check-ins, every queue action with its reason, catalog changes and reminder sends are written to `audit_log` with the actor and request id. So is the first opening of each patient status link, by page or by stream: one row per ticket or booking with the patient as the actor and no personal data, so staff can see whether a link was used without a row for every refresh
- **Headers.** Hono's secure-headers middleware sets the standard protective headers. There is no content security policy yet

## Data model

| Table | Holds |
| --- | --- |
| `clinics` | Slug, name, city, time zone (WIB, WITA or WIT as fixed offsets), queue policy |
| `doctors`, `rooms`, `schedules`, `staff` | The catalog. A room has a ticket prefix letter; a schedule is a weekly session with slot length and slot type |
| `patients` | Name, phone number, birth year and WhatsApp consent, per clinic |
| `appointments` | Booking code, slot, status and outcome. A partial unique index allows one active booking per room and slot |
| `queue_events` | The event log, primary key `(clinic_id, service_date, seq)` |
| `consultations` | Read model of call-to-completion durations per doctor, for wait estimates and insights |
| `audit_log` | Who did what, when, with which request id |
| `outbox` | Messages to send, with a per-clinic unique dedupe key |

Migrations live in `api/migrations/` and run forward only at start-up.

## Web app

- One React app serves every audience. Each screen is its own lazily loaded chunk, so a patient's phone downloads the shared runtime plus the status page, not the staff consoles
- Server state lives in TanStack Query; live screens replace their data with each SSE snapshot
- Every sentence comes from `web/src/messages/<feature>/message.ts` in Bahasa Indonesia and English with the same keys (a test enforces that), and the ID/EN toggle is remembered per device
- It is an installable PWA: a manifest with maskable icons and a service worker that caches the app shell and hashed assets but never `/api/` or `/health`, so queue data is never served stale
- The TV type below the header comes from a TV type scale in `web/src/styles/tokens.css`: each step is a `clamp()` of the viewport height and width with a rem floor, so the page looks the same at 1440 by 900 and grows on a taller screen
- The TV page asks for one tap ("Mulai") because browsers only allow sound after a user gesture. It then keeps the screen awake with the Wake Lock API, offers full screen, hides an idle cursor and announces calls with a three-note chime and the Web Speech API in Indonesian (`id-ID`), using an Indonesian voice when the device has one. Numbers are spoken as words ("A, dua belas"), so the announcement does not depend on how a voice reads digits

## Seed and demo clock

`npm run db:reset` creates two fictional clinics and simulates 21 days of history and today up to the demo clock, by driving the real queue service with a manual clock: patients book, arrive early or late, step out, get flagged, transferred, skipped and served with randomised durations. A fixed random seed makes the simulated patients and outcomes repeatable for the same clock (record ids are random). Seven days of future bookings fill the booking page and the overbooking advice. With `CLOCK_START` set, the server's clock starts at that moment and runs forward in real time, so a demo always opens on a busy weekday morning.
