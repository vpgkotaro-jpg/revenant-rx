import { test } from 'node:test';
import assert from 'node:assert/strict';
import fc from 'fast-check';

import { encode } from '../src/encoder.js';
import { decode } from '../src/decoder.js';

// Helper: empty state
const emptyState = () => ({
  name: '',
  birth: '',
  blood: '',
  allergies: [],
  medicines: [],
  condition: '',
  contact: '',
  lang: '',
  savedAt: '',
});

// Helper: round-trip
function roundTrip(state) {
  return decode(encode(state));
}

// --- Unit tests ---

test('encode/decode: empty state round-trips', () => {
  const state = emptyState();
  const result = roundTrip(state);
  assert.equal(result.name, '');
  assert.equal(result.birth, '');
  assert.equal(result.blood, '');
  assert.deepEqual(result.allergies, []);
  assert.deepEqual(result.medicines, []);
});

test('encode/decode: all fields populated round-trips', () => {
  const state = {
    name: '田中 花子',
    birth: '1975-03-22',
    blood: 'A+',
    allergies: [
      { name: 'Penicillin', type: 'drug', severity: 'severe' },
      { name: 'Peanuts', type: 'food', severity: 'moderate' },
    ],
    medicines: [
      { name: 'Metformin', strength: '500mg', dose: '2 tablets', timing: 'morning, evening' },
    ],
    condition: 'Type 2 diabetes\nHypertension',
    contact: '田中 一郎 000-0000-0000',
    lang: 'ja',
    savedAt: '2026-12-01',
  };
  const result = roundTrip(state);
  assert.equal(result.name, state.name);
  assert.equal(result.birth, state.birth);
  assert.equal(result.blood, state.blood);
  assert.deepEqual(result.allergies, state.allergies);
  assert.deepEqual(result.medicines, state.medicines);
  assert.equal(result.condition, state.condition);
  assert.equal(result.contact, state.contact);
  assert.equal(result.lang, state.lang);
  assert.equal(result.savedAt, state.savedAt);
});

test('encode/decode: medicine value with pipe character round-trips', () => {
  const state = {
    ...emptyState(),
    medicines: [{ name: 'Drug|A', strength: '10mg', dose: '1', timing: 'morning' }],
  };
  const result = roundTrip(state);
  assert.equal(result.medicines[0].name, 'Drug|A');
});

test('encode/decode: field value with newline round-trips', () => {
  const state = { ...emptyState(), condition: 'Line one\nLine two' };
  const result = roundTrip(state);
  assert.equal(result.condition, 'Line one\nLine two');
});

test('encode/decode: field value containing REVENANT-RX/1 survives round-trip', () => {
  const state = { ...emptyState(), condition: 'REVENANT-RX/1 is the header' };
  const result = roundTrip(state);
  assert.equal(result.condition, 'REVENANT-RX/1 is the header');
});

test('encode/decode: field value containing END survives round-trip', () => {
  const state = { ...emptyState(), contact: 'The END is near' };
  const result = roundTrip(state);
  assert.equal(result.contact, 'The END is near');
});

test('encode/decode: field value with backslash round-trips', () => {
  const state = { ...emptyState(), name: 'Smith\\Jones' };
  const result = roundTrip(state);
  assert.equal(result.name, 'Smith\\Jones');
});

test('encode/decode: field value with colon round-trips', () => {
  const state = { ...emptyState(), contact: 'Dr. Smith: 000-0000-0000' };
  const result = roundTrip(state);
  assert.equal(result.contact, 'Dr. Smith: 000-0000-0000');
});

test('encode/decode: order of repeated ALLERGY entries is preserved', () => {
  const state = {
    ...emptyState(),
    allergies: [
      { name: 'First', type: 'food', severity: 'mild' },
      { name: 'Second', type: 'drug', severity: 'severe' },
      { name: 'Third', type: 'food', severity: 'moderate' },
    ],
  };
  const result = roundTrip(state);
  assert.equal(result.allergies[0].name, 'First');
  assert.equal(result.allergies[1].name, 'Second');
  assert.equal(result.allergies[2].name, 'Third');
});

test('encode/decode: order of repeated MED entries is preserved', () => {
  const state = {
    ...emptyState(),
    medicines: [
      { name: 'Alpha', strength: '10mg', dose: '1', timing: 'morning' },
      { name: 'Beta', strength: '20mg', dose: '2', timing: 'evening' },
    ],
  };
  const result = roundTrip(state);
  assert.equal(result.medicines[0].name, 'Alpha');
  assert.equal(result.medicines[1].name, 'Beta');
});

test('payload header is REVENANT-RX/1', () => {
  const payload = encode(emptyState());
  assert.ok(payload.startsWith('REVENANT-RX/1\n'));
});

test('payload trailer is END', () => {
  const payload = encode(emptyState());
  assert.ok(payload.endsWith('\nEND'));
});

