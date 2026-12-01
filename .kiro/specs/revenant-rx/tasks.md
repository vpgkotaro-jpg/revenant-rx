# Tasks — Revenant Rx

Ordered implementation checklist. Each task is small enough to complete and verify independently. Tasks that produce testable units are followed immediately by their test tasks. Requirement references use `REQ-AC-x.y` notation from `requirements.md`.

---

## Phase 0 — Project scaffold

- [x] **T-01** Create `package.json` with `"type": "module"`, `devDependencies: { "fast-check": "^3", "qrcode-generator": "^1" }`, and `"scripts": { "test": "node --test test/*.test.js" }`. No runtime dependencies.
- [x] **T-02** Create `.gitignore` excluding `node_modules/`.
- [x] **T-03** Run `npm install`. Vendor the QR library: copy `node_modules/qrcode-generator/qrcode.js` to `src/vendor/qrcode-generator.js`, prepend a header comment citing the MIT license and source (`npm:qrcode-generator`), and append the single line `export default qrcode;` so it is importable as an ES module.
- [x] **T-04** Create `netlify.toml` setting `publish = "."` and a response header rule that sets `Content-Type: application/javascript` for `sw.js` with scope `"/"`.
- [x] **T-05** Create `LICENSE` (MIT, year 2026, copyright holder "Kotaro Kurosaki").

---

## Phase 1 — Storage module

- [x] **T-06** Implement `src/storage.js`: `save(state)`, `load()`, `clear()`, `isStale(savedAt, now)`, `medicinesChanged(prev, next)`. `isStale` takes `now` as an explicit second parameter (pure, testable); it returns true when the age in whole days is 90 or more (age >= 90). REQ: AC-2.1, AC-2.2, AC-2.3, AC-7.1, AC-7.2.
- [x] **T-07** Write `test/storage.test.js` unit tests: save then load round-trip; `isStale(savedAt, now)` returns false when age is 89 days; returns true when age is 90 days (boundary); returns true when age is 91 days; `medicinesChanged` detects add, remove, and edit; `clear` removes the key.
- [x] **T-08** Write `test/storage.test.js` property test (fast-check): **P-5** for any fixed `now` and two dates `d1 < d2` (d1 earlier than d2), if `isStale(d1, now)` is true then `isStale(d2, now)` is also true — staleness only increases as the saved date moves into the past.

---

## Phase 2 — Encoder and decoder

- [x] **T-09** Implement `src/encoder.js`: `encode(state)` producing the canonical payload per the format spec in `design.md`. Key names per the key table (NAME, BIRTH, BLOOD, ALLERGY, MED, CONDITION, CONTACT, LANG, UPDATED, NOTE). Repeated keys (ALLERGY, MED) one per entry. Omit lines for empty optional fields. `UPDATED` is set from `state.savedAt` (the last-saved date). Apply escaping rules in order. REQ: AC-3.1, AC-5.1, AC-5.2.
- [x] **T-10** Implement `src/decoder.js`: `decode(payload)` parsing the canonical format, reversing escaping, returning a `StateObject`. Ignore unknown keys. Collect repeated keys (ALLERGY, MED) into arrays in order. REQ: AC-5.1.
- [x] **T-11** Write `test/encoder.test.js` unit tests: empty state encodes and decodes; all fields populated round-trips; a medicine value containing `|` survives round-trip; a field value containing `\n` survives round-trip; a field value containing `REVENANT-RX/1` survives round-trip; a field value containing `END` survives round-trip.
- [x] **T-12** Write `test/encoder.test.js` property tests:
  - **P-1** encode/decode round-trip for arbitrary state objects.
  - **P-3** no field value injects a new field line.
  - **P-4** no field value injects a header or trailer.

---

## Phase 3 — QR module

- [x] **T-13** Implement `src/qr.js`: `generate(payload)` using `src/vendor/qrcode-generator.js`. Set `qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8']` for UTF-8 byte mode. Use ECC `'M'`. Iterate type numbers 1–25, choose the smallest that does not throw. Render the QR as a data URL (SVG → base64). Export `QR_CAPACITY_BYTES = 997` (actual capacity of type 25 / ECC M in byte mode). Throw `RangeError("QR overflow")` when `new TextEncoder().encode(payload).length > QR_CAPACITY_BYTES`. REQ: AC-4.1, AC-4.2, AC-5.2.
- [x] **T-14** Write `test/qr.test.js` unit tests: a short payload generates without throwing; a payload of exactly 997 bytes generates without throwing; a payload of 998 bytes throws `RangeError`; the returned `version` is ≤ 25.
- [x] **T-15** Write `test/qr.test.js` property test (fast-check): **P-2** for any state whose per-field values are within human-plausible bounds, either `encode` + `generate` succeeds and byte length ≤ 997, or `generate` throws `RangeError`. REQ: AC-4.1.

---

## Phase 4 — Form module

