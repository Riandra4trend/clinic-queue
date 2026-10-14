# Clinic Queue

Appointments, walk-in check-in and a live, fair queue for small Indonesian clinics (klinik pratama, dental and children's practices). Patients book a slot online, check in by scanning a rotating QR code at the desk, and follow their place in line from their phone; the front desk, the doctors and a waiting-room TV share one queue. The queue is an event-sourced engine with a written ordering policy, wait times are shown as honest ranges, and every public screen shows only a ticket number and initials. It is a prototype that runs locally on synthetic data. The design is in `docs/architecture.md`, the HTTP surface in `docs/api.md`, the visual language in `docs/design-system.md`, and what is and is not validated in `docs/status.md`.

| Path | What | Stack |
| --- | --- | --- |
| `packages/contracts/` | Domain keys, wire types, input schemas, API paths and clinic time helpers shared by the API and the web app | TypeScript, zod |
| `api/` | HTTP API, queue engine, wait estimation, no-show model, notification outbox, Server-Sent Events, SQLite repositories, demo seed | Node.js 24, Hono, `node:sqlite`, ts-pattern, ts-belt |
| `api/migrations/` | SQLite migrations, forward only | SQL |
| `web/` | Installable PWA: patient booking and live status (mobile first), front desk, doctor console, insights, audit, settings and the TV display | React 19, Vite, React Router, TanStack Query, Tailwind CSS v4 |
| `e2e/` | Playwright journeys against the production build, which also capture `docs/screenshots/` | Playwright |
| `scripts/` | The dash check, the return type check and the PWA icon renderer | Node.js, the TypeScript compiler API |

## Read this before you write

| Before | Read |
| --- | --- |
| Any `.ts` or `.tsx`, including a one-line change | The TypeScript rules below, then the closest existing module of the same kind |
| Queue ordering, a queue command or a queue event | `api/src/queue/` end to end and `docs/architecture.md`, section "Queue engine". `decide` and `reduce` are pure; an event records every decision it depends on, so a replay never re-derives one |
| Wait estimates | `api/src/waiting/` and `docs/architecture.md`, section "Wait ranges". Percentiles of a sum are simulated, never added |
| No-show rates or overbooking advice | `api/src/noshow/` and `docs/architecture.md`, section "No-shows and overbooking". The advice is shown to staff and never applied automatically |
| What a TV, a patient or a staff member may see | `api/src/projections/`. Public views carry ticket numbers and initials only; names and phone numbers stay in the staff view |
| Tokens, PINs, sessions or tenant scoping | `api/src/platform/crypto/`, `api/src/auth/` and `api/src/http/staff-guard.ts` |
| An endpoint, an error code or a wire type | `docs/api.md`, `packages/contracts/src/` and `api/src/platform/errors.ts` |
| User-facing copy | `web/src/messages/<feature>/message.ts` (Bahasa Indonesia first, English second), `api/src/messages/errors/message.ts` (API errors in English) and `api/src/messages/notifications/message.ts` (WhatsApp-style templates in Bahasa Indonesia) |
| Colours, type, spacing or a screen layout | `docs/design-system.md` and `web/src/styles/tokens.css`. Anything on the TV is held to 7:1 by `web/src/features/display/_components/display-screen.test.tsx`, which checks the screen as rendered, so use the `tv-*` colours, `ink` on `surface`, or the `strong` button there |
| Running or testing anything | `README.md` |

## Commands

Every command has an npm script at the root, and `Makefile` targets call the same scripts for machines with `make`. Nothing shells into a package directory: workspace scripts run with `npm run <script> -w <workspace>`.

- `npm run setup` installs dependencies and creates a seeded local database
- `npm run dev:api` and `npm run dev:web` run the API on port 8080 and Vite on port 5173
- `npm run db:migrate`, `npm run db:seed` and `npm run db:reset` manage the local SQLite file
- `npm run bench` times the 1,000-run wait simulation and prints one JSON line per line length; quote its output with the machine and conditions
- `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, and `npm run ci` for all four
- `npm run test:e2e` runs the Playwright journeys; `npm run screenshots` recaptures `docs/screenshots/`
- `npm run compose:config` validates `docker-compose.yml` without starting anything

Tests run offline with at most two workers. Nothing in the suite needs Docker, a GPU, an API key or the network.

## TypeScript rules

- Components are `const X: FC<TProps> = (props): ReactElement =>`, props read as `props.x`, never destructured in the parameter list
- Arrow functions only. Error classes (`EAppError`, `EApiError`, `EConfigError`) are the only classes
- No plain strings: user copy lives in a `messages` module, domain keys in `as const` objects with derived union types (`packages/contracts/src/keys.ts` and `queue-keys.ts`), log event names in `api/src/shared/log-events.ts` and `web/src/lib/logger.ts`
- `T` prefix for types, `I` only for declaration merging, `E` for error classes
- ts-pattern for anything with more than one meaningful branch, ts-belt (`A`, `D`, `G`) instead of native array and object helpers, in application code and in the Vitest suites. The Playwright files under `e2e/` are the exception: they run in Node's own ESM loader, which cannot load ts-belt's ESM build (it relies on directory imports), so they use native array methods. The API runs through `tsx` in development and a `rolldown` bundle in production for the same reason
- Explicit return types on every function and arrow function, callbacks included (`scripts/check-return-types.mjs` fails `npm run lint` on any that lacks one), no comments that explain code, files under 200 lines, logic in hooks or modules and never inside JSX
- Biome is the linter and formatter; `npm run lint` (Biome, the dash check and the return type check) must pass

## Errors and logging

- Expected failures throw `appError(code)` from `api/src/platform/errors.ts`. Each code maps to one HTTP status and one message, and the error handler turns it into `{"error": {"code", "message", "details", "request_id"}}` in one place. Unknown failures become `internal_error` without leaking their text
- Validation failures are 422 `validation_error` with one `{loc, msg}` per issue
- The queue engine never throws: `decide` returns `{ ok: false, code }`, and the application layer converts that code into `appError`
- The web app turns every failure into `EApiError` and shows copy from `web/src/messages/errors/message.ts` by code, plus the request id as a reference; it never shows a raw server message
- Logs are one JSON object per line with `ts`, `level`, `service`, `version`, `env`, `msg` and `request_id`, written only through `api/src/platform/logger.ts` or `web/src/lib/logger.ts`. Values go in fields, never in the message. Secrets, tokens, PINs, names and phone numbers are redacted by key and by pattern, which is a safety net, not a licence to log them

## Version

The root `package.json` holds the product version. The API serves it at `GET /health` (and `/api/health`), every API log line carries it, and the staff and patient footers show it. Bump it in the same change: patch for a fix, minor for a feature, major for a breaking change.

## Privacy, tenancy and data honesty

- Every clinic, doctor, staff member, patient and phone number is synthetic. Clinic names end in "Demo", phone numbers use the `+62 812-0000-xxxx` block, and the UI says the data is synthetic. Cities are real places; no real clinic is presented as a customer
- The TV and every other public view show a ticket number and initials, never a full name, a phone number or a reason for a visit. Notification templates carry no clinical details
- Every staff route sits under `/api/clinics/:clinicId/` and is refused when the session belongs to another clinic; every repository read takes the clinic id. `api/test/api/tenant-isolation.test.ts` is the contract
- WhatsApp delivery is simulated by `consoleOutboxNotifier` behind the `TNotifier` port. Do not add a real provider without a consent and opt-out review
- Report only what the code does and the tests prove. `docs/status.md` lists what is not validated

## No em dashes

The em dash (U+2014) and the en dash (U+2013) are not used anywhere in this repository: code, comments, docs, UI copy, test names, fixtures, commit messages. Rewrite with a comma, a colon, a semicolon, parentheses or a new sentence. `npm run lint` runs `scripts/check-dashes.mjs`, which fails on either character.

## List items do not end with a full stop

A bullet or numbered item carries no closing full stop, even when it is a full sentence. An item made of several sentences keeps the full stops between them and drops only the last one. Paragraphs, table cells and headings are unaffected.

## Commits and pull requests

Branch off `main`, keep branches short-lived and squash-merge once CI is green. Commits and pull requests carry no AI attribution, and they are authored by the account that owns the work.

## Where these rules live

This file is the single source of truth for agent instructions and is vendor-neutral. `CLAUDE.md` only imports it. Edit this file, never the stub.
