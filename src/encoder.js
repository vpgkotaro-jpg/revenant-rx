/**
 * encoder.js — converts a StateObject to the canonical plain-text QR payload.
 *
 * Payload format (design.md):
 *   REVENANT-RX/1
 *   KEY:value
 *   ...
 *   END
 *
 * Repeating keys (ALLERGY, MED) appear once per entry.
 * Empty optional fields produce no line.
 * UPDATED comes from state.savedAt (last-saved date, not QR-generated date).
 */

const HEADER = 'REVENANT-RX/1';
const FOOTER = 'END';
const NOTE = 'Not medical advice. Written by the card holder.';

/**
 * Escape a single component value:
 * 1. \ → \\
 * 2. | → \|
 * 3. \n / \r\n / \r → literal \n token
 *
 * @param {string} v
 * @returns {string}
 */
export function escapeValue(v) {
  return String(v)
    .replace(/\\/g, '\\\\')
    .replace(/\|/g, '\\|')
    .replace(/\r\n|\r|\n/g, '\\n');
}

/**
 * Encode a StateObject into the canonical payload string.
 *
 * @param {object} state
 * @returns {string}
 */
export function encode(state) {
  const lines = [HEADER];

  const push = (key, value) => {
    if (value !== undefined && value !== null && value !== '') {
      lines.push(`${key}:${escapeValue(value)}`);
    }
  };

  push('NAME', state.name);
  push('BIRTH', state.birth);
  push('BLOOD', state.blood);

  for (const allergy of (state.allergies ?? [])) {
    const parts = [
      escapeValue(allergy.name ?? ''),
      escapeValue(allergy.type ?? ''),
      escapeValue(allergy.severity ?? ''),
    ];
    lines.push(`ALLERGY:${parts.join('|')}`);
  }

  for (const med of (state.medicines ?? [])) {
    const parts = [
      escapeValue(med.name ?? ''),
      escapeValue(med.strength ?? ''),
      escapeValue(med.dose ?? ''),
      escapeValue(med.timing ?? ''),
    ];
    lines.push(`MED:${parts.join('|')}`);
  }

  push('CONDITION', state.condition);
  push('CONTACT', state.contact);
  push('LANG', state.lang);

  // UPDATED is the last-saved date, not the QR generation date.
  push('UPDATED', state.savedAt);

  lines.push(`NOTE:${NOTE}`);
  lines.push(FOOTER);

  return lines.join('\n');
}
