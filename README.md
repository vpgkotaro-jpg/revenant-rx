# Revenant Rx — 緊急薬カード / Emergency Medication Card

> **Kiroween 2026 — Resurrection category**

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