test('NOTE line is always present', () => {
  const payload = encode(emptyState());
  assert.ok(payload.includes('\nNOTE:Not medical advice.'));
});

// --- Property tests ---

// Arbitraries
const safeString = fc.string({ minLength: 0, maxLength: 100 });
const allergyArb = fc.record({
  name: safeString,
  type: fc.oneof(fc.constant('food'), fc.constant('drug'), safeString),
  severity: safeString,
});
const medicineArb = fc.record({
  name: safeString,
  strength: safeString,
  dose: safeString,
  timing: safeString,
});
const stateArb = fc.record({
  name: safeString,
  birth: safeString,
  blood: safeString,
  allergies: fc.array(allergyArb, { minLength: 0, maxLength: 10 }),
  medicines: fc.array(medicineArb, { minLength: 0, maxLength: 10 }),
  condition: safeString,
  contact: safeString,
  lang: fc.oneof(fc.constant('ja'), fc.constant('en'), fc.constant('')),
  savedAt: safeString,
});

// P-1: encode/decode round-trip for arbitrary state
test('P-1: encode/decode round-trip for arbitrary state', () => {
  fc.assert(
    fc.property(stateArb, (state) => {
      const result = roundTrip(state);
      // Every field that was non-empty must round-trip exactly
      assert.equal(result.name, state.name);
      assert.equal(result.birth, state.birth);
      assert.equal(result.blood, state.blood);
      assert.equal(result.condition, state.condition);
      assert.equal(result.contact, state.contact);
      assert.equal(result.lang, state.lang);
      assert.equal(result.savedAt, state.savedAt);
      assert.equal(result.allergies.length, state.allergies.length);
      for (let i = 0; i < state.allergies.length; i++) {
        assert.equal(result.allergies[i].name, state.allergies[i].name);
        assert.equal(result.allergies[i].type, state.allergies[i].type);
        assert.equal(result.allergies[i].severity, state.allergies[i].severity);
      }
      assert.equal(result.medicines.length, state.medicines.length);
      for (let i = 0; i < state.medicines.length; i++) {
        assert.equal(result.medicines[i].name, state.medicines[i].name);
        assert.equal(result.medicines[i].strength, state.medicines[i].strength);
        assert.equal(result.medicines[i].dose, state.medicines[i].dose);
        assert.equal(result.medicines[i].timing, state.medicines[i].timing);
      }
    }),
    { numRuns: 500 }
  );
});

// P-3: no field value can inject a new field line
test('P-3: no field value can inject a new field line', () => {
  fc.assert(
    fc.property(safeString, (injected) => {
      const state = { ...emptyState(), name: injected };
      const result = roundTrip(state);
      // The injected value must only appear in `name`, not bleed into other fields
      assert.equal(result.name, injected);
      // No allergy or medicine should contain the injected value unless it was put there
      assert.equal(result.allergies.length, 0);
      assert.equal(result.medicines.length, 0);
    }),
    { numRuns: 500 }
  );
});

// P-3 extended: injection via medicine component
test('P-3: pipe injection in medicine field cannot split into extra components', () => {
  fc.assert(
    fc.property(safeString, (injected) => {
      const state = {
        ...emptyState(),
        medicines: [{ name: injected, strength: 'X', dose: 'Y', timing: 'Z' }],
      };
      const result = roundTrip(state);
      assert.equal(result.medicines.length, 1);
      assert.equal(result.medicines[0].name, injected);
      assert.equal(result.medicines[0].strength, 'X');
      assert.equal(result.medicines[0].dose, 'Y');
      assert.equal(result.medicines[0].timing, 'Z');
    }),
    { numRuns: 500 }
  );
});

// P-4: no field value can inject a header or trailer
test('P-4: field values containing REVENANT-RX/ do not corrupt parsing', () => {
  fc.assert(
    fc.property(
      fc.string({ minLength: 0, maxLength: 50 }),
      fc.string({ minLength: 0, maxLength: 50 }),
      (prefix, suffix) => {
        const injected = prefix + 'REVENANT-RX/' + suffix;
        const state = { ...emptyState(), condition: injected };
        const result = roundTrip(state);
        assert.equal(result.condition, injected);
      }
    ),
    { numRuns: 300 }
  );
});

test('P-4: field values containing END do not cause premature termination', () => {
  fc.assert(
    fc.property(
      fc.string({ minLength: 0, maxLength: 50 }),
      fc.string({ minLength: 0, maxLength: 50 }),
      (prefix, suffix) => {
        const injected = prefix + 'END' + suffix;
        const state = {
          ...emptyState(),
          contact: injected,
          name: 'Should survive',
        };
        const result = roundTrip(state);
        assert.equal(result.contact, injected);
        // name must survive even though contact contains END
        assert.equal(result.name, 'Should survive');
      }
    ),
    { numRuns: 300 }
  );
});
