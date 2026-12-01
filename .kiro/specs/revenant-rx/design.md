# Design — Revenant Rx

## Architecture overview

The app is a single HTML page. `main.js` is the sole entry point and owns the application lifecycle. It wires event listeners, delegates to domain modules, and coordinates the data flow. No module communicates with another module except through `main.js` or through pure function calls where there is no shared mutable state.

```
index.html
└── main.js
    ├── form.js          ← DOM ↔ state object
    ├── storage.js       ← state object ↔ localStorage
    ├── encoder.js       ← state object → payload string
    ├── decoder.js       ← payload string → state object
    ├── qr.js            ← payload string → QR SVG/data-URL
    └── card.js          ← state object + QR image → card DOM
```

Data flows in one direction for generation:  
`DOM → form.js → encoder.js → qr.js → card.js → DOM`

Storage is a side-effect triggered at Save/Generate:  
`form.js → storage.js → localStorage`

On load the reverse read path runs:  
`localStorage → storage.js → form.js → DOM`

---

## Module boundaries

### `form.js`

Exports:
- `readForm(): StateObject` — reads all current field values from the DOM into a plain JS object.
- `writeForm(state: StateObject): void` — writes a state object back into the DOM fields.
- `addMedicineRow(): void` — appends a new medicine row to the repeating group.
- `removeMedicineRow(index: number): void` — removes a medicine row by index.

Has no knowledge of storage, encoding, or QR. Owns only the DOM ↔ object mapping.

### `storage.js`

Exports:
- `save(state: StateObject): void` — serialises to JSON, writes to `localStorage`, records timestamp.
- `load(): { state: StateObject, savedAt: Date } | null` — reads and deserialises; returns null if no data.
- `clear(): void` — removes the localStorage key.
- `isStale(savedAt: Date, now: Date): boolean` — returns true if the age of `savedAt` relative to `now` is 90 or more whole days (age >= 90). Both parameters are required so the function is pure and testable.
- `medicinesChanged(prev: StateObject, next: StateObject): boolean` — compares medicine fields only.

Has no knowledge of the DOM, encoding, or QR.

### `encoder.js`

Exports:
- `encode(state: StateObject): string` — returns the canonical payload string (see format below).

Pure function. No side effects. Throws `RangeError` with a descriptive message if any single field value contains a character sequence that cannot be safely escaped (this should not happen given the escaping rules, but is a safety net).

### `decoder.js`

Exports:
- `decode(payload: string): StateObject` — parses a payload string and returns a state object. Missing optional fields default to empty string or empty array. Throws `SyntaxError` on malformed header or required structural violation.

Pure function. No side effects.

### `qr.js`

Exports:
- `generate(payload: string): { dataUrl: string, version: number }` — generates a QR code. Uses byte mode (UTF-8), ECC M. Finds the lowest type number (1–25) that fits. Returns the data-URL and the type number used as `version`.
- `QR_CAPACITY_BYTES`: `997` — the byte capacity of version 25 / ECC M in byte mode as reported by the qrcode-generator library. (Note: ISO 18004 cites 1273 for version 25 / ECC L and 997 for ECC M; this app uses ECC M for better error resilience.)

Throws `RangeError` with message `"QR overflow"` if `new TextEncoder().encode(payload).length > QR_CAPACITY_BYTES`.

### `card.js`

Exports:
- `renderCard(state: StateObject, qrDataUrl: string): DocumentFragment` — builds and returns a DOM fragment representing both faces of the card. Applies bilingual labels. Omits rows for empty fields.

Has no knowledge of storage or encoding. Receives already-encoded data as a rendered QR image.

---

## Plain-text payload format

### Design goals

- Readable as plain text even without decoding, by a tired responder reading a phone screen.
- Parseable by a simple line-by-line algorithm with no regex lookahead.
- Safe against injection: no field value can introduce a fake field boundary or line structure.
- Compact: no XML or JSON overhead; human-readable keys.

### Format specification

```
REVENANT-RX/1
<field-line>*
END
```

A **field line** has the form:

```
<KEY>:<value>
```

`KEY` is an uppercase ASCII identifier from the fixed key table below. `value` is the encoded field content. Keys and values are separated by a single colon (`:`). There is no whitespace around the colon.

Repeating groups (medicines, allergies) use the same key repeated once per entry, in order:

```
ALLERGY:Penicillin|drug|severe
ALLERGY:Peanuts|food|moderate
MED:Metformin|500mg|2 tablets|morning, evening
MED:Aspirin|100mg|1 tablet|morning
```

Each component within a repeating entry is separated by `|` (pipe). Within a component, pipe characters in user data are escaped as `\|`. Backslash characters are escaped as `\\`.

Field values that span the top-level colon separator use only the first `:` as the delimiter; the value may contain further colons unescaped. Example:

```
NAME:Smith, Jane
BIRTH:1980-05-14
```

### Escaping rules

Applied in `encoder.js` to every component value before assembly:

