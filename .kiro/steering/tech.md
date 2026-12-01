# Tech — Revenant Rx

## Language and modules

Vanilla JavaScript using ES modules (`type="module"`). No transpilation, no bundler, no build step. All imports use relative paths or bare `./` paths. The browser resolves modules directly.

## Styling

Plain CSS. One base stylesheet plus a print stylesheet (`@media print`). No CSS preprocessor. CSS custom properties for the app theme. The print stylesheet strips all Halloween UI elements and renders the card black on white.

## No frameworks

No React, Vue, Svelte, or any component framework. No utility-class CSS framework (no Tailwind). DOM manipulation is done with standard `document.querySelector` / `createElement` / template literals. If a pattern grows complex enough to need abstraction, extract a plain JS module.

## QR code generation

The npm package `qrcode-generator` (MIT, by Kazuhiko Arase) is vendored as `src/vendor/qrcode-generator.js`. The file is copied from `node_modules/qrcode-generator/qrcode.js` with `export default qrcode;` appended and a header comment citing its license and source. It is never loaded from npm at runtime — the vendored copy is the only file the browser uses.

`qr.js` configures UTF-8 byte mode via `qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8']`, uses ECC level `'M'`, and iterates type numbers 1–25 to find the smallest that fits the payload. Capacity ceiling is 1,273 UTF-8 bytes (version 25 / ECC M in byte mode).

## Property-based testing

`fast-check` is the only test dependency (installed via npm, `devDependencies`). It is never loaded in the browser. `qrcode-generator` is also a devDependency (used only to vendor the file; the browser uses the already-vendored copy).

## Test runner

Node's built-in test runner (`node:test` + `node:assert`). Tests live in `test/`. Run with:

```
node --test
```

No Jest, Mocha, Vitest, or other runner.

## Storage

`localStorage` only. One key holds a JSON-serialised snapshot of the form state. No IndexedDB, no cookies, no sessionStorage, no network calls.

## PWA / offline

A hand-written service worker (`sw.js`) uses a cache-first strategy for all app assets. The Web App Manifest (`manifest.json`) provides install metadata. After the first load every asset is served from cache; the app functions with no network.

## Hosting

Netlify static hosting. The repo root is the publish directory. No build command. A `netlify.toml` sets the publish directory and any header rules (e.g. `Content-Type` for the service worker).

## Accessibility targets

- App UI: WCAG 2.1 AA contrast.
- Printed card: WCAG 2.1 AAA contrast (black on white satisfies this automatically).
- Every form input has an associated `<label>`. All interactive elements are keyboard-reachable.

## Constraints summary

| Constraint | Value |
|---|---|
| JS | ES modules, no transpile |
| CSS | Plain CSS, no preprocessor |
| Test runner | `node:test` |
| Property tests | `fast-check` |
| QR library | Local vendor module, MIT |
| Storage | `localStorage` only |
| Network at runtime | None after first load |
| Deploy | Netlify static |
| Node version (dev) | 22 LTS or later (required for `node:test`) |
