# Structure — Revenant Rx

## Folder layout

```
revenant-rx/
├── index.html              # Single HTML entry point; loads src/main.js as a module
├── manifest.json           # Web App Manifest (PWA install metadata)
├── sw.js                   # Service worker (cache-first, precaches all listed assets)
├── netlify.toml            # Publish dir + response headers (sw Content-Type, CSP)
├── package.json            # devDependencies only: fast-check; scripts: test
├── LICENSE                 # MIT
├── BRIEF.md                # (source, do not modify)
│
├── styles/
│   ├── app.css             # App UI styles, Halloween theme, CSS custom properties
│   └── print.css           # Print stylesheet: card layout, black-on-white, fold line
│
├── src/
│   ├── main.js             # Entry point: wires DOM, imports modules, registers SW
│   ├── form.js             # Form state management: read, validate, persist to localStorage
│   ├── storage.js          # localStorage get/set/clear; staleness check logic
│   ├── encoder.js          # Encode form state → plain-text QR payload string
│   ├── decoder.js          # Decode plain-text QR payload string → form state object
│   ├── qr.js               # QR generation wrapper: calls vendor lib, enforces V25/ECC-M cap
│   ├── card.js             # Card DOM rendering: injects data, bilingual labels, QR image
│   └── vendor/
│       └── qrcodegen.js    # Vendored QR library (MIT, unmodified)
│
└── test/
    ├── encoder.test.js     # Unit + property tests for encoder.js and decoder.js
    ├── storage.test.js     # Unit tests for staleness logic in storage.js
    └── qr.test.js          # Unit tests for overflow detection in qr.js
```

## Module responsibilities (one-line each)

| File | Responsibility |
|---|---|
| `main.js` | Bootstraps the app: attaches event listeners, coordinates modules, registers the service worker. |
| `form.js` | Reads form field values into a typed state object; writes state back to form fields; validates required invariants. |
| `storage.js` | Wraps localStorage; serialises/deserialises state; computes whether the saved snapshot is stale (>90 days or medicine changed). |
| `encoder.js` | Converts a state object to the canonical plain-text payload string using the defined escaping rules. |
| `decoder.js` | Parses a plain-text payload string back to a state object; tolerates missing optional fields. |
| `qr.js` | Generates a QR code SVG/data-URL from a payload string; rejects payloads that exceed version-25 / ECC-M capacity. |
| `card.js` | Builds the card DOM fragment from a state object; inserts the QR image; applies bilingual labels. |
| `sw.js` | Service worker: on install, precaches all static assets; on fetch, serves from cache with network fallback for the shell. |

## Naming conventions

- Module files: `camelCase.js`.
- CSS classes: `kebab-case`.
- CSS custom properties: `--prefix-name` with prefix `rv` (e.g. `--rv-bg`, `--rv-accent`).
- localStorage key: `revenant-rx.state` (string).
- Test files: `<module>.test.js` mirroring the source filename.

## What does not exist

- No `dist/` or `build/` directory (no build step).
- No `node_modules/` committed to the repo (`.gitignore` excludes it).
- No server-side code, no API routes, no serverless functions.