1. Replace every `\` with `\\`.
2. Replace every `|` with `\|`.
3. Replace every newline (`\n`, `\r`, `\r\n`) with the literal four-character token `\n`.

The decoder reverses these substitutions in the same order (3 → 2 → 1) after splitting on the unescaped delimiter.

A **newline character in the outer payload** is always a line separator between field lines, never part of a value. This invariant is maintained because all newlines in values are replaced by the literal `\n` token in step 3. There is therefore no leading-key collision risk from newlines in values: a newline in a value can never introduce a spurious field boundary.

Lines for empty optional fields are omitted entirely. Order of repeated entries (MED, ALLERGY) is preserved from the form.

### Key table

| Key | Field | Repeating | Components |
|---|---|---|---|
| `NAME` | Display name | No | Plain text |
| `BIRTH` | Date of birth | No | `YYYY-MM-DD` |
| `BLOOD` | Blood type | No | `A+`, `B-`, `O+`, `AB+`, `AB-`, … |
| `ALLERGY` | Allergy entry | Yes | `name\|type\|severity` |
| `MED` | Medicine entry | Yes | `name\|strength\|dose\|timing` |
| `CONDITION` | Conditions | No | Plain text (newlines escaped) |
| `CONTACT` | Emergency contact | No | Plain text |
| `LANG` | Preferred language | No | `ja` or `en` |
| `UPDATED` | Date data was last saved | No | `YYYY-MM-DD` |
| `NOTE` | Disclaimer note | No | Fixed text: `Not medical advice. Written by the card holder.` |

The header line `REVENANT-RX/1` and the trailer `END` are literals. Any line not matching a known key is ignored by the decoder (forward-compatibility). Empty optional fields produce no line in the payload.

`UPDATED` is the date the data was last saved to localStorage, not the date the QR was generated.

### Example payload

```
REVENANT-RX/1
NAME:田中 花子
BIRTH:1975-03-22
BLOOD:A+
ALLERGY:Penicillin|drug|severe
ALLERGY:Peanuts|food|moderate
MED:Metformin|500mg|2 tablets|morning, evening
MED:Aspirin|100mg|1 tablet|morning
CONDITION:Type 2 diabetes\nHypertension
CONTACT:田中 一郎 000-0000-0000
LANG:ja
UPDATED:2026-12-01
NOTE:Not medical advice. Written by the card holder.
END
```

---

## Correctness properties (fast-check)

These are the properties to test with property-based tests in `test/encoder.test.js` and `test/qr.test.js`.

### P-1  Encode/decode round-trip

For any arbitrarily generated `StateObject` with valid field values:

```
decode(encode(state)) deep-equals state
```

The generator must cover: empty optional fields, all fields populated, medicine arrays of length 0–10, allergy arrays of length 0–10, field values containing `\`, `|`, `:`, newlines, Japanese characters, and the empty string.

### P-2  Payload never exceeds QR version-25 / ECC-M capacity, or the encoder reports overflow

For any `StateObject` where every field value length is within a reasonable human upper bound (name ≤ 100 chars, each medicine component ≤ 80 chars, up to 20 medicines, up to 20 allergies, conditions ≤ 500 chars):

Either `encode(state)` produces a payload `p` where `new TextEncoder().encode(p).length ≤ 997`, or `qr.generate(p)` throws `RangeError("QR overflow")`.

This property verifies that no valid-looking input silently produces an unreadable QR code.

### P-3  No field value can inject a new field line

For any string `v` passed as any field value:

After encoding and decoding, the decoded state contains `v` only in the field it was assigned to. No other field in the decoded state contains any fragment of `v`, and the number of decoded top-level keys equals the number of fields in the input state.

This property verifies that the escaping of `\`, `|`, and `\n` prevents both pipe-splitting injection and line-boundary injection.

### P-4  No field value can inject a header or trailer

For any string `v` that contains the substring `REVENANT-RX/` or `END` (possibly with surrounding text):

`decode(encode(state))` where `state` contains `v` in some field still produces the correct state. The decoder does not terminate early or misidentify a version header.

### P-5  Staleness predicate is monotone

`isStale(savedAt, now)` takes `now` as an explicit parameter. For any fixed `now` and two dates `d1` and `d2` where `d1` is earlier than `d2`:

If `isStale(d1, now)` is true then `isStale(d2, now)` with `d2 < d1` (d2 earlier than d1) is also true. In other words, for a fixed `now`, if a snapshot saved at `d` is stale then any snapshot saved earlier than `d` is also stale. Staleness only increases as the saved date moves into the past.

---

## Card layout (print)

The printed card is 85.6 mm × 54 mm (ISO/IEC 7810 ID-1), printed at 300 dpi equivalent in the browser print engine.

```
┌────────────────────────────────────┐
│  FRONT                             │
│  [Name]            [Blood type]    │
│  DOB: YYYY-MM-DD                   │
│  ─────── Allergies ──────────────  │
│  [allergy rows]                    │
│  ─────── Medicines ──────────────  │
│  [medicine rows]                   │
│  ─────── Conditions ─────────────  │
│  [condition text]                  │
│  Emergency: [contact]              │
│  Updated: YYYY-MM-DD               │
│  [disclaimer line, 6pt]            │
├────────────────────────────────────┤  ← fold line
│  BACK                              │
│  [QR code, centred, ~40mm sq]      │
│  Scan to read medication data      │
│  スキャンして薬情報を読む             │
└────────────────────────────────────┘
```

Each label appears as `English label / Japanese label:` with the preferred-language label first. All text is black; background is white. No shadows, no colour, no images other than the QR code.
