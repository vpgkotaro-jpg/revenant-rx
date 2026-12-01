import { test } from 'node:test';
import assert from 'node:assert/strict';
import fc from 'fast-check';

import { generate, QR_CAPACITY_BYTES } from '../src/qr.js';
import { encode } from '../src/encoder.js';

// --- Unit tests ---

test('QR_CAPACITY_BYTES is 997', () => {
  assert.equal(QR_CAPACITY_BYTES, 997);
});

test('a short payload generates without throwing', () => {
  const result = generate('Hello, 世界');
  assert.ok(result.dataUrl.startsWith('data:image/svg+xml;base64,'));
  assert.ok(result.version >= 1 && result.version <= 25);
});

test('a payload of exactly 997 bytes generates without throwing', () => {
  // Build a payload that is exactly 997 UTF-8 bytes.
  const target = 997;
  const payload = 'A'.repeat(target);
  assert.equal(new TextEncoder().encode(payload).length, target);
  const result = generate(payload);
  assert.ok(result.dataUrl.startsWith('data:'));
  assert.ok(result.version <= 25);
});

test('a payload of 998 bytes throws RangeError("QR overflow")', () => {
  const payload = 'A'.repeat(998);
  assert.equal(new TextEncoder().encode(payload).length, 998);
  assert.throws(
    () => generate(payload),
    (err) => err instanceof RangeError && err.message === 'QR overflow'
  );
});

test('returned version is <= 25', () => {
  const result = generate('Short payload');
  assert.ok(result.version <= 25, `version ${result.version} should be <= 25`);
});

test('returned version is >= 1', () => {
  const result = generate('x');
  assert.ok(result.version >= 1, `version ${result.version} should be >= 1`);
});

test('smaller payload produces smaller or equal version than larger payload', () => {
  const small = generate('Hi');
  const large = generate('A'.repeat(500));
  assert.ok(small.version <= large.version);
});

test('empty payload generates a valid QR', () => {
  const result = generate('');
  assert.ok(result.dataUrl.startsWith('data:'));
  assert.ok(result.version >= 1);
});

// --- P-2: for plausible-sized state, generate either succeeds within capacity or throws RangeError ---

const shortStr = (max) => fc.string({ minLength: 0, maxLength: max });
const medArb = fc.record({
  name: shortStr(80),
  strength: shortStr(80),
  dose: shortStr(80),
  timing: shortStr(80),
});
const algArb = fc.record({
  name: shortStr(80),
  type: shortStr(20),
  severity: shortStr(20),
});
const plausibleStateArb = fc.record({
  name: shortStr(100),
  birth: shortStr(10),
  blood: shortStr(5),
  allergies: fc.array(algArb, { minLength: 0, maxLength: 20 }),
  medicines: fc.array(medArb, { minLength: 0, maxLength: 20 }),
  condition: shortStr(500),
  contact: shortStr(200),
  lang: fc.oneof(fc.constant('ja'), fc.constant('en')),
  savedAt: shortStr(10),
});

test('P-2: for plausible state, generate succeeds within 1273 bytes or throws RangeError', () => {
  fc.assert(
    fc.property(plausibleStateArb, (state) => {
      const payload = encode(state);
      const byteLen = new TextEncoder().encode(payload).length;

      if (byteLen <= QR_CAPACITY_BYTES) {
        // Must succeed
        const result = generate(payload);
        assert.ok(result.dataUrl.startsWith('data:'));
        assert.ok(result.version >= 1 && result.version <= 25);
      } else {
        // Must throw RangeError("QR overflow")
        assert.throws(
          () => generate(payload),
          (err) => err instanceof RangeError && err.message === 'QR overflow'
        );
      }
    }),
    { numRuns: 200 }
  );
});
