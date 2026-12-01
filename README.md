# Revenant Rx — 緊急薬カード / Emergency Medication Card

> **Kiroween 2026 — Resurrection category**

**Live app:** https://vpgkotaro-jpg.github.io/revenant-rx/
**Demo video:** https://youtu.be/pmaSuoId4pE

## What it is

Revenant Rx is an offline-first web app that generates a printable wallet-sized emergency medication card. You enter your medical profile once; the app produces a bilingual Japanese/English card with a QR code that encodes your data as plain text. Any phone camera can read the QR code — no network, no special app, no account.

## The dead technology it resurrects

**The handwritten paper medicine notebook and folded wallet emergency card.**

After the 2011 Tōhoku earthquake and again after the 2024 Noto earthquake, people who carried a paper medication list could get the right refill at disaster shelters. Phone-only records were useless when batteries died and mobile networks failed. Paper never went away for a reason — but it was left behind: handwritten, hard to read, monolingual, never updated.

Revenant Rx brings that card back as something a person will actually keep up to date and can reprint in two minutes.

## Features

- **Bilingual card**: Japanese and English labels so a responder who reads either language can use it without help. Preferred language appears first.
- **QR code**: the entire payload is encoded as plain text in the QR — not a URL. Any native camera app displays it. The card works even if this website disappears.
- **Offline-first PWA**: installs from the browser. After the first visit, every asset is served from cache; the app works with no network.
- **Local storage only**: data lives in `localStorage` on your device. Nothing is sent anywhere.
- **Staleness reminder**: if your saved data is 90 or more days old, the app shows a reminder to review and reprint.
- **Medicine-change reminder**: if you edit any medicine field after a card was generated, the app prompts you to reprint.
- **Overflow detection**: if your data is too long for a single QR code (> 997 bytes, the capacity of QR version 25 / ECC M in byte mode), the app identifies which fields are longest and does not generate an unreadable code.

## How Kiro was used

Kiro wrote this project from a one-page product brief ([BRIEF.md](BRIEF.md)), run with `kiro-cli chat`.

**Spec-driven development.** From the brief, Kiro produced the spec in [`.kiro/specs/revenant-rx/`](.kiro/specs/revenant-rx/):
- `requirements.md`: 11 requirement sections (form, saving, card generation, QR capacity, QR readability, bilingual labels, staleness, offline/PWA, accessibility, disclaimer, reset), 33 acceptance criteria in all.
- `design.md`: the module layout, the plain-text payload format, the escaping rules, and five correctness properties (P-1 to P-5).
- `tasks.md`: 35 small implementation tasks, with each testable unit followed by its test task.

Before any code was written, a second Kiro session revised the spec: it replaced short field codes with readable keys (a tired responder reads the QR text on a phone screen), made the 90-day staleness rule a pure function `isStale(savedAt, now)` so it can be tested, and chose a vendored MIT QR library. Kiro then implemented the tasks in order.

**Steering.** [`.kiro/steering/`](.kiro/steering/) holds `product.md` (who the card is for, and the rule that the printed card is never spooky), `tech.md` (no framework, no build step, no network, Node test runner) and `structure.md` (one job per module). They kept the generated code inside these limits across sessions.

**Property-based tests.** The design's correctness properties became `fast-check` tests: encode → decode round-trip (P-1), QR size limit (P-2), no field can inject a new line (P-3) or the header/trailer (P-4), and staleness is monotone (P-5). `npm test` runs 40 tests; all 40 pass.

**Agent hooks.** [`.kiro/hooks/`](.kiro/hooks/) has two hooks: one runs the test suite when the encoder, decoder, QR or storage module changes, and one checks that the print stylesheet still produces a plain black-on-white card when `print.css` or `card.js` changes.

## AI disclosure

Kiro generated the spec, the steering files and the application code. Claude (Anthropic, via Claude Code) reviewed Kiro's output, fixed bugs it found (the print view, hidden banners, a stale service-worker cache), wrote the two hook files in Kiro's hook format, and helped write this README and the demo video captions. The sample data in the demo is fictional.

## Privacy

**Nothing leaves your device.** The app has no server, no backend, no API, no analytics, no account system, and makes no network requests after the initial page load. All data is stored only in `localStorage` in your browser.

## Run locally

Any static file server works:

```
npx serve .
```

Or:

```
python3 -m http.server 8080
```

Then open `http://localhost:8080` (or the port shown).

## Run tests

```
npm install
npm test
```

Tests use Node's built-in test runner (`node:test`) and `fast-check` for property-based tests. Node 22 LTS or later is required.

The test suite covers:
- `isStale` unit tests including the 90-day boundary
- `medicinesChanged` unit tests
- **P-5**: staleness monotonicity property (for a fixed `now`, if a snapshot is stale, any older snapshot is also stale)
- Encoder/decoder unit tests for round-trips, pipe characters, newlines, and special strings (`REVENANT-RX/1`, `END`)
- **P-1**: encode/decode round-trip for arbitrary state objects
- **P-3**: no field value can inject a new field line
- **P-4**: no field value can inject the header or trailer
- QR unit tests: boundary at 997 bytes, overflow at 998 bytes, version ≤ 25
- **P-2**: for plausible-sized state, generate either succeeds within capacity or throws `RangeError`

## Payload format summary

```
REVENANT-RX/1
NAME:<display name>
BIRTH:<YYYY-MM-DD>
BLOOD:<blood type>
ALLERGY:<name>|<type>|<severity>
ALLERGY:...
MED:<name>|<strength>|<dose>|<timing>
MED:...
CONDITION:<text, \n for newlines>
CONTACT:<text>
LANG:<ja|en>
UPDATED:<YYYY-MM-DD>
NOTE:Not medical advice. Written by the card holder.
END
```

**Escaping** (applied to every component value):
1. `\` → `\\`
2. `|` → `\|`
3. newline → literal `\n` token

A newline in the outer payload is always a field separator, never part of a value. Empty optional fields produce no line. Repeated keys (`ALLERGY`, `MED`) appear once per entry in order.

`UPDATED` is the date the data was last saved — not the date the QR was generated.

## Disclaimer

This app does not provide medical advice. The user is solely responsible for the accuracy of all entered content.

## License

MIT — Kotaro Kurosaki 2026
