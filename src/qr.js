/**
 * qr.js — QR code generation wrapper.
 *
 * Uses src/vendor/qrcode-generator.js (MIT, Kazuhiko Arase).
 * Mode: byte (UTF-8). ECC: M. Type: smallest 1–25 that fits.
 *
 * generate(payload) → { dataUrl: string, version: number }
 * Throws RangeError("QR overflow") if payload exceeds QR_CAPACITY_BYTES.
 */

import qrcode from './vendor/qrcode-generator.js';

/** Byte capacity of QR version 25 / ECC M in byte mode (UTF-8). */
export const QR_CAPACITY_BYTES = 997;

// Enable UTF-8 byte mode globally.
qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8'];

/**
 * Generate a QR code data URL from a payload string.
 *
 * @param {string} payload
 * @returns {{ dataUrl: string, version: number }}
 */
export function generate(payload) {
  const byteLength = new TextEncoder().encode(payload).length;

  if (byteLength > QR_CAPACITY_BYTES) {
    throw new RangeError('QR overflow');
  }

  // Find the smallest type number (1–25) that fits this payload.
  let qr = null;
  let chosenVersion = null;

  for (let typeNumber = 1; typeNumber <= 25; typeNumber++) {
    try {
      const candidate = qrcode(typeNumber, 'M');
      candidate.addData(payload, 'Byte');
      candidate.make();
      qr = candidate;
      chosenVersion = typeNumber;
      break;
    } catch {
      // This type number is too small; try the next one.
    }
  }

  if (!qr) {
    // Should not happen if byteLength <= QR_CAPACITY_BYTES, but guard anyway.
    throw new RangeError('QR overflow');
  }

  const dataUrl = qrToDataUrl(qr);

  return { dataUrl, version: chosenVersion };
}

/**
 * Convert a qrcode instance to a data URL via an SVG string.
 * Works in both browser and Node environments (no Canvas needed).
 *
 * @param {object} qr — a made qrcode instance
 * @returns {string} — data:image/svg+xml;base64,...
 */
function qrToDataUrl(qr) {
  const size = qr.getModuleCount();
  const cellSize = 4; // px per module
  const margin = 4;   // modules of quiet zone
  const totalPx = (size + margin * 2) * cellSize;

  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${totalPx}" height="${totalPx}" viewBox="0 0 ${totalPx} ${totalPx}">`;
  svg += `<rect width="${totalPx}" height="${totalPx}" fill="white"/>`;

  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      if (qr.isDark(row, col)) {
        const x = (col + margin) * cellSize;
        const y = (row + margin) * cellSize;
        svg += `<rect x="${x}" y="${y}" width="${cellSize}" height="${cellSize}" fill="black"/>`;
      }
    }
  }

  svg += '</svg>';

  // Encode as base64 data URL (works in both browser and Node 16+)
  const b64 = typeof btoa !== 'undefined'
    ? btoa(unescape(encodeURIComponent(svg)))
    : Buffer.from(svg, 'utf-8').toString('base64');

  return `data:image/svg+xml;base64,${b64}`;
}
