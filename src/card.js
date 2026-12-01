/**
 * card.js — builds the printable card DOM fragment.
 * No knowledge of storage, encoding, or QR generation.
 */

/** Bilingual label pairs [English, Japanese].  Preferred language appears first. */
const LABELS = {
  name:      ['Name', '氏名'],
  birth:     ['DOB', '生年月日'],
  blood:     ['Blood', '血液型'],
  allergies: ['Allergies', 'アレルギー'],
  medicines: ['Medicines', '薬'],
  condition: ['Conditions', '病状'],
  contact:   ['Emergency', '緊急連絡先'],
  updated:   ['Updated', '更新日'],
  scan:      ['Scan to read medication data', 'スキャンして薬情報を読む'],
  disclaimer:['Not medical advice.', '医療アドバイスではありません。'],
};

/**
 * Returns the bilingual label string with the preferred language first.
 * @param {string} key
 * @param {'ja'|'en'} lang
 * @returns {string}
 */
function label(key, lang) {
  const [en, ja] = LABELS[key];
  return lang === 'ja' ? `${ja} / ${en}` : `${en} / ${ja}`;
}

function escHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Build a row element for a card section. Returns null if value is empty.
 * @param {string} labelText
 * @param {string} value
 * @returns {HTMLElement|null}
 */
function makeRow(labelText, value) {
  if (!value || value.trim() === '') return null;
  const div = document.createElement('div');
  div.className = 'card-row';
  div.innerHTML = `<span class="card-label">${escHtml(labelText)}:</span> <span class="card-value">${escHtml(value)}</span>`;
  return div;
}

/**
 * Build and return a DOM fragment representing both faces of the card.
 * @param {object} state
 * @param {string} qrDataUrl
 * @returns {DocumentFragment}
 */
export function renderCard(state, qrDataUrl) {
  const lang = state.lang === 'en' ? 'en' : 'ja';
  const frag = document.createDocumentFragment();

  // --- FRONT ---
  const front = document.createElement('div');
  front.className = 'card-face card-front';

  // Header: name + blood type
  const header = document.createElement('div');
  header.className = 'card-header';
  if (state.name) {
    const nameEl = document.createElement('div');
    nameEl.className = 'card-name';
    nameEl.textContent = state.name;
    header.appendChild(nameEl);
  }
  if (state.blood) {
    const bloodEl = document.createElement('div');
    bloodEl.className = 'card-blood';
    bloodEl.textContent = state.blood;
    header.appendChild(bloodEl);
  }
  if (header.hasChildNodes()) front.appendChild(header);

  // DOB
  const dobRow = makeRow(label('birth', lang), state.birth);
  if (dobRow) front.appendChild(dobRow);

  // Allergies
  if (state.allergies && state.allergies.length > 0) {
    const section = document.createElement('div');
    section.className = 'card-section';
    const sectionTitle = document.createElement('div');
    sectionTitle.className = 'card-section-title';
    sectionTitle.textContent = label('allergies', lang);
    section.appendChild(sectionTitle);
    state.allergies.forEach((alg) => {
      if (!alg.name) return;
      const row = document.createElement('div');
      row.className = 'card-row card-allergy-row';
      const severityMap = { mild: '軽度/Mild', moderate: '中等度/Moderate', severe: '重度/Severe' };
      const typeMap = { food: '食品/Food', drug: '薬/Drug', other: 'その他/Other' };
      row.textContent = `${alg.name} (${typeMap[alg.type] ?? alg.type}) — ${severityMap[alg.severity] ?? alg.severity}`;
      section.appendChild(row);
    });
    front.appendChild(section);
  }

  // Medicines
  if (state.medicines && state.medicines.length > 0) {
    const section = document.createElement('div');
    section.className = 'card-section';
    const sectionTitle = document.createElement('div');
    sectionTitle.className = 'card-section-title';
    sectionTitle.textContent = label('medicines', lang);
    section.appendChild(sectionTitle);
    state.medicines.forEach((med) => {
      if (!med.name) return;
      const row = document.createElement('div');
      row.className = 'card-row card-med-row';
      const parts = [med.name, med.strength, med.dose, med.timing].filter(Boolean);
      row.textContent = parts.join(' · ');
      section.appendChild(row);
    });
    front.appendChild(section);
  }

  // Conditions
  if (state.condition) {
    const section = document.createElement('div');
    section.className = 'card-section';
    const sectionTitle = document.createElement('div');
    sectionTitle.className = 'card-section-title';
    sectionTitle.textContent = label('condition', lang);
    section.appendChild(sectionTitle);
    // Handle newlines in conditions
    state.condition.split('\n').forEach((line) => {
      if (!line.trim()) return;
      const row = document.createElement('div');
      row.className = 'card-row';
      row.textContent = line;
      section.appendChild(row);
    });
    front.appendChild(section);
  }

  // Emergency contact
  const contactRow = makeRow(label('contact', lang), state.contact);
  if (contactRow) front.appendChild(contactRow);

  // Updated date
  const updatedRow = makeRow(label('updated', lang), state.savedAt);
  if (updatedRow) front.appendChild(updatedRow);

  // Disclaimer
  const disclaimer = document.createElement('div');
  disclaimer.className = 'card-disclaimer';
  disclaimer.textContent = `${LABELS.disclaimer[0]} ${LABELS.disclaimer[1]}`;
  front.appendChild(disclaimer);

  frag.appendChild(front);

  // --- FOLD LINE ---
  const fold = document.createElement('div');
  fold.className = 'card-fold';
  fold.setAttribute('aria-hidden', 'true');
  frag.appendChild(fold);

  // --- BACK ---
  const back = document.createElement('div');
  back.className = 'card-face card-back';

  if (qrDataUrl) {
    const qrImg = document.createElement('img');
    qrImg.src = qrDataUrl;
    qrImg.alt = 'QR code containing medication data';
    qrImg.className = 'card-qr';
    back.appendChild(qrImg);
  }

  const scanNote = document.createElement('div');
  scanNote.className = 'card-scan-note';
  const [scanEn, scanJa] = LABELS.scan;
  scanNote.innerHTML = lang === 'ja'
    ? `${escHtml(scanJa)}<br>${escHtml(scanEn)}`
    : `${escHtml(scanEn)}<br>${escHtml(scanJa)}`;
  back.appendChild(scanNote);

  frag.appendChild(back);

  return frag;
}
