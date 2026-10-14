# Status

Version 0.1.0. A working prototype that runs locally on synthetic data. It has not been deployed, has not been used by a clinic, and no real patient data has ever been in it.

## Quality gates

Results from the last full run on Windows 11 (Node.js 24.19, AMD Ryzen 9 4900H laptop), at most two test workers:

| Gate | Command | Result |
| --- | --- | --- |
| Lint | `npm run lint` | Biome clean on 286 files, no em or en dash in 308 tracked text files, and no function without an explicit return type in 266 TypeScript files |
| Types | `npm run typecheck` | `tsc --noEmit` clean in all four workspaces (contracts, api, web, e2e) |
| API tests | `npm run test:api` | 21 files, 114 tests passed, about 12 seconds |
| Web tests | `npm run test:web` | 8 files, 26 tests passed, about 10 seconds |
| Build | `npm run build` | Vite production build and the rolldown API bundle succeed |
| End to end | `npm run test:e2e` | 3 Playwright journeys passed in Google Chrome against the production build |
| Screenshots | `npm run screenshots` | 5 PNGs in `docs/screenshots/`, reviewed by eye |
| Compose | `npm run compose:config` | `docker compose config` accepts the file; no container was built or started |

`npm test` runs the API and web suites: 29 files, 140 tests. Nothing in them uses the network, Docker, a GPU or an API key.

## What is implemented

- Multi-clinic catalog: doctors, rooms with ticket prefixes, weekly sessions with slot length and slot type, staff with roles (admin, desk, doctor) and PINs
- Online booking with slot availability, booking codes, a signed status link, cancellation through the link, and one active booking per slot enforced by a unique index
- Check-in at the desk, walk-in registration with priority flags and reasons, and self check-in through a rotating QR key (booking code plus the last four phone digits, or walk-in details), with limits on wrong guesses per booking code and per QR key
- The event-sourced queue engine: 16 event types, every queue action (call next, complete and call next, recall, skip, start, complete, no-show, cancel, transfer, flag, open and close room, close day), a written ordering policy, replay to any point of the day
- Wait ranges from a Monte Carlo simulation over each doctor's recent consultation lengths, with fallbacks and a stated basis
- No-show rates per slot type with shrinkage, and newsvendor overbooking advice per upcoming session
- Server-Sent Events for the TV, each patient, and staff; snapshots per audience
- Notification outbox with WhatsApp-style templates, consent, dedupe keys, a dispatcher and a console adapter behind the `TNotifier` port
- Privacy: initials only on the TV, masked phone numbers on staff screens, signed and expiring tokens with purpose-bound keys, tenant isolation on every route and query, an audit log of every change staff make and of the first view of each ticket's or booking's status
- Web app: patient booking and live status (mobile first), front desk console, doctor console, insights, audit with replay, settings, and the TV display with chime, Indonesian speech, wake lock, full screen, cursor hiding and a type scale that grows with the screen. Installable as a PWA, ID/EN toggle
- Structured JSON logs with redaction (messages and stack traces of errors included), the error envelope, `GET /health` with the version, configuration that refuses an unsafe production secret

## How it is tested

| Area | Where | What the tests prove |
| --- | --- | --- |
| Queue reducer properties | `api/test/queue/queue-properties.test.ts` (3 tests, 300 fast-check runs each) | Unique ticket numbers, one patient per room, ended tickets never change, calls take the head of the line, walk-ins in arrival order, bookings ahead of later walk-ins, flag and skip rules, exactly one ending per ticket after day close; replaying the whole log gives the live state, and replaying up to any earlier event gives the live state recorded at that moment |
| Ordering policy | `api/test/queue/queue-ordering.test.ts` (7) | Grace window, late bookings, walk-ins into unbooked slots and after the session, flag offsets, a smaller second flag not undoing the first, and a clinic policy with a different grace window, elderly offset and requeue distance |
| Queue actions | `api/test/queue/queue-actions.test.ts` (10), `api/test/queue/queue-day.test.ts` (2) | Recall and skip limits, transfer, complete and call next, day close, replay; one ordinary day through every queue action, with all 16 event types in its log |
| Queue refusals | `api/test/queue/queue-refusals.test.ts` (28) | Every refusal code `decide` can return (19 codes), each reached by a named sequence of commands |
| Notifications | `api/test/queue/notification-planner.test.ts` (2) | "Almost your turn" sent once and not right after check-in |
| Wait estimation | `api/test/waiting/wait-estimator.test.ts` (8) | Quantiles, constant durations, conditioning on elapsed time, P90 of a sum below the sum of P90s, monotone positions, determinism, rounding, sample fallbacks |
| No-shows and overbooking | `api/test/noshow/overbooking.test.ts` (9) | Binomial values against textbook figures, shrinkage, advice at zero no-shows, the cap, overflow risk, monotonicity in the no-show rate |
| Tenant isolation | `api/test/api/tenant-isolation.test.ts` (5) | Cross-clinic sessions refused, another clinic's ticket unreachable through a valid path, scoped repositories, separate public screens and streams, forged clinic id in a status link rejected |
| Tokens and PINs | `api/test/platform/tokens.test.ts` (4) | Round trip until expiry, tampered payload and signature, wrong secret, wrong purpose, PIN salting |
| Configuration | `api/test/platform/config.test.ts` (4) | Production refuses a missing, short or placeholder secret; empty values are unset; secure defaults |
| SSE | `api/test/api/sse.test.ts` (3), `api/test/platform/broadcaster.test.ts` (2) | A call reaches every TV stream with initials only, a disconnected viewer is unsubscribed, patient and staff streams carry the right view; one failing subscriber does not stop the others |
| HTTP API | `api/test/api/*.test.ts` (health, auth, booking, queue flow, self check-in, its guessing limits, status audit: 23) | Version at `/health`, the error envelope and request id, validation details, no leaked internals, cookie flags, roles, booking and double booking, cancellation, a full patient day, rotating QR expiry, a booking code locked after 5 wrong digits and a QR key after 20 wrong guesses, the first status view audited once per booking or ticket without personal data |
| Logging | `api/test/platform/logger.test.ts` (4) | One JSON object per line with version and request id, redaction by key and pattern, personal data masked in an error's message and stack trace, phone masking |
| Web | `web/src/**/*.test.ts(x)` (26) | 43 text colour pairs at 4.5:1 (every text colour on every light background except two amber pairs, which are pinned as too low and unused) and the TV colour pairs at 7:1; the TV screen rendered with its start overlay, with the colour pair behind every visible text at 7:1; ID and EN copy with the same keys and no dashes; Indonesian number words and announcements; which calls the TV announces and that announcements never overlap; the API client's error handling; the TV room row |
| Journeys | `e2e/tests/journey.spec.ts` (3) | A patient books on a phone and sees the booking; a walk-in is called from the doctor console and both the patient's phone and the TV update live, with no full name on the TV; the desk shows rooms and the rotating QR code |

