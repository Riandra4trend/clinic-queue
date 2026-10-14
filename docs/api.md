# HTTP API

JSON over HTTP, served by the API process on port 8080 (Vite proxies `/api` to it in development). Paths are defined once in `packages/contracts/src/paths.ts`, inputs are the zod schemas in `packages/contracts/src/schemas.ts`, and every response body is a wire type from `packages/contracts/src/views-*.ts`.

## Conventions

- Every response carries an `x-request-id` header. A request id sent by the client in that header is kept when it is 8 to 64 letters, digits, underscores or hyphens; otherwise one is generated, and it appears on every log line and audit row for the request
- Errors always have this shape, whatever the status:

```json
{ "error": { "code": "room_busy", "message": "Finish or skip the current patient first.", "details": null, "request_id": "req_cZ-uACF6EEL4rxkP" } }
```

- `code` is one of `ERROR_CODE` in `packages/contracts/src/errors.ts`, mapped to exactly one HTTP status in `api/src/platform/errors.ts`. Validation failures are 422 `validation_error` with `details` as a list of `{ "loc": "patient.phone", "msg": "..." }`. Anything unexpected is 500 `internal_error`, and its real cause goes to the log, never to the client
- Times are epoch milliseconds; service dates are `YYYY-MM-DD` in the clinic's time zone
- Live screens use Server-Sent Events: each message is a full `snapshot` of the view with the event sequence as its id, plus a `ping` every 15 seconds

## Public

No sign-in. Nothing here returns a patient's full name or phone number.

| Method and path | Purpose |
| --- | --- |
| `GET /health`, `GET /api/health` | `{ status, service, version, time }`; `version` is the root `package.json` version |
| `GET /api/demo` | Demo accounts and PIN while demo mode is on; 404 `demo_disabled` otherwise |
| `GET /api/public/clinics` | Clinics with slug, name, city and time zone |
| `GET /api/public/clinics/:slug` | One clinic with its doctors (slot types and weekdays) and rooms, and the clinic's current service date |
| `GET /api/public/clinics/:slug/slots?doctor=&date=` | That doctor's sessions for the day, each with its slots marked available or not |
| `POST /api/public/clinics/:slug/appointments` | Book: `{ doctorId, slotAt, patient: { fullName, phone, birthYear, whatsappConsent } }`. 201 with the booking code, slot, doctor, room and a signed status token; 409 `slot_unavailable` when someone was faster |
| `GET /api/public/clinics/:slug/display` | TV snapshot: rooms, called tickets, next tickets with initials, recent calls. `?rooms=id1,id2` limits it to some rooms |
| `GET /api/public/clinics/:slug/display/stream` | The same view as a stream |
| `GET /api/public/status?token=` | A patient's own status: phase, ticket, room, position, wait range or booking time. The first opening of a link, here or through the stream, writes one `patient.status_viewed` audit row per ticket or booking |
| `GET /api/public/status/stream?token=` | The same view as a stream, closed when the link expires |
| `POST /api/public/status/cancel` | `{ token }`: the patient cancels their booking through their link, which frees the slot |
| `POST /api/public/check-in` | Self check-in with the rotating desk QR key. Either `{ mode: "appointment", key, bookingCode, phoneLast4 }` or `{ mode: "walk_in", key, roomId, patient }`. 201 with the ticket number and a status token. A wrong code or wrong digits are 404 `appointment_not_found`; after 5 wrong attempts for one booking code within 15 minutes, or 20 with one QR key, it is 429 `too_many_attempts` |

## Staff sign-in

| Method and path | Purpose |
| --- | --- |
| `POST /api/auth/login` | `{ clinicSlug, username, pin }`. Sets the `cq_session` cookie (`HttpOnly`, `SameSite=Strict`, 12 hours) and returns the staff identity and clinic. A wrong clinic, username or PIN all give the same 401 `invalid_credentials` |
| `GET /api/auth/me` | The signed-in staff member and clinic |
| `POST /api/auth/logout` | Clears the cookie and audits the sign-out |

The session can also be sent as `Authorization: Bearer <token>`.

## Clinic routes

Everything below sits under `/api/clinics/:clinicId` and needs a session for that clinic: a session from another clinic gets 403 `forbidden`, and an id that belongs to another clinic gets 404. Unless the role column says otherwise, every role (admin, desk, doctor) may call it.

| Method and path | Role | Purpose |
| --- | --- | --- |
| `GET /queue` | All | Staff view of today's queue: rooms, current patients, waiting lines with names, masked phones, ordering basis, flags and wait ranges |
| `GET /queue/stream` | All | The same view as a stream |
| `GET /queue/replay?date=&seq=` | All | The queue as it stood after event `seq`, with the event list for the day |
| `POST /queue/close-day` | Admin | Ends the service day; unfinished tickets become `unserved` |
| `POST /rooms/:roomId/open`, `/close` | All | Start or end a session in the room |
| `POST /rooms/:roomId/call-next` | All | Call the head of the line |
| `POST /rooms/:roomId/complete-and-call-next` | All | Finish the current patient and call the next in one step |
| `POST /tickets/:ticketId/recall`, `/skip`, `/start`, `/complete`, `/no-show` | All | Queue actions on one ticket |
| `POST /tickets/:ticketId/cancel` | All | `{ reason }` |
| `POST /tickets/:ticketId/transfer` | All | `{ toRoomId, reason }` |
| `POST /tickets/:ticketId/flag` | All | `{ flag, reason }` with `flag` one of `elderly`, `pregnant`, `disability`, `urgent` |
| `GET /tickets/:ticketId/status-link` | All | A fresh signed status link to show or print for the patient |
| `GET /appointments?date=` | All | Bookings for a day with their status |
| `POST /appointments/:appointmentId/check-in` | All | Desk check-in of a booking |
| `POST /walk-ins` | All | `{ roomId, fullName, phone, birthYear, whatsappConsent, priority }`; `phone`, `birthYear` and `priority` may be null |
| `GET /check-in-qr` | All | The current self check-in key, when it expires and when to fetch the next one |
| `GET /outbox` | All | Recent simulated WhatsApp messages with masked numbers |
| `POST /reminders` | All | `{ date }`: queue reminders for that day's bookings (consenting patients only) |
| `GET /doctors`, `/rooms`, `/schedules` | All | The catalog |
| `POST /doctors`, `/rooms`, `/schedules` | Admin | Add to the catalog; a schedule that overlaps another in the same room is 409 `schedule_conflict`. Changes apply from the next service day |
| `GET /audit` | Admin, desk | The audit log, newest first |
| `GET /insights/no-show` | All | No-show rates per slot type and overbooking advice for the next 7 days |
| `GET /insights/wait` | All | Consultation length distribution per doctor |

Queue actions return the updated staff view, so the screen that acted does not have to wait for its own stream message.
