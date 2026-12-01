import { test } from 'node:test';
import assert from 'node:assert/strict';
import fc from 'fast-check';

import { isStale, medicinesChanged } from '../src/storage.js';

// --- isStale unit tests ---

test('isStale: false when age is 0 days (same instant)', () => {
  const now = new Date('2026-01-01T12:00:00Z');
  assert.equal(isStale(now, now), false);
});

test('isStale: false when age is 89 whole days', () => {
  const now = new Date('2026-04-01T00:00:00Z');
  const savedAt = new Date(now.getTime() - 89 * 24 * 60 * 60 * 1000);
  assert.equal(isStale(savedAt, now), false);
});

test('isStale: true at exactly 90 whole days (boundary)', () => {
  const now = new Date('2026-04-01T00:00:00Z');
  const savedAt = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
  assert.equal(isStale(savedAt, now), true);
});

test('isStale: true when age is 91 days', () => {
  const now = new Date('2026-04-01T00:00:00Z');
  const savedAt = new Date(now.getTime() - 91 * 24 * 60 * 60 * 1000);
  assert.equal(isStale(savedAt, now), true);
});

test('isStale: false for 1 ms before 90-day boundary', () => {
  const now = new Date('2026-04-01T00:00:00Z');
  // 90 days - 1 ms → floor → 89 whole days
  const savedAt = new Date(now.getTime() - (90 * 24 * 60 * 60 * 1000 - 1));
  assert.equal(isStale(savedAt, now), false);
});

// --- medicinesChanged unit tests ---

test('medicinesChanged: false for identical medicine arrays', () => {
  const state = { medicines: [{ name: 'Aspirin', strength: '100mg', dose: '1', timing: 'morning' }] };
  assert.equal(medicinesChanged(state, state), false);
});

test('medicinesChanged: true when medicine is added', () => {
  const prev = { medicines: [] };
  const next = { medicines: [{ name: 'Aspirin', strength: '100mg', dose: '1', timing: 'morning' }] };
  assert.equal(medicinesChanged(prev, next), true);
});

test('medicinesChanged: true when medicine is removed', () => {
  const prev = { medicines: [{ name: 'Aspirin', strength: '100mg', dose: '1', timing: 'morning' }] };
  const next = { medicines: [] };
  assert.equal(medicinesChanged(prev, next), true);
});

test('medicinesChanged: true when medicine field is edited', () => {
  const prev = { medicines: [{ name: 'Aspirin', strength: '100mg', dose: '1', timing: 'morning' }] };
  const next = { medicines: [{ name: 'Aspirin', strength: '200mg', dose: '1', timing: 'morning' }] };
  assert.equal(medicinesChanged(prev, next), true);
});

test('medicinesChanged: false when non-medicine field changes', () => {
  const prev = { name: 'Alice', medicines: [{ name: 'Aspirin' }] };
  const next = { name: 'Bob', medicines: [{ name: 'Aspirin' }] };
  assert.equal(medicinesChanged(prev, next), false);
});

test('medicinesChanged: handles missing medicines key gracefully', () => {
  assert.equal(medicinesChanged({}, {}), false);
  assert.equal(medicinesChanged({}, { medicines: [{ name: 'X' }] }), true);
});

// --- P-5: Staleness monotone property test ---

test('P-5: isStale is monotone — if stale at d, then stale at any earlier date (fixed now)', () => {
  // For a fixed now, if isStale(d, now) is true then for any d2 < d, isStale(d2, now) is also true.
  // We generate d (savedAt of a stale snapshot) and an offset making d2 even earlier.
  fc.assert(
    fc.property(
      // d1 as days-before-now offset (91..365)
      fc.integer({ min: 91, max: 365 }),
      // extra days to subtract to get d2 (d2 is older/earlier)
      fc.integer({ min: 1, max: 365 }),
      (daysAgo, extraDays) => {
        const now = new Date('2026-06-01T00:00:00Z');
        const d1 = new Date(now.getTime() - daysAgo * 24 * 60 * 60 * 1000);
        const d2 = new Date(d1.getTime() - extraDays * 24 * 60 * 60 * 1000);
        // d1 is 91+ days ago → stale; d2 is even older → must also be stale
        const staleAtD1 = isStale(d1, now);
        const staleAtD2 = isStale(d2, now);
        // d1 is guaranteed stale (daysAgo >= 91), d2 is older, must also be stale
        return staleAtD1 === true && staleAtD2 === true;
      }
    ),
    { numRuns: 500 }
  );
});

test('P-5: isStale is monotone — not-stale at d means not-stale at any later date', () => {
  fc.assert(
    fc.property(
      // d1 as days-before-now offset (0..89) → not stale
      fc.integer({ min: 0, max: 89 }),
      // d2 is more recent by some amount (d2 saved after d1 → d2 less old → less likely stale)
      fc.integer({ min: 1, max: 89 }),
      (daysAgo, lessAgo) => {
        const now = new Date('2026-06-01T00:00:00Z');
        const d1 = new Date(now.getTime() - daysAgo * 24 * 60 * 60 * 1000);
        // d2 is saved more recently (fewer days ago), so it's even less stale
        const d2DaysAgo = Math.max(0, daysAgo - lessAgo);
        const d2 = new Date(now.getTime() - d2DaysAgo * 24 * 60 * 60 * 1000);
        const staleAtD1 = isStale(d1, now);
        const staleAtD2 = isStale(d2, now);
        // If d1 is not stale, d2 (more recent) must also not be stale
        if (!staleAtD1) {
          return staleAtD2 === false;
        }
        return true; // d1 stale: no constraint on d2 from this direction
      }
    ),
    { numRuns: 500 }
  );
});
