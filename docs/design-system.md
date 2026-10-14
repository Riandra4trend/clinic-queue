# Design system: Calm care

A clinic waiting room is a stressful place: people are unwell, unsure how long they will wait, and afraid of missing their call. "Calm care" answers that with a quiet, clinical palette, very large and steady numbers, and one loud colour reserved for a single message: it is your turn. Everything a patient needs to act on can be read from across a room or at a glance on a phone.

The tokens live in `web/src/styles/tokens.css` as a Tailwind CSS v4 `@theme`, so every utility (`bg-teal`, `text-ink-muted`, `rounded-lg`, `text-tv-xl`) comes from them. Two tests guard contrast. `web/src/styles/contrast.test.ts` reads the same file and checks the text colours on the light backgrounds at 4.5:1 (43 pairs; the two amber pairs that fall short are pinned, and no screen uses them) and the TV pairs at 7:1. `web/src/features/display/_components/display-screen.test.tsx` renders the TV screen (header, spotlight, room rows, recent calls, footer and the start overlay), resolves the text and background token behind every visible text, and checks each pair at 7:1, so a light-theme colour used on the TV fails the build.

## Principles

- **One shout, everything else calm.** Coral means "your turn" (the called ticket on the TV, the patient's page when called, the patient whose turn it is in each room on the desk and doctor screens); the only other coral is the dot in the logo. Teal carries the brand and actions; amber marks delays and waiting for the doctor; red is kept for errors and destructive actions
- **Numbers are the interface.** Ticket numbers, positions and waits use tabular figures and a slashed zero so they never shift as they update and `0` is never read as `O`. The TV's called number is sized from the screen height so it reads from the back of the room, and the rest of the TV grows with the screen through the TV type scale
- **Say what is known, no more.** Waits are ranges with the basis written underneath; "Dokter belum mulai" replaces a countdown when no estimate is honest. Badges always carry words, so colour is never the only signal
- **Private by default on shared screens.** The TV shows ticket numbers and initials and says so in its footer

## Colour

| Token | Hex | Role |
| --- | --- | --- |
| `teal` | `#0f766e` | Brand, primary buttons, selected states, focus ring, live dot |
| `teal-strong` | `#115e59` | Text links and ghost buttons on white, primary hover, the `strong` button (the TV start button) |
| `teal-soft` | `#ccfbf1` | Selected rows, info badges, icon discs |
| `mist` | `#f0fdfa` | Page background |
| `surface` | `#ffffff` | Cards, inputs, the TV spotlight card |
| `ink` | `#134e4a` | Body text and headings |
| `ink-muted` | `#3f6f6a` | Secondary text, captions, table headers |
| `line` | `#cfe7e3` | Dividers and card borders (decorative) |
| `line-strong` | `#5f8f8a` | Input and secondary button borders |
| `coral` | `#e8505b` | "Your turn": borders, rings, dots and the call pulse. Never text |
| `coral-soft` | `#fde8ea` | Background of the "called" band and badges, with `ink` text |
| `amber` | `#b45309` | Delays, "doctor has not started", reconnecting, overdue counts |
| `amber-ink` | `#92400e` | Text on `amber-soft` notices |
| `amber-soft` | `#fef3c7` | Notice and warning backgrounds |
| `danger` | `#b42318` | Errors, no-show and cancel buttons |
| `danger-soft` | `#fef2f2` | Error panels |
| `tv-bg` | `#134e4a` | TV background (the `ink` colour, so the TV feels like the same product in a dark room) |
| `tv-card` | `#1d5752` | TV room rows and recent-call tiles |
| `tv-text` | `#ffffff` | TV primary text |
| `tv-muted` | `#ccfbf1` | TV secondary text |
| `tv-notice` | `#fde68a` | TV connection warnings, where `amber` would be unreadable on `tv-bg` |

### Contrast

Ratios are WCAG 2.x contrast ratios computed from the token values. The targets are 4.5:1 for any text, 7:1 for anything on the TV (read from several metres away, often at an angle), and 3:1 for control borders and the coral marker. The token test checks all 7 text colours on all 6 light backgrounds, except amber on `teal-soft` and on `coral-soft`, which no screen uses and which the test pins as too low, plus white on the `teal`, `teal-strong` and `ink` fills: 43 pairs in all.

| Pair | Ratio | Target |
| --- | --- | --- |
| `ink` on `mist` / `surface` | 9.09 / 9.48 | 4.5 |
| `ink-muted` on `mist` / `surface` (not used on the TV) | 5.45 / 5.69 | 4.5 |
| white on `teal` (primary button, not used on the TV) | 5.47 | 4.5 |
| `teal-strong` on `surface` | 7.58 | 4.5 |
| `teal` on `mist` | 5.25 | 4.5 |
| `amber` on `surface` / `mist` | 5.02 / 4.81 | 4.5 |
| `amber-ink` on `amber-soft` | 6.37 | 4.5 |
| `danger` on `surface` / `danger-soft` | 6.57 / 6.01 | 4.5 |
| `ink` on `teal-soft` / `coral-soft` | 8.41 / 8.08 | 4.5 |
| `amber` on `teal-soft` / `coral-soft` | 4.46 / 4.28 | Not allowed |
| `tv-text` on `tv-bg` / `tv-card` | 9.48 / 8.28 | 7 |
| `tv-muted` on `tv-bg` / `tv-card` | 8.41 / 7.34 | 7 |
| `tv-notice` on `tv-bg` | 7.61 | 7 |
| `tv-bg` on `tv-text` (the selected language on the TV) | 9.48 | 7 |
| `ink` on `surface` (TV spotlight card, room status chip, start overlay) | 9.48 | 7 |
| white on `teal-strong` (TV start button) | 7.58 | 7 |
| `line-strong` on `surface` (borders) | 3.63 | 3 |
| `coral` on `surface` (marker) | 3.67 | 3 |

Coral on white is 3.67:1, which is enough for a thick border or a dot but not for text. The test pins that number so nobody promotes coral to a text colour, and no component uses it for text. On the TV, coral appears only as the 10 px frame around the white spotlight card, the highlight on the room that just called and the dot in the logo.

## Typography

- **Inter Variable**, self-hosted through `@fontsource-variable/inter`, so no page makes a request to a font service. System sans-serif is the fallback
- Ticket numbers use the `ticket-glyphs` utility: extra bold, tabular figures, slashed zero, slightly tightened tracking. Every other number uses `tabular`
- Patient pages set body text at 17 px, because many patients read on small phones and some are elderly

### TV type scale

Everything below the TV header takes its size from nine `--text-tv-*` tokens. Each is a `clamp()` of the viewport height and width with a rem floor and a ceiling, so the TV looks the same at 1440 by 900 and grows by a fifth on a 1920 by 1080 screen; the width term stops a narrow or portrait screen from overflowing.

| Token | Formula | 1440 by 900 | 1920 by 1080 | Used for |
| --- | --- | --- | --- | --- |
| `tv-xs` | `clamp(0.875rem, min(1.55vh, 0.97vw), 1.4rem)` | 14 px | 16.7 px | "Berikutnya", waiting counts, a room's call status |
| `tv-sm` | `clamp(1rem, min(1.75vh, 1.1vw), 1.6rem)` | 16 px | 18.9 px | Doctor names, initials of the next patients, the footer |
| `tv-md` | `clamp(1.125rem, min(1.95vh, 1.24vw), 1.8rem)` | 18 px | 21.1 px | Room status words, recent-call captions |
| `tv-lg` | `clamp(1.25rem, min(2.2vh, 1.38vw), 2rem)` | 20 px | 23.8 px | "Panggilan terakhir" |
| `tv-xl` | `clamp(1.65rem, min(2.9vh, 1.8vw), 2.75rem)` | 26.4 px | 31.3 px | Room names, next ticket numbers |
| `tv-2xl` | `clamp(2.25rem, min(3.95vh, 2.48vw), 3.75rem)` | 36 px | 42.7 px | "Silakan masuk" and the called patient's initials, recent-call numbers |
| `tv-3xl` | `clamp(2.75rem, min(4.85vh, 3vw), 4.5rem)` | 44 px | 52.4 px | Each room's current ticket |
| `tv-4xl` | `clamp(2.5rem, min(7.5vh, 4.7vw), 4.75rem)` | 67.5 px | 76 px | The room under the called ticket |
| `tv-5xl` | `clamp(6rem, min(25vh, 15vw), 15rem)` | 216 px | 240 px | The called ticket, extra bold |

The spotlight is the part meant to be read from the back of the room. The room rows are secondary and are sized for reading from a few metres; how far away they can be read on a real TV has not been checked.

### Phone and staff screens

| Surface | Element | Size |
| --- | --- | --- |
| Phone | Own ticket number | 5.5rem |
| Phone | Position | 3rem; wait range 1.5rem |
| Staff | Text | Page titles 1.5rem, card titles 1rem, body 0.95 to 1rem, captions and tables 0.875rem, badges 0.75rem |

## Space, shape and depth

- Spacing follows Tailwind's 4 px scale. Cards use 20 to 24 px padding; the TV uses 32 px page gutters and 24 px gaps
- Radii: `sm` 8 px (small buttons, chips), `md` 12 px (inputs, buttons), `lg` 16 px (cards), `xl` 24 px (hero cards, TV panels)
- Shadows are teal-tinted and soft: `shadow-card` for resting cards, `shadow-raised` for dialogs
- Layouts: the patient pages are a single column up to 36 rem wide; the staff consoles use a 16.5 rem sidebar on large screens with the content in one or two columns; the TV is a fixed 100 % viewport height grid (spotlight left, rooms right, recent calls below) that never scrolls

## Components

All in `web/src/components/`, one per file:

| Component | Notes |
| --- | --- |
| `Button` | Tones `primary`, `strong`, `secondary`, `ghost`, `danger`; sizes `sm` 36 px, `md` 44 px, `lg` 52 px, `xl` 64 px high. `strong` is white on `teal-strong` (7.58:1) for places held to 7:1, such as the TV start button. `busy` disables and sets `aria-busy`. The doctor's main action uses `xl` |
| `Card`, `CardHeader`, `Stat` | White surfaces with a `line` border; `Stat` is the big-number tile on the desk |
| `Badge` | Tones `neutral`, `teal`, `amber`, `coral`, `danger`. Used for ticket status, ordering basis ("Janji temu", "Datang langsung, setelah sesi") and priority flags with their offset |
| `TicketNumber`, `WaitText` | The ticket glyph style, and the wait range wording ("35 sampai 45 menit", or "kurang dari 10 menit" when the range starts at zero) |
| `TextField`, `SelectField`, `Checkbox` | Visible labels, hints tied to the control with `aria-describedby`, 48 px high inputs |
| `Tabs`, `Dialog` | The dialog is the native modal `<dialog>`: focus stays inside while it is open and Escape closes it |
| `Skeleton`, `ErrorState`, `EmptyState`, `AmberNotice` | Loading, failure (with the request id as a reference and a retry), nothing-to-show and warning states |
| `LiveIndicator` | "Langsung", "Menghubungkan" or "Menyambung ulang", with a dot; it uses `tv-notice` on the TV |
| `LanguageToggle`, `BrandMark`, `SyntheticNote` | The ID/EN switch (on the TV the selected language is `tv-bg` on `tv-text`), the logo, and the footer line saying the data is synthetic |
| `Icon` | One inline SVG set on a 24 px grid with a 2 px stroke, `aria-hidden` unless it is given a label |

## Motion

- The called ticket pulses a coral ring three times (`animate-call`), and the live dot blinks slowly (`animate-live`)
- Both run only under `prefers-reduced-motion: no-preference`; with reduced motion the colour change and the text carry the message alone
- Nothing else animates: queues update in place without slides, so a patient's eye does not have to chase their number

## Sound and speech (TV)

- A descending three-note chime, then the Indonesian announcement after about a second: "Nomor antrean, A, dua belas. Silakan ke Ruang dua." A recall starts with "Panggilan ulang"
- Calls are queued and spoken one at a time in the order they happened, so two rooms calling at once are both heard
- The visual call is the primary signal; sound is an addition for people who are not looking at the screen

## Accessibility checklist

- Text contrast is tested in CI: the palette's 43 text pairs at 4.5:1, and the TV screen as rendered at 7:1 for every visible text
- Focus is always visible: a 3 px teal outline with a 2 px offset
- Touch targets are at least 44 px, and the doctor's and patient's main actions are larger
- The TV's current call region and the patient's ticket card are `aria-live="assertive"`, and connection status is `aria-live="polite"`, so screen readers announce a call as it happens
- Every form control has a visible label; a refused form shows the reason above the submit button in words, with the request id
- Colour is never the only signal: statuses, flags and the ordering basis are words in badges
- The interface is in Bahasa Indonesia by default with an English toggle that keeps every key in step (a test enforces it)

## Voice

Bahasa Indonesia first, polite ("Anda"), short and concrete: "Silakan masuk ke Ruang Tindakan sekarang." rather than "Status: dipanggil". Nothing blames the patient: someone who missed a call appears to staff as "Terlewat, masuk lagi" (missed, back in line). Errors say what to do next, for example "Selesaikan atau lewati pasien yang sedang dipanggil terlebih dahulu." English copy follows the same tone.
