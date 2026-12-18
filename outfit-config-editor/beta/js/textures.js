/* ══════════════════════════════════════════════════════════════════════
   TEXTURE LIBRARY - image picker for the Particles / Subparticles texture fields
   ──────────────────────────────────────────────────────────────────────
   Reads textures/manifest.json, a hand-edited list of the images living in the
   textures/ folder. Each entry maps an image file to a friendly name:

     [
       { "file": "e80b271d-0a93-38eb-ad25-97eeb33e386a.png", "name": "Stars" }
     ]

   "name" is the exact name of that texture inside the Clicker (link 3), and
   picking an image writes it into the target field: the HUD looks textures up
   by that name. A UUID typed by hand still works; when it matches a library
   image, its name is shown as a small hint under the field.
   ══════════════════════════════════════════════════════════════════════ */

let TEXTURE_LIBRARY = [];
let _texturePickerTargetInput = null;

// "e80b271d-….png" → "e80b271d-…"  (drop the extension; the UUID is the value)
function textureUuidFromFile(file) {
  return String(file).replace(/\.[^.\/]+$/, '');
}

function loadTextureLibrary() {
  fetch('textures/manifest.json', { cache: 'no-store' })
    .then(r => r.ok ? r.json() : [])
    .then(list => {
      TEXTURE_LIBRARY = (Array.isArray(list) ? list : [])
        .filter(e => e && (e.file || e.uuid))
        .map(e => {
          const uuid = e.uuid || textureUuidFromFile(e.file);
          const file = e.file || (uuid + '.png'); // entries may give just a uuid → assume .png
          const name = e.name || uuid;
          return { file, uuid, name, value: cleanTextureValue(name) };
        });
      refreshTextureHints();
    })
    .catch(() => { TEXTURE_LIBRARY = []; });
}

// ";" and "|" separate the HUD's particle fields/layers and '"' closes the JSON
// string, so they can't be part of a texture value.
function cleanTextureValue(v) {
  return String(v || '').replace(/[;|"]/g, '').trim();
}

function findTexture(value) {
  const v = (value || '').trim();
  if (!v) return null;
  return TEXTURE_LIBRARY.find(e => e.value === v || e.uuid === v || e.file === v) || null;
}

function resolveTextureName(value) {
  const hit = findTexture(value);
  return hit ? hit.name : null;
}

// Show the friendly library name under a texture field when its value matches a
// known texture (and the value isn't already that same human text).
function updateTextureHint(input) {
  const field = input.closest('.texture-field');
  if (!field) return;
  const hint = field.querySelector('.texture-name-hint');
  if (!hint) return;
  const name = resolveTextureName(input.value);
  if (name && name !== input.value.trim()) {
    hint.innerHTML = `<i class="fa-solid fa-image"></i> ${esc(name)}`;
    hint.style.display = '';
  } else {
    hint.textContent = '';
    hint.style.display = 'none';
  }
}

function refreshTextureHints() {
  document.querySelectorAll('.texture-field input[type=text]').forEach(updateTextureHint);
}

function onTextureInput(input) {
  updateTextureHint(input);
}

/* ── PICKER MODAL ── */

function openTexturePicker(btn) {
  const field = btn.closest('.texture-field');
  _texturePickerTargetInput = field ? field.querySelector('input[type=text]') : null;
  const search = document.getElementById('texturePickerSearch');
  if (search) search.value = '';
  renderTexturePickerGrid('');
  openModal('texturePickerModal');
  setTimeout(() => { if (search) search.focus(); }, 80);
}

function onTexturePickerSearch(el) {
  renderTexturePickerGrid(el.value);
}

function renderTexturePickerGrid(query) {
  const grid = document.getElementById('texturePickerGrid');
  if (!grid) return;

  if (!TEXTURE_LIBRARY.length) {
    grid.innerHTML = `<div class="texture-picker-empty">${esc(t('texture_empty'))}</div>`;
    return;
  }

  const q = (query || '').toLowerCase().trim();
  const items = TEXTURE_LIBRARY.filter(e =>
    !q || e.name.toLowerCase().includes(q) || e.uuid.toLowerCase().includes(q));

  if (!items.length) {
    grid.innerHTML = `<div class="texture-picker-empty">${esc(t('texture_no_match'))}</div>`;
    return;
  }

  const cur = _texturePickerTargetInput ? _texturePickerTargetInput.value.trim() : '';
  const curHit = findTexture(cur);
  grid.innerHTML = items.map(e => `
    <button type="button" class="texture-card${e === curHit ? ' texture-card-active' : ''}" onclick="pickTexture(${TEXTURE_LIBRARY.indexOf(e)})" title="${esc(e.value)}">
      <span class="texture-thumb"><img src="textures/${esc(e.file)}" alt="" loading="lazy" onerror="this.closest('.texture-thumb').classList.add('texture-thumb-missing')"></span>
      <span class="texture-card-name">${esc(e.name)}</span>
    </button>`).join('');
}

function pickTexture(idx) {
  const e = TEXTURE_LIBRARY[idx];
  const input = _texturePickerTargetInput;
  if (e && input) {
    input.value = e.value;
    updateTextureHint(input);
    saveActiveEditor();
    saveToStorage();
  }
  closeModal('texturePickerModal');
  notify(t('texture_selected'));
}
