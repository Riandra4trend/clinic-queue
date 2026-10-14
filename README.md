# Clinic Queue

Appointments, walk-in check-in and a live, fair queue for small Indonesian clinics. A patient books a slot from their phone, checks in by scanning a QR code at the desk, and watches their place in line update live. The front desk, each doctor's room and the waiting-room TV work from the same queue, and the TV calls the next patient with a chime and a spoken Indonesian announcement.

This is a working prototype on synthetic data. It is not deployed and has not been used in a real clinic; `docs/status.md` says exactly what is and is not validated.

![Waiting-room TV: the called ticket in large type, each room's next tickets with initials only](docs/screenshots/01-tv-queue-display.png)

| Front desk | Doctor console |
| --- | --- |
| ![Front desk console with room queues, the rotating check-in QR code and the walk-in form](docs/screenshots/02-front-desk-console.png) | ![Doctor console with the current patient, one-tap actions and the next patients with wait ranges](docs/screenshots/03-doctor-console.png) |

| Patient status (phone) | No-show insights |
| --- | --- |
| ![Patient status page on a phone: ticket number, position and a wait range](docs/screenshots/04-patient-live-status.png) | ![No-show rates per slot type, consultation lengths per doctor and overbooking advice](docs/screenshots/05-no-show-insights.png) |

## What it does

- **Patients** book a free slot with a doctor without creating an account (name, phone number and birth year; WhatsApp-style messages only with their consent), get a signed status link, check in by scanning the desk QR code and entering their booking code and the last four digits of their phone number, and follow their position and an estimated wait range live. The page turns coral and the phone vibrates when it is their turn
- **The front desk** sees every room's line, checks in bookings, registers walk-ins (with an elderly, pregnant, disability or urgent priority flag and a recorded reason), recalls, skips, transfers, cancels and marks no-shows, and reads the simulated WhatsApp outbox
- **Doctors** open their room, call the next patient, start and finish a consultation in one tap, recall, skip or transfer
- **The TV** shows the called ticket in large type with the room, each room's next two tickets with initials only, and recent calls. It plays a chime and announces "Nomor antrean, A, dua belas. Silakan ke Ruang dua." with the browser's speech engine, keeps the screen awake and hides the cursor
- **The clinic admin** adds doctors, rooms and weekly sessions, reads the audit log, replays the day's queue to any earlier moment, and sees no-show rates per slot type with advice on how many extra bookings a session can take

Under the hood the queue is an event-sourced engine with a written ordering policy (bookings keep their slot within a grace window, walk-ins take the next unbooked slot, priority flags move a patient forward by a fixed offset), waits are simulated from each doctor's recent consultations and shown as a 50 to 90 percent range, and every public screen shows a ticket number and initials only. The design is in `docs/architecture.md`.

## Run it locally

Requirements: Node.js 24 or newer (it uses the built-in `node:sqlite`) and npm. No Docker, database server or API key is needed.

```sh
npm install
cp .env.example .env
```

For a lively demo, open `.env` and set a weekday morning as the demo clock, for example `CLOCK_START=2026-10-14T10:24:00+07:00`. The seed then simulates 21 days of history and today's morning up to that moment, and the server's clock starts there and runs forward in real time. Without it the real time is used, and an evening or a Sunday shows closed rooms.

```sh
npm run db:reset
npm run dev:api
npm run dev:web
```

Run the last two in separate terminals, then open <http://localhost:5173>. `make setup`, `make dev-api` and `make dev-web` do the same where `make` is installed.

| Screen | Where |
| --- | --- |
| Patient booking | <http://localhost:5173/klinik/teratai-demo> |
| Waiting-room TV | <http://localhost:5173/tv/teratai-demo> (press "Mulai" once so the browser allows sound) |
| Staff sign-in | <http://localhost:5173/staff/masuk> |

Demo accounts for Klinik Teratai Demo (`teratai-demo`) all use the `DEMO_PIN` from `.env` (246810 in the example file). The sign-in page lists them and fills the PIN while demo mode is on.

| Username | Name | Role |
| --- | --- | --- |
| `admin` | Dewi Lestari | Clinic admin: everything, including settings, audit and closing the day |
| `meja` | Rudi Hartono | Front desk |
| `rina`, `bagus`, `sari`, `hendra` | The four doctors | Doctor |

A second clinic, Klinik Cempaka Demo (`cempaka-demo`), has its own `admin`, `meja`, `maya` and `arif` accounts and exists to prove that clinics cannot see each other's data.

## Commands

| npm | make | What it does |
| --- | --- | --- |
| `npm run setup` | `make setup` | Install dependencies and create a seeded database |
| `npm run dev:api` | `make dev-api` | API with reload on port 8080 |
| `npm run dev:web` | `make dev-web` | Vite on port 5173, proxying `/api` to port 8080 |
| `npm run db:reset` | `make reset` | Delete the local database, migrate and seed again |
| `npm run lint` | `make lint` | Biome, the em and en dash check, and a check that every function declares its return type |
| `npm run typecheck` | `make typecheck` | `tsc` for every workspace |
| `npm test` | `make test` | API and web tests, offline, two workers at most |
| `npm run test:e2e` | `make test-e2e` | Playwright journeys against the production build |
| `npm run screenshots` | `make screenshots` | Recapture `docs/screenshots/` |
| `npm run bench` | `make bench` | Time the 1,000-run wait simulation for lines of 5, 10 and 20 patients; one JSON line per length |
| `npm run build` | `make build` | Production build of the web app and the API bundle |
| `npm run ci` | `make ci` | Lint, typecheck, test and build |

The Playwright runs build the app, reset a throwaway database under `e2e/.state/`, start the server on port 8788 and stop it afterwards. They use the installed Google Chrome (`channel: "chrome"`).

## Configuration

Every setting is an environment variable; `.env.example` lists them with safe placeholder values. The ones that matter outside a laptop:

| Variable | Meaning |
| --- | --- |
| `APP_SECRET` | Signs staff sessions, patient status links and check-in QR keys. Required in production, at least 32 characters, and the example placeholder is refused. Without it a development server makes a throwaway secret and logs a warning |
| `APP_ENV` | `development`, `test` or `production`. Production turns demo mode off and cookies secure by default |
| `DATABASE_PATH` | SQLite file, relative to the `api/` folder when started through npm |
| `PUBLIC_BASE_URL` | Origin used in status links and WhatsApp-style messages |
| `DEMO_MODE`, `DEMO_PIN` | Demo mode lists the synthetic accounts and their PIN on the sign-in page. Keep it off anywhere real |
| `CLOCK_START` | Optional demo clock |
| `WEB_DIST_DIR` | Serve the built web app from the API on one origin |

To run the production build on one port: `npm run build`, set `WEB_DIST_DIR=../web/dist` and `PUBLIC_BASE_URL=http://localhost:8080` in `.env`, then `npm start` and open <http://localhost:8080>.

## Containers

`Dockerfile` builds one image that serves the API and the web app, with the SQLite file on a `/data` volume, and `docker-compose.yml` runs it with an optional `seed` profile. The compose file is validated with `npm run compose:config`; the image has not been built or run as part of this prototype.

## Tests

`npm test` runs 29 Vitest files with 140 tests (21 API files with 114 tests, 8 web files with 26 tests) at the time of writing, and `npm run test:e2e` runs 3 Playwright journeys. They cover the queue reducer with property-based tests, every queue action and every refusal code, the ordering policy (including a non-default clinic policy), wait simulation, the no-show model, tenant isolation, token signing and expiry, self check-in guessing limits, the status-view audit, Server-Sent Events, the HTTP API, colour contrast (the TV checked as rendered) and the TV announcement queue. `docs/status.md` has the breakdown and the exact commands.

## Documentation

| File | What |
| --- | --- |
| `AGENTS.md` | Layout, rules and conventions for anyone changing the code |
| `docs/architecture.md` | Queue engine, ordering policy, wait ranges, no-show model, real-time updates, privacy and data model |
| `docs/api.md` | Endpoints, roles and the error envelope |
| `docs/design-system.md` | The "Calm care" tokens, type, components and accessibility rules |
| `docs/status.md` | What works, how it is tested, and what is not validated |
