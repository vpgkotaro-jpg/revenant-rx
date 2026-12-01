/**
 * form.js — DOM ↔ StateObject mapping.
 * No knowledge of storage, encoding, or QR generation.
 */

/**
 * Read all current field values from the DOM into a StateObject.
 * @returns {object}
 */
export function readForm() {
  const get = (id) => {
    const el = document.getElementById(id);
    return el ? el.value.trim() : '';
  };

  const medicines = [];
  document.querySelectorAll('.med-row').forEach((row, i) => {
    medicines.push({
      name:     (row.querySelector('[data-field="name"]')?.value ?? '').trim(),
      strength: (row.querySelector('[data-field="strength"]')?.value ?? '').trim(),
      dose:     (row.querySelector('[data-field="dose"]')?.value ?? '').trim(),
      timing:   (row.querySelector('[data-field="timing"]')?.value ?? '').trim(),
    });
  });

  const allergies = [];
  document.querySelectorAll('.allergy-row').forEach((row) => {
    allergies.push({
      name:     (row.querySelector('[data-field="name"]')?.value ?? '').trim(),
      type:     (row.querySelector('[data-field="type"]')?.value ?? '').trim(),
      severity: (row.querySelector('[data-field="severity"]')?.value ?? '').trim(),
    });
  });

  return {
    name:      get('field-name'),
    birth:     get('field-birth'),
    blood:     get('field-blood'),
    allergies,
    medicines,
    condition: get('field-condition'),
    contact:   get('field-contact'),
    lang:      get('field-lang'),
    savedAt:   '', // set by storage.save
  };
}

/**
 * Write a StateObject back into the DOM fields.
 * @param {object} state
 */
export function writeForm(state) {
  const set = (id, value) => {
    const el = document.getElementById(id);
    if (el) el.value = value ?? '';
  };

  set('field-name',      state?.name ?? '');
  set('field-birth',     state?.birth ?? '');
  set('field-blood',     state?.blood ?? '');
  set('field-condition', state?.condition ?? '');
  set('field-contact',   state?.contact ?? '');
  set('field-lang',      state?.lang ?? 'ja');

  // Rebuild medicine rows
  const medContainer = document.getElementById('medicine-rows');
  if (medContainer) {
    medContainer.innerHTML = '';
    const medicines = state?.medicines ?? [];
    if (medicines.length === 0) {
      addMedicineRow();
    } else {
      medicines.forEach((med) => addMedicineRow(med));
    }
  }

  // Rebuild allergy rows
  const algContainer = document.getElementById('allergy-rows');
  if (algContainer) {
    algContainer.innerHTML = '';
    const allergies = state?.allergies ?? [];
    if (allergies.length === 0) {
      addAllergyRow();
    } else {
      allergies.forEach((alg) => addAllergyRow(alg));
    }
  }
}

let medicineRowCount = 0;

/**
 * Append a new medicine row to the repeating group, optionally pre-filled.
 * @param {{ name?: string, strength?: string, dose?: string, timing?: string }} [data]
 */
export function addMedicineRow(data = {}) {
  const container = document.getElementById('medicine-rows');
  if (!container) return;

  const id = medicineRowCount++;
  const row = document.createElement('div');
  row.className = 'med-row repeating-row';
  row.dataset.id = id;

  row.innerHTML = `
    <div class="row-fields">
      <label class="sr-only" for="med-name-${id}">薬の名前 / Medicine name</label>
      <input id="med-name-${id}" type="text" data-field="name" placeholder="薬の名前 / Medicine name" value="${escHtml(data.name ?? '')}">
      <label class="sr-only" for="med-strength-${id}">用量 / Strength</label>
      <input id="med-strength-${id}" type="text" data-field="strength" placeholder="用量 / Strength" value="${escHtml(data.strength ?? '')}">
      <label class="sr-only" for="med-dose-${id}">服用量 / Dose</label>
      <input id="med-dose-${id}" type="text" data-field="dose" placeholder="服用量 / Dose" value="${escHtml(data.dose ?? '')}">
      <label class="sr-only" for="med-timing-${id}">タイミング / Timing</label>
      <input id="med-timing-${id}" type="text" data-field="timing" placeholder="タイミング / Timing" value="${escHtml(data.timing ?? '')}">
    </div>
    <button type="button" class="btn-remove" aria-label="この薬を削除 / Remove medicine">✕</button>
  `;

  row.querySelector('.btn-remove').addEventListener('click', () => {
    row.remove();
  });

  container.appendChild(row);
}

let allergyRowCount = 0;

/**
 * Append a new allergy row to the repeating group, optionally pre-filled.
 * @param {{ name?: string, type?: string, severity?: string }} [data]
 */
export function addAllergyRow(data = {}) {
  const container = document.getElementById('allergy-rows');
  if (!container) return;

  const id = allergyRowCount++;
  const row = document.createElement('div');
  row.className = 'allergy-row repeating-row';
  row.dataset.id = id;

  row.innerHTML = `
    <div class="row-fields">
      <label class="sr-only" for="alg-name-${id}">アレルギー名 / Allergy name</label>
      <input id="alg-name-${id}" type="text" data-field="name" placeholder="アレルギー名 / Allergy" value="${escHtml(data.name ?? '')}">
      <label class="sr-only" for="alg-type-${id}">種類 / Type</label>
      <select id="alg-type-${id}" data-field="type" aria-label="種類 / Type">
        <option value="food" ${data.type === 'food' ? 'selected' : ''}>食品 / Food</option>
        <option value="drug" ${data.type === 'drug' ? 'selected' : ''}>薬 / Drug</option>
        <option value="other" ${(data.type !== 'food' && data.type !== 'drug') ? 'selected' : ''}>その他 / Other</option>
      </select>
      <label class="sr-only" for="alg-severity-${id}">重症度 / Severity</label>
      <select id="alg-severity-${id}" data-field="severity" aria-label="重症度 / Severity">
        <option value="mild" ${data.severity === 'mild' ? 'selected' : ''}>軽度 / Mild</option>
        <option value="moderate" ${data.severity === 'moderate' ? 'selected' : ''}>中等度 / Moderate</option>
        <option value="severe" ${data.severity === 'severe' ? 'selected' : ''}>重度 / Severe</option>
      </select>
    </div>
    <button type="button" class="btn-remove" aria-label="このアレルギーを削除 / Remove allergy">✕</button>
  `;

  row.querySelector('.btn-remove').addEventListener('click', () => {
    row.remove();
  });

  container.appendChild(row);
}

function escHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
