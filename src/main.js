/**
 * main.js — application entry point.
 * Wires DOM events, coordinates modules, registers service worker.
 */

import { readForm, writeForm, addMedicineRow, addAllergyRow } from './form.js';
import { save, load, clear, isStale, medicinesChanged } from './storage.js';
import { encode } from './encoder.js';
import { generate, QR_CAPACITY_BYTES } from './qr.js';
import { renderCard } from './card.js';

// ---- Helpers ----

function today() {
  // Local calendar date (not UTC), so the card shows the date the user sees.
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function el(id) { return document.getElementById(id); }

function showBanner(id, text, withPrint = false) {
  const banner = el(id);
  if (!banner) return;
  banner.textContent = text;
  if (withPrint) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn btn-print-inline';
    btn.textContent = '印刷 / Print';
    btn.addEventListener('click', () => window.print());
    banner.appendChild(btn);
  }
  banner.hidden = false;
}

function hideBanner(id) {
  const banner = el(id);
  if (banner) banner.hidden = true;
}

// ---- On load ----

let loadedRecord = null;

function init() {
  loadedRecord = load();

  if (loadedRecord) {
    writeForm(loadedRecord.state);
    hideTombstone();

    // Staleness check
    if (isStale(loadedRecord.savedAt, new Date())) {
      showBanner(
        'banner-stale',
        '⚠️ カードの情報が90日以上古い可能性があります。内容を確認して再印刷してください。/ Your card may be over 90 days old. Please review and reprint. ',
        true
      );
    }
  } else {
    writeForm({});
    showTombstone();
  }

  wireButtons();
}

// ---- Tombstone empty state ----

function showTombstone() {
  const ts = el('tombstone');
  if (ts) ts.hidden = false;
  const preview = el('card-preview-wrapper');
  if (preview) preview.hidden = true;
}

function hideTombstone() {
  const ts = el('tombstone');
  if (ts) ts.hidden = true;
}

// ---- Button wiring ----

function wireButtons() {
  el('btn-add-medicine')?.addEventListener('click', () => addMedicineRow());
  el('btn-add-allergy')?.addEventListener('click', () => addAllergyRow());

  el('btn-save')?.addEventListener('click', () => {
    const state = readForm();
    const savedAt = today();
    state.savedAt = savedAt;
    try {
      save(state);
      if (loadedRecord && medicinesChanged(loadedRecord.state, state)) {
        showBanner('banner-reprint', '💊 薬の情報が変更されました。カードを再印刷してください。/ Medicine changed — please reprint your card.', true);
      }
      loadedRecord = { state, savedAt: new Date() };
      hideBanner('banner-stale');
      showStatus('✅ 保存しました / Saved');
    } catch (err) {
      showStatus(`❌ 保存に失敗しました: ${err.message} / Save failed: ${err.message}`);
    }
  });

  el('btn-generate')?.addEventListener('click', () => {
    const state = readForm();
    const savedAt = today();
    state.savedAt = savedAt;

    let payload;
    try {
      payload = encode(state);
    } catch (err) {
      showOverflowWarning(state, `エンコードエラー / Encode error: ${err.message}`);
      return;
    }

    let qrResult;
    try {
      qrResult = generate(payload);
    } catch (err) {
      if (err instanceof RangeError && err.message === 'QR overflow') {
        showOverflowWarning(state, payload);
        return;
      }
      showStatus(`❌ QR生成エラー: ${err.message}`);
      return;
    }

    // Render card
    const wrapper = el('card-preview-wrapper');
    if (wrapper) {
      wrapper.innerHTML = '';
      const fragment = renderCard(state, qrResult.dataUrl);
      wrapper.appendChild(fragment);
      wrapper.hidden = false;
      triggerCardAnimation(wrapper);
    }
    hideTombstone();
    hideBanner('overflow-warning');

    // Save
    try {
      save(state);
      if (loadedRecord && medicinesChanged(loadedRecord.state, state)) {
        showBanner('banner-reprint', '💊 薬の情報が変更されました。カードを再印刷してください。/ Medicine changed — please reprint your card.', true);
      }
      loadedRecord = { state, savedAt: new Date() };
      hideBanner('banner-stale');
    } catch {
      // Non-fatal: QR was generated; storage failure is reported elsewhere
    }

    showStatus(`✅ カードを生成しました (QR v${qrResult.version}) / Card generated`);
  });

  el('btn-print')?.addEventListener('click', () => window.print());

  el('btn-clear')?.addEventListener('click', () => {
    if (confirm('すべてのデータを削除しますか？この操作は取り消せません。\nClear all data? This cannot be undone.')) {
      clear();
      loadedRecord = null;
      writeForm({});
      const wrapper = el('card-preview-wrapper');
      if (wrapper) { wrapper.innerHTML = ''; wrapper.hidden = true; }
      hideBanner('banner-stale');
      hideBanner('banner-reprint');
      hideBanner('overflow-warning');
      showTombstone();
      showStatus('🗑️ データを削除しました / All data cleared');
    }
  });
}

// ---- Overflow warning ----

function showOverflowWarning(state, payloadOrMsg) {
  const container = el('overflow-warning');
  if (!container) return;

  // Calculate field sizes
  const fields = [
    { name: '氏名/Name', value: state.name ?? '' },
    { name: '病状/Conditions', value: state.condition ?? '' },
    { name: '緊急連絡先/Contact', value: state.contact ?? '' },
    ...(state.medicines ?? []).map((m, i) =>
      ({ name: `薬${i + 1}/Med ${i + 1}`, value: [m.name, m.strength, m.dose, m.timing].join(' ') })
    ),
    ...(state.allergies ?? []).map((a, i) =>
      ({ name: `アレルギー${i + 1}/Allergy ${i + 1}`, value: [a.name, a.type, a.severity].join(' ') })
    ),
  ];

  fields.sort((a, b) => b.value.length - a.value.length);
  const top3 = fields.slice(0, 3);

  let html = `<p><strong>⚠️ データがQRコードに収まりません。/ Data too long for QR code.</strong></p>`;
  html += `<p>最も長いフィールド / Longest fields:</p><ul>`;
  top3.forEach(({ name, value }) => {
    html += `<li>${name}: ${value.length} 文字 / chars</li>`;
  });
  html += `</ul><p>フィールドを短くしてから再度試してください。/ Please shorten these fields and try again.</p>`;

  container.innerHTML = html;
  container.hidden = false;

  const wrapper = el('card-preview-wrapper');
  if (wrapper) { wrapper.innerHTML = ''; wrapper.hidden = true; }
}

// ---- Status message ----

function showStatus(msg) {
  const s = el('status-message');
  if (!s) return;
  s.textContent = msg;
  s.hidden = false;
  setTimeout(() => { s.hidden = true; }, 4000);
}

// ---- Card animation ----

function triggerCardAnimation(wrapper) {
  // Respect prefers-reduced-motion
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReduced) return;

  wrapper.classList.remove('card-restore-active');
  void wrapper.offsetWidth; // force reflow
  wrapper.classList.add('card-restore-active');
  wrapper.addEventListener('animationend', () => {
    wrapper.classList.remove('card-restore-active');
  }, { once: true });
}

// ---- Service worker ----

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js')
    .catch((err) => console.warn('SW registration failed:', err));
}

// ---- Boot ----

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