## Measured

| Measurement | Result | Conditions |
| --- | --- | --- |
| Wait simulation, 1,000 runs (`npm run bench`) | Median 0.6 to 0.7 ms for a line of 5, 1.3 to 1.4 ms for 10, 2.6 to 3.1 ms for 20 across four runs; the slowest single repetition took 4.4 ms (20 patients) | 120 synthetic durations of 6 to 20 minutes, 6 minutes elapsed in the current consultation, 5 warm-up and 20 timed repetitions per line length; Node.js 24.19 through `tsx` on an AMD Ryzen 9 4900H laptop while other builds were running |
| Seeded demo data | 5,997 queue events over 19 service days, 1,065 appointments, 1,329 consultations, 1,666 patients | Two synthetic clinics, demo clock at 10:24 WIB on a Wednesday, after the screenshot run |
| Web bundle | Shared runtime 379 kB (121 kB gzip); patient status screen 7.3 kB (2.5 kB gzip); TV screen 13.4 kB (5.0 kB gzip) | `vite build`, route-level code splitting |

## Not validated

- Use in a real clinic, with real staff, real patients or real volumes
- Real WhatsApp delivery. The console adapter only logs; no provider, template approval, delivery receipt or opt-out keyword exists
- Browsers other than desktop Google Chrome. Phone layouts are checked in Chrome at 390 by 844, not on physical phones; Safari, Firefox and smart TV browsers are untested
- Legibility on a real TV. The TV layout was checked in desktop Chrome at 1440 by 900 and 1920 by 1080, not on a television read from five metres
- Speech on real TV hardware. Whether an Indonesian voice is installed depends on the device; without one the browser's default voice reads the Indonesian text
- Screen reader behaviour. ARIA roles and live regions are in place, but no screen reader session has been run
- The container image: `Dockerfile` and `docker-compose.yml` are written and the compose file is validated, but the image was never built or run
- Graceful shutdown on Linux. On Windows a signal ends the process immediately, so the shutdown path (close connections, drain the outbox, close the database) has not run
- WITA and WIT clinics. The time helpers support both offsets, but only WIB clinics are seeded and tested
- Load. Nothing has been measured beyond the single-process figures above

## Known limits

- **One process only.** Live updates, the queue state cache and the self check-in guessing counters are in memory, so two API processes would not see each other's changes. The event log's primary key keeps the data correct, but the screens of the second process would go stale
- **Sign-in hardening.** There is no rate limit or lockout on PIN attempts, and sessions are stateless signed tokens, so signing out cannot revoke a copied token before its 12 hours are up
- **Room permissions.** Any signed-in staff member of a clinic can act on any of its rooms; doctors are not bound to their own room
- **Catalog.** Doctors, rooms and sessions can be added but not edited or retired through the app, and changes apply from the next service day because the day plan is frozen when the day opens
- **Queue policy.** Each clinic's grace window, flag offsets and limits are stored and validated, but no screen or endpoint edits them, so every clinic runs the defaults
- **TV access.** The TV page is public by clinic slug. It shows only ticket numbers and initials, but there is no per-device pairing
- **Status links are bearer links.** Anyone holding a patient's link can see their ticket, position and wait, and cancel their booking, until the end of that service day. Only the first view of a ticket's or booking's status is audited
- **Data protection.** There is no retention schedule, export or deletion flow for patient records, outbox messages or the audit log, and no review against Indonesia's personal data protection law (UU PDP) has been done
- **Form errors.** A server-side validation failure is shown as one message above the submit button rather than next to each field
- **TV wake lock.** It is requested when the display starts; if the browser releases it (for example after the tab was hidden), it is not requested again until the page reloads
- **Wait ranges per stream.** Every open stream recomputes its own wait ranges on each change. At the measured cost this is fine for a small clinic, but hundreds of open phones would need a cache per state
- **No content security policy** is set yet
