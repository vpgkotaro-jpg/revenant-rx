/**
 * decoder.js — parses a plain-text QR payload back into a StateObject.
 *
 * Reverses escaping in this order:
 *   3. literal \n token → \n
 *   2. \| → |
 *   1. \\ → \
 *
 * Unknown keys are silently ignored (forward-compatibility).
 * Repeated keys (ALLERGY, MED) are collected into arrays preserving order.
 */

/**
 * Unescape a single component value (reversal of encoder escaping).
 *
 * Encoder order:  1. \ → \\   2. | → \|   3. \n → \n-token
 * Decoder order (reverse): scan left-to-right, consume one escape at a time.
 *   \\  → \
 *   \|  → |
 *   \n  (literal four chars: backslash + n) → actual newline
 *   anything else after \ → kept as-is
 *
 * @param {string} v
 * @returns {string}
 */
export function unescapeValue(v) {
  let result = '';
  for (let i = 0; i < v.length; i++) {
    if (v[i] === '\\' && i + 1 < v.length) {
      const next = v[i + 1];
      if (next === '\\') { result += '\\'; i++; }
      else if (next === '|') { result += '|';  i++; }
      else if (next === 'n') { result += '\n'; i++; }
      else { result += '\\'; } // unknown escape — keep backslash, next char handled next iteration
    } else {
      result += v[i];
    }
  }
  return result;
}

/**
 * Split a pipe-delimited value string, respecting \| escape sequences.
 * @param {string} value
 * @returns {string[]}
 */
function splitPipes(value) {
  // Split on | that is not preceded by an odd number of backslashes.
  // We use a manual scan to avoid regex lookahead.
  const parts = [];
  let current = '';
  for (let i = 0; i < value.length; i++) {
    const ch = value[i];
    if (ch === '\\' && i + 1 < value.length) {
      // Consume the escaped character as-is (keep both chars for unescaping later).
      current += ch + value[i + 1];
      i++;
    } else if (ch === '|') {
      parts.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  parts.push(current);
  return parts.map(unescapeValue);
}

/**
 * Parse a payload string into a StateObject.
 * @param {string} payload
 * @returns {object}
 */
export function decode(payload) {
  const lines = payload.split('\n');

  if (lines[0].trim() !== 'REVENANT-RX/1') {
    throw new SyntaxError('Invalid payload: missing REVENANT-RX/1 header');
  }

  const state = {
    name: '',
    birth: '',
    blood: '',
    allergies: [],
    medicines: [],
    condition: '',
    contact: '',
    lang: '',
    savedAt: '',
  };

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i];
    if (line === 'END') break;
    if (!line) continue;

    // Key is everything up to the first colon; value is the rest.
    const colonIdx = line.indexOf(':');
    if (colonIdx === -1) continue;

    const key = line.slice(0, colonIdx);
    const rawValue = line.slice(colonIdx + 1);

    switch (key) {
      case 'NAME':      state.name      = unescapeValue(rawValue); break;
      case 'BIRTH':     state.birth     = unescapeValue(rawValue); break;
      case 'BLOOD':     state.blood     = unescapeValue(rawValue); break;
      case 'CONDITION': state.condition = unescapeValue(rawValue); break;
      case 'CONTACT':   state.contact   = unescapeValue(rawValue); break;
      case 'LANG':      state.lang      = unescapeValue(rawValue); break;
      case 'UPDATED':   state.savedAt   = unescapeValue(rawValue); break;
      case 'NOTE':      /* disclaimer — not stored in state */      break;

      case 'ALLERGY': {
        const parts = splitPipes(rawValue);
        state.allergies.push({
          name:     parts[0] ?? '',
          type:     parts[1] ?? '',
          severity: parts[2] ?? '',
        });
        break;
      }

      case 'MED': {
        const parts = splitPipes(rawValue);
        state.medicines.push({
          name:     parts[0] ?? '',
          strength: parts[1] ?? '',
          dose:     parts[2] ?? '',
          timing:   parts[3] ?? '',
        });
        break;
      }

      default:
        // Unknown key — ignore for forward-compatibility.
        break;
    }
  }

  return state;
}
