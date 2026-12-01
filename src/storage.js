/**
 * storage.js — localStorage persistence and staleness logic.
 * Nothing in this module touches the DOM, encodes payloads, or generates QR codes.
 */

const STORAGE_KEY = 'revenant-rx.state';

/**
 * Save a state object and the current timestamp to localStorage.
 * @param {object} state
 */
export function save(state) {
  const record = {
    state,
    savedAt: new Date().toISOString(),
  };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(record));
  } catch (err) {
    throw new Error(`Failed to save to localStorage: ${err.message}`);
  }
}

/**
 * Load the saved record from localStorage.
 * @returns {{ state: object, savedAt: Date } | null}
 */
export function load() {
  let raw;
  try {
    raw = localStorage.getItem(STORAGE_KEY);
  } catch (err) {
    return null;
  }
  if (!raw) return null;
  try {
    const record = JSON.parse(raw);
    return {
      state: record.state,
      savedAt: new Date(record.savedAt),
    };
  } catch {
    return null;
  }
}

/**
 * Remove the saved record from localStorage.
 */
export function clear() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Silently ignore removal failures.
  }
}

/**
 * Returns true if the saved snapshot is stale: age >= 90 whole days.
 * Both parameters are required so this function is pure and testable.
 *
 * @param {Date} savedAt  — the date the snapshot was saved
 * @param {Date} now      — the reference "current" date
 * @returns {boolean}
 */
export function isStale(savedAt, now) {
  const msPerDay = 24 * 60 * 60 * 1000;
  const ageMs = now.getTime() - savedAt.getTime();
  const ageWholeDays = Math.floor(ageMs / msPerDay);
  return ageWholeDays >= 90;
}

/**
 * Returns true if the medicines array in `next` differs from `prev`.
 * Comparison is structural (JSON stringify), so order matters.
 *
 * @param {object} prev
 * @param {object} next
 * @returns {boolean}
 */
export function medicinesChanged(prev, next) {
  const prevMeds = JSON.stringify(prev?.medicines ?? []);
  const nextMeds = JSON.stringify(next?.medicines ?? []);
  return prevMeds !== nextMeds;
}