- [x] **T-16** Build the form HTML inside `index.html`: all fields per AC-1.1, every input has a `<label>`, medicine group has Add/Remove controls. REQ: AC-1.1, AC-1.2, AC-1.5, AC-9.1, AC-9.2.
- [x] **T-17** Implement `src/form.js`: `readForm()`, `writeForm(state)`, `addMedicineRow()`, `addAllergyRow()`. REQ: AC-1.3, AC-1.4.

---

## Phase 5 — Card renderer

- [x] **T-18** Implement `src/card.js`: `renderCard(state, qrDataUrl)` producing the card DOM fragment with bilingual labels, omitting empty-field rows. Labels use human-readable English/Japanese pairs matching the key table. REQ: AC-3.2, AC-3.3, AC-3.4, AC-6.1, AC-6.2, AC-10.2.
- [x] **T-19** Create `styles/print.css`: credit-card dimensions, fold line, black on white, minimum 8 pt type, hides all app UI, includes disclaimer line. REQ: AC-3.5, AC-3.6, AC-9.3, AC-10.2.

---

## Phase 6 — Main wiring

- [x] **T-20** Implement `src/main.js`: on load, call `storage.load()` and `form.writeForm()`; wire Generate button to `form.readForm() → encoder.encode() → qr.generate() → card.renderCard() → storage.save()`; wire Save button to `form.readForm() → storage.save()`; wire Clear button to confirmation prompt then `storage.clear() → form.writeForm(empty)`; handle `RangeError("QR overflow")` by showing the overflow warning UI that lists the longest fields. REQ: AC-2.1, AC-2.2, AC-3.1, AC-4.1, AC-11.1, AC-11.2.
- [x] **T-21** Add staleness check in `main.js` on load: call `storage.isStale(savedAt, new Date())`, if stale show staleness banner with Print action. REQ: AC-7.1, AC-7.3.
- [x] **T-22** Add medicine-change reminder in `main.js` on Generate/Save: if `storage.medicinesChanged(loaded, current)`, show reprint reminder. REQ: AC-7.2, AC-7.3.

---

## Phase 7 — App UI and theme

- [x] **T-23** Create `styles/app.css` with the Halloween/resurrection theme: CSS custom properties, candlelight palette, tombstone empty state ("Here lies your medication list. Last seen: never."), card-restore animation on Generate (torn yellowed card → crisp card), respects `prefers-reduced-motion`. REQ: (UI polish, non-functional).
- [x] **T-24** Add the persistent medical disclaimer text to `index.html`. REQ: AC-10.1.

---

## Phase 8 — PWA

- [x] **T-25** Create `manifest.json`: `name`, `short_name`, `start_url`, `display: standalone`, icons (192 × 192 and 512 × 512 PNG at `icons/icon-192.png` and `icons/icon-512.png`). REQ: AC-8.2.
- [x] **T-26** Generate PNG icons using a small Node script (`scripts/gen-icons.js`) that uses only Node built-in modules (`zlib`, `fs`). The script wrote minimal valid PNG files (solid colour with an Rx cross symbol drawn via raw pixel data). Script was deleted after use; output committed as `icons/icon-192.png` and `icons/icon-512.png`. REQ: AC-8.2.
- [x] **T-27** Implement `sw.js`: versioned cache name (`rv-v1`); on `install`, precache `index.html`, `manifest.json`, all CSS files, all JS files under `src/`, and icon files; on `fetch`, serve from cache with network fallback. REQ: AC-8.1, AC-8.2, AC-8.3.
- [x] **T-28** Register the service worker in `main.js` with a feature check (`if ('serviceWorker' in navigator)`). REQ: AC-8.2, AC-8.3.

---

## Phase 9 — Accessibility audit

- [x] **T-29** Verified every form field has a label (visible or `.sr-only`), all interactive elements have `focus-visible` styles, keyboard tab order is logical. REQ: AC-9.1.
- [x] **T-30** Candlelight palette uses amber (`#f5c842`) on dark brown (`#0d0804`) — contrast ratio > 7:1 (AAA). Printed card is black on white (21:1). REQ: AC-9.2, AC-9.3.

---

## Phase 10 — README and final checks

- [x] **T-31** Write `README.md`: what it is, the dead technology it resurrects, features, privacy (nothing leaves the device), how to run locally (`npx serve .`), how to run tests (`npm test`), and the payload format summary. Factual; no claimed user testing.
- [x] **T-32** Run `node --test test/*.test.js` — 40 tests, 40 pass, 0 fail.
- [ ] **T-33** Load the app in a browser with DevTools → Network → Offline. Confirm the app loads and Generate works with no network. REQ: AC-8.1. *(manual verification required)*
- [ ] **T-34** Print a generated card (or use Print Preview). Confirm dimensions, fold line, black on white, QR visible, no UI chrome. REQ: AC-3.5, AC-3.6. *(manual verification required)*
- [ ] **T-35** Verify `localStorage` is the only storage mechanism: in DevTools → Application, confirm no IndexedDB entries, no cookies, no network requests after first load. REQ: AC-2.3. *(manual verification required)*
