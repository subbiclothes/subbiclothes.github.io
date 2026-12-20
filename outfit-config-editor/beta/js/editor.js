// A "?" help icon for a section header. Because the header itself toggles the
// section on click, this stops the click from also collapsing/expanding it and
// shows the tooltip inline so touch/keyboard users get it too (mouse hover is
// wired globally in init.js, same as the body-part column help icons).
function sectionHelp(key) {
  return `<span class="help-icon" tabindex="0" data-tip="${esc(t(key))}" onclick="event.stopPropagation();showHelpTip(this)"><i class="fa-solid fa-circle-question"></i></span>`;
}

// `onPick`: optional extra JS run after a button is picked.
function tristateHTML(field, value, onPick) {
  const ya = value === true  ? 'ts-active' : '';
  const no = value === false ? 'ts-active' : '';
  const au = (value === null || value === undefined) ? 'ts-active' : '';
  const run = onPick ? ';' + onPick : '';
  return `<div class="tristate" data-field="${field}">
    <button class="ts-btn ${ya}" data-val="true"  onclick="setTristate(this)${run}">${t('ts_yes')}</button>
    <button class="ts-btn ${no}" data-val="false" onclick="setTristate(this)${run}">${t('ts_no')}</button>
    <button class="ts-btn ${au}" data-val="auto"  onclick="setTristate(this)${run}">${t('ts_auto')}</button>
  </div>`;
}

function colorFieldHTML(cls, value, hintKey, excludePresets, enableRgbSpeed) {
  excludePresets = excludePresets || [];
  const presets = COLOR_PRESETS.filter(p => !excludePresets.includes(p.value));
  const hex = slVecToHex(value) || '#ffffff';
  const specialValues = ['Rainbow', 'Random', 'RGB'];

  const rgbMatch = enableRgbSpeed ? /^RGB(?::(\d+))?$/i.exec(value) : null;
  const preset = rgbMatch ? presets.find(p => p.value === 'RGB') : presets.find(p => p.value === value);
  const rgbN = rgbMatch ? (rgbMatch[1] ? parseInt(rgbMatch[1]) : 10) : null;
  const rawRgbValue = rgbMatch ? `RGB:${rgbN}` : null;

  // Split the pinned "mode" swatches (Rainbow/Random/RGB) from the sortable colour
  // grid; the grid defaults to colour (hue) order and is searchable/re-sortable.
  const colorPresets   = presets.filter(p => !specialValues.includes(p.value));
  const specialPresets = presets.filter(p =>  specialValues.includes(p.value));
  colorPresets.sort((a, b) => presetSortKey(a.value) - presetSortKey(b.value));

  const itemHTML = p => {
    const active = (p.value === value || (rgbMatch && p.value === 'RGB')) ? ' preset-item-active' : '';
    return `<div class="preset-item${active}" data-value="${esc(p.value)}" data-label="${esc(p.label)}" data-name="${esc(p.label.toLowerCase())}" data-key="${presetSortKey(p.value).toFixed(2)}" draggable="true" ondragstart="onPresetDragStart(event,this)" onclick="pickPreset(this)">
      <span class="preset-item-dot" style="background:${presetSwatchBg(p.value)}"></span>
      <span class="preset-item-name">${esc(p.label)}</span>
    </div>`;
  };
  const specialsHTML = specialPresets.map(itemHTML).join('');
  const colorsHTML   = colorPresets.map(itemHTML).join('');

  // The "special colour modes" explainer lives right next to the Rainbow/Random/RGB
  // swatches, and only where those modes actually apply (the Title colour, which is
  // the field that enables the RGB speed control). Not shown on particle colours.
  const specialNote = enableRgbSpeed ? `<details class="preset-special-note">
        <summary><i class="fa-solid fa-circle-info"></i> ${t('title_special_intro')}</summary>
        <ul><li>${t('title_tip_rgb')}</li><li>${t('title_tip_rainbow')}</li><li>${t('title_tip_random')}</li></ul>
      </details>` : '';

  const displayValue = preset ? preset.label : value;
  const rawAttr       = preset ? ` data-raw-value="${esc(rawRgbValue || preset.value)}"` : '';
  const readonlyAttr  = preset ? ' readonly' : '';
  const manualActive  = preset ? '' : ' active';
  const presetActive  = preset ? ' active' : '';
  const speedRowAttr  = enableRgbSpeed ? ` data-speed-row-id="rgbSpeedRow_${esc(cls)}"` : '';

  return `<div class="color-field"${speedRowAttr}>
    <div class="color-tabs">
      <button class="ctab${manualActive}" data-mode="manual" onclick="switchColorTab(this,'manual')">${t('color_manual')}</button>
      <button class="ctab${presetActive}" data-mode="preset" onclick="switchColorTab(this,'preset')">${t('color_preset')}</button>
    </div>
    <div class="color-manual-row">
      <input type="color" class="color-swatch" value="${hex}" oninput="syncTextFromSwatch(this)" style="display:${preset ? 'none' : ''}"/>
      <span class="color-swatch-lock" style="display:${preset ? '' : 'none'};background:${preset ? presetSwatchBg(preset.value) : ''}"></span>
      <input type="text" class="${cls}" value="${esc(displayValue)}"${rawAttr}${readonlyAttr} placeholder="&lt;1.0, 1.0, 1.0&gt;" oninput="syncSwatchFromText(this)" onclick="onColorFieldClick(this)"/>
    </div>
    <div class="color-preset-list" data-sort="color" style="display:none">
      <div class="preset-head">
        <div class="preset-toolbar">
          <div class="preset-search-wrap">
            <i class="fa-solid fa-magnifying-glass"></i>
            <input type="text" class="preset-search" placeholder="${esc(t('color_search'))}" oninput="filterPresetList(this)"/>
          </div>
          <button type="button" class="preset-tool-btn" onclick="togglePresetSort(this)" title="${esc(t('color_sort'))}"><i class="fa-solid fa-palette"></i></button>
          <button type="button" class="preset-tool-btn active" onclick="togglePresetCols(this)" title="${esc(t('color_cols'))}"><i class="fa-solid fa-table-cells-large"></i></button>
        </div>
        <div class="preset-favbar" data-fav-strip ondragover="onFavDragOver(event)" ondragleave="onFavDragLeave(event)" ondrop="onFavDrop(event)">${favBarInner()}</div>
      </div>
      ${specialsHTML ? `<div class="preset-specials">${specialsHTML}</div>` : ''}
      ${specialNote}
      <div class="preset-items preset-cols-multi">${colorsHTML}</div>
    </div>
    <div class="color-hint">${t(hintKey)}</div>
  </div>`;
}

// Sort key for a preset colour: chromatic colours by hue (0–360, red→magenta),
// near-grey colours after the spectrum ordered dark→light. Non-vector "mode"
// swatches fall to the end (they're pinned, never sorted).
function presetSortKey(value) {
  const m = String(value).match(/<\s*([\d.]+),\s*([\d.]+),\s*([\d.]+)\s*>/);
  if (!m) return 2000;
  const r = +m[1], g = +m[2], b = +m[3];
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  const l = (max + min) / 2;
  if (d < 0.08) return 1000 + l;        // greyscale → after all hues
  let h;
  if (max === r)      h = ((g - b) / d) % 6;
  else if (max === g) h = (b - r) / d + 2;
  else                h = (r - g) / d + 4;
  h *= 60; if (h < 0) h += 360;
  return h;
}

function filterPresetList(input) {
  const list = input.closest('.color-preset-list');
  if (!list) return;
  const q = input.value.toLowerCase().trim();
  list.querySelectorAll('.preset-item').forEach(el => {
    el.style.display = (!q || (el.dataset.name || '').includes(q)) ? '' : 'none';
  });
}

function togglePresetSort(btn) {
  const list  = btn.closest('.color-preset-list');
  const items = list.querySelector('.preset-items');
  const mode  = list.dataset.sort === 'name' ? 'color' : 'name';
  list.dataset.sort = mode;
  [...items.querySelectorAll('.preset-item')]
    .sort(mode === 'name'
      ? (a, b) => (a.dataset.name).localeCompare(b.dataset.name)
      : (a, b) => parseFloat(a.dataset.key) - parseFloat(b.dataset.key))
    .forEach(n => items.appendChild(n));
  btn.classList.toggle('active', mode === 'name');
  const i = btn.querySelector('i');
  if (i) i.className = mode === 'name' ? 'fa-solid fa-arrow-down-a-z' : 'fa-solid fa-palette';
}

function togglePresetCols(btn) {
  const items = btn.closest('.color-preset-list').querySelector('.preset-items');
  btn.classList.toggle('active', items.classList.toggle('preset-cols-multi'));
}

/* ── FAVOURITE COLOURS ──
   A global quick palette (max 10) shown as dots in the preset dropdown's top bar.
   Drag a preset swatch onto the bar to save it; click a dot to apply it to the
   current field; the × removes it. Stored in localStorage (see storage.js). */
function labelForValue(v) {
  if (/^RGB(?::\d+)?$/i.test(v)) return 'RGB';
  const p = COLOR_PRESETS.find(x => x.value === v);
  return p ? p.label : v;
}
function favBarInner() {
  const list = Array.isArray(favColors) ? favColors : [];
  const dots = list.map(v =>
    `<span class="preset-fav" data-value="${esc(v)}" style="background:${presetSwatchBg(v)}" title="${esc(labelForValue(v))}" onclick="pickFavColor(this)"><button type="button" class="preset-fav-x" onclick="removeFavColor(event,this)" title="${esc(t('fav_remove'))}">&times;</button></span>`
  ).join('');
  return `<i class="fa-solid fa-star preset-fav-icon" title="${esc(t('fav_title'))}"></i>${dots}${list.length ? '' : `<span class="preset-fav-hint">${t('fav_hint')}</span>`}`;
}
function refreshFavBars() {
  document.querySelectorAll('.preset-favbar').forEach(bar => { bar.innerHTML = favBarInner(); });
}
function onPresetDragStart(e, el) {
  e.dataTransfer.setData('text/plain', el.dataset.value || '');
  e.dataTransfer.effectAllowed = 'copy';
}
function onFavDragOver(e) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; e.currentTarget.classList.add('drag-over'); }
function onFavDragLeave(e) { e.currentTarget.classList.remove('drag-over'); }
function onFavDrop(e) {
  e.preventDefault();
  e.currentTarget.classList.remove('drag-over');
  addFavColor(e.dataTransfer.getData('text/plain'));
}
function addFavColor(v) {
  if (!v) return;
  if (favColors.includes(v)) { notify(t('fav_dup')); return; }
  if (favColors.length >= 10) { notify(t('fav_full'), 'warning'); return; }
  favColors.push(v);
  saveFavColors();
  refreshFavBars();
}
function removeFavColor(e, btn) {
  e.stopPropagation();
  const v = btn.parentElement.dataset.value;
  favColors = favColors.filter(x => x !== v);
  saveFavColors();
  refreshFavBars();
}
function pickFavColor(el) {
  const field = el.closest('.color-field');
  if (field) applyColorToField(field, el.dataset.value);
}
// Apply a colour value to a field the same way pickPreset does, but from a raw value.
function applyColorToField(field, rawValue) {
  const inp = field.querySelector('input[type=text]');
  if (!inp) return;
  const isRgb = /^RGB(?::\d+)?$/i.test(rawValue);
  const base  = isRgb ? 'RGB' : rawValue;
  const rawOut = isRgb ? (/^RGB:\d+$/.test(rawValue) ? rawValue : (/^RGB:\d+$/.test(inp.dataset.rawValue || '') ? inp.dataset.rawValue : 'RGB:10')) : rawValue;
  inp.value = labelForValue(base);
  inp.dataset.rawValue = rawOut;
  inp.readOnly = true;
  field.querySelectorAll('.preset-item').forEach(d => d.classList.toggle('preset-item-active', d.dataset.value === base));
  setSwatchLocked(field, base);
  updateRgbSpeedUI(field, isRgb, isRgb ? rawOut : null);
  closeColorPresetMenu(field);
  if (typeof saveActiveEditor === 'function') saveActiveEditor();
  if (typeof saveToStorage === 'function') saveToStorage();
}

// A texture input paired with a "browse" button that opens the image picker
// (see textures.js). Used by both the Particles and Subparticles texture fields.
// The field stores the raw name/UUID the HUD expects; the browse button writes
// the chosen image's Clicker texture name into it. The hint under it shows the
// library name when the value is a UUID of a known texture.
function textureFieldHTML(cls, value, placeholder) {
  return `<div class="texture-field">
    <div class="texture-input-row">
      <input type="text" class="${cls}" value="${esc(value||'')}" placeholder="${esc(placeholder||'')}" oninput="onTextureInput(this)"/>
      ${featureOn('texturePicker') ? `<button type="button" class="texture-browse-btn" onclick="openTexturePicker(this)" title="${esc(t('texture_browse'))}"><i class="fa-solid fa-images"></i></button>` : ''}
    </div>
    <div class="texture-name-hint" style="display:none;"></div>
  </div>`;
}

function rgbSpeedSliderHTML(cls, value) {
  const m = /^RGB(?::(\d+))?$/i.exec(value);
  const show = !!m;
  const n = m ? (m[1] ? parseInt(m[1]) : 10) : 10;
  const defaultIdx = RGB_SPEEDS.findIndex(s => s.n === 10);
  const found = RGB_SPEEDS.findIndex(s => s.n === n);
  const idx = found >= 0 ? found : defaultIdx;
  const ticksId = `rgbSpeedTicks_${esc(cls)}`;
  const datalistOpts = RGB_SPEEDS.map((s, i) => `<option value="${i}" label="${esc(s.label)}"></option>`).join('');
  const lastIdx = RGB_SPEEDS.length - 1;
  const tickNum = s => s.label.replace(/^x0\./, '.').replace(/^x/, '');
  const tickMarks = RGB_SPEEDS.map((s, i) => `<div class="rgb-speed-tick" style="left:${(i / lastIdx * 100).toFixed(3)}%">
      <span class="tick-line"></span>
      ${i % 2 === 0 ? `<span class="tick-num">${esc(tickNum(s))}</span>` : ''}
    </div>`).join('');
  return `<div class="rgb-speed-row" id="rgbSpeedRow_${esc(cls)}" style="display:${show ? '' : 'none'}">
    <div class="rgb-speed-title">${t('rgb_speed_label')}</div>
    <div class="rgb-speed-controls">
      <div class="rgb-speed-track-wrap">
        <input type="range" class="rgb-speed-slider" min="0" max="${lastIdx}" step="1" value="${idx}" list="${ticksId}" oninput="onRgbSpeedChange(this)"/>
        <datalist id="${ticksId}">${datalistOpts}</datalist>
        <div class="rgb-speed-ticks">${tickMarks}</div>
      </div>
      <span class="rgb-speed-label">${esc(RGB_SPEEDS[idx].label)}</span>
    </div>
    <details class="tip-box">
      <summary><i class="fa-solid fa-circle-info tip-icon"></i>${t('rgb_info_summary')}</summary>
      <div class="tip-content">${t('rgb_info_intro')}</div>
      <ul>
        <li><b>x1</b> - ${t('rgb_info_x1')}</li>
        <li><b>x2</b> - ${t('rgb_info_fast')}</li>
        <li><b>x0.5</b> - ${t('rgb_info_slow')}</li>
      </ul>
      <div class="tip-content">${t('rgb_info_smooth')} ${t('rgb_info_egg')} (<i class="fa-solid fa-egg" style="font-size:10px;opacity:0.7;"></i>)</div>
    </details>
  </div>`;
}

/* ══════════════════════════════════════════════════════════════════════
   SHARED SECTION BUILDERS
   These take only a settings object `d` (same shape for an outfit's
   .data or a group's .data) and are reused, unmodified, by both the
   outfit editor (renderEditor) and the group editor (renderGroupEditor).
   Adding a field here (e.g. a new bodypart) automatically appears in both.
   ══════════════════════════════════════════════════════════════════════ */

// The outfit/group's general info: Gender and Tags,
// all in one box - this is the top of the "Outfit" tab (see mainTabsHTML).
// `kind` is 'outfit' or 'group' since tags live in a different field/class for
// each (d.tags/.f-tags vs g.groupTags/.f-group-tags).
function renderOutfitGeneralSectionHTML(d, id, kind, tagsValue) {
  const tagsClass   = kind === 'group' ? 'f-group-tags' : 'f-tags';
  const tagsLabel   = kind === 'group' ? 'sec_group_tags' : 'sec_tags';
  const tagsHelp    = kind === 'group' ? 'sec_group_tags_help' : 'sec_tags_help';
  const tagsDesc    = kind === 'group' ? 'group_tags_desc' : 'tags_desc';
  return `
    <div class="section" id="sec_outfit_general" data-tab="outfit">
      <div class="section-header" onclick="toggleSection('sec_outfit_general')">
        <i class="fa-solid fa-sliders section-icon"></i>
        <span class="section-label">${t('sec_outfit_general')}${sectionHelp('sec_outfit_general_help')}</span>
        <i class="fa-solid fa-chevron-down section-chevron"></i>
      </div>
      <div class="section-body">
        <div class="toggle-row">
          <div><div class="toggle-label">${t('gender')}</div><div class="toggle-desc">${t('gender_desc')}</div></div>
          <select class="f-gender ctl-fixed">
            <option value="Auto"    ${d.gender==='Auto'||!d.gender?'selected':''}>${t('gender_auto')}</option>
            <option value="Neutral" ${d.gender==='Neutral'?'selected':''}>${t('gender_neutral')}</option>
            <option value="Female"  ${d.gender==='Female'?'selected':''}>${t('gender_female')}</option>
            <option value="Male"    ${d.gender==='Male'?'selected':''}>${t('gender_male')}</option>
          </select>
        </div>
        <div class="form-group" style="margin-top:14px;">
          <label>${t(tagsLabel)}${sectionHelp(tagsHelp)}</label>
          <div style="display:flex;gap:6px;align-items:center;">
            <div style="flex:1;position:relative;">
              <div class="tag-input-wrap" id="tagWrap_${id}">
                <input type="text" class="tag-text-input" id="tagInput_${id}" autocomplete="off" spellcheck="false"/>
              </div>
              <input type="hidden" class="${tagsClass}" id="tagHidden_${id}" value="${esc(tagsValue||'')}"/>
              <div class="tag-ac-dropdown" id="tagAc_${id}" style="display:none;"></div>
            </div>
            <button class="btn btn-ghost btn-sm tag-add-btn" id="tagAddBtn_${id}" type="button" title="${esc(t('add_existing_tag'))}"><i class="fa-solid fa-plus"></i></button>
          </div>
          <div class="toggle-desc" style="margin-top:6px;">${t(tagsDesc)}</div>
        </div>
      </div>
    </div>`;
}

// Hover + the behavior/permission toggles (minus animations_enabled, which lives in
// the Animations section - see renderAnimationsSectionHTML). This is
// the content of the "Settings" tab, besides Commands.
function renderSettingsTogglesSectionHTML(d) {
  return `
    <div class="section" id="sec_toggles" data-tab="settings">
      <div class="section-header" onclick="toggleSection('sec_toggles')">
        <i class="fa-solid fa-toggle-on section-icon"></i>
        <span class="section-label">${t('sec_toggles')}${sectionHelp('sec_toggles_help')}</span>
        <i class="fa-solid fa-chevron-down section-chevron"></i>
      </div>
      <div class="section-body">
        ${featureOn('hover') ? hoverFieldHTML(d) : ''}
        <div class="toggle-row">
          <div><div class="toggle-label">${t('skelfix_change')}</div><div class="toggle-desc">${t('skelfix_change_desc')}</div></div>
          ${tristateHTML('f-skelfix-change', d.skelfix_change)}
        </div>
        <div class="toggle-row">
          <div><div class="toggle-label">${t('skelfix_reload')}</div><div class="toggle-desc">${t('skelfix_reload_desc')}</div></div>
          ${tristateHTML('f-skelfix-reload', d.skelfix_reload)}
        </div>
        <div class="toggle-row">
          <div><div class="toggle-label">${t('nudity')}</div><div class="toggle-desc">${t('nudity_desc')}</div></div>
          ${tristateHTML('f-nudity', d.nudity_permission)}
        </div>
        <div class="toggle-row">
          <div><div class="toggle-label">${t('clothes_perm')}</div><div class="toggle-desc">${t('clothes_perm_desc')}</div></div>
          ${tristateHTML('f-clothes', d.clothes_permission)}
        </div>
        <div class="toggle-row">
          <div><div class="toggle-label">${t('accessories_perm')}</div><div class="toggle-desc">${t('accessories_perm_desc')}</div></div>
          ${tristateHTML('f-accessories', d.accessories_permission)}
        </div>
        <div class="toggle-row">
          <div><div class="toggle-label">${t('hairstyle_perm')}</div><div class="toggle-desc">${t('hairstyle_perm_desc')}</div></div>
          ${tristateHTML('f-hairstyle', d.hairstyle_permission)}
        </div>
        <div class="toggle-row">
          <div><div class="toggle-label">${t('lock_ankles')}</div><div class="toggle-desc">${t('lock_ankles_desc')}</div></div>
          ${tristateHTML('f-lock-ankles', d.lock_ankles)}
        </div>
        <div class="toggle-row">
          <div><div class="toggle-label">${t('pg_safe_mode')}</div><div class="toggle-desc">${t('pg_safe_mode_desc')}</div>
            <div class="field-warning" id="pgReplaceWarn" style="display:${d.pg_safe_mode==='Replace Avatar'?'':'none'}"><i class="fa-solid fa-triangle-exclamation"></i> ${t('pg_replace_warn')}</div>
          </div>
          <select class="f-pg-safe ctl-fixed" onchange="document.getElementById('pgReplaceWarn').style.display = this.value === 'Replace Avatar' ? '' : 'none'">
            <option value="" ${!d.pg_safe_mode?'selected':''}>${t('pg_none')}</option>
            <option value="Dress me"       ${d.pg_safe_mode==='Dress me'?'selected':''}>${t('pg_opt_dress')}</option>
            <option value="Replace Avatar" ${d.pg_safe_mode==='Replace Avatar'?'selected':''}>${t('pg_opt_replace')}</option>
            <option value="Block Nudity"   ${d.pg_safe_mode==='Block Nudity'?'selected':''}>${t('pg_opt_block')}</option>
          </select>
        </div>
        <p class="editor-hint editor-hint-bare" style="margin-top:14px;">
          <i class="fa-solid fa-circle-info"></i>&nbsp;${t('auto_hint')}
        </p>
      </div>
    </div>`;
}

// Browser-only "memory" for clothing layer names, kept per body part: for each
// part, the distinct Dressed / Underwear names already typed into that same part
// across all outfits and groups, so a field only suggests names that belong to
// its own slot. Purely a UI convenience - it doesn't touch the exported config.
function collectLayerNames() {
  const map = {};
  BODY_PARTS.forEach(p => { map[p] = { normal: new Set(), underwear: new Set() }; });
  const scan = data => {
    if (!data || !data.bodyparts) return;
    BODY_PARTS.forEach(p => {
      const bp = data.bodyparts[p];
      if (!bp) return;
      if (bp.normal    && bp.normal.trim())    map[p].normal.add(bp.normal.trim());
      if (bp.underwear && bp.underwear.trim()) map[p].underwear.add(bp.underwear.trim());
    });
  };
  outfits.forEach(o => scan(o.data));
  groups.forEach(g => scan(g.data));
  return map;
}

/* ── BODY PARTS ──
   Two sections share d.bodyparts: clothes names (Outfit tab) and wear/remove
   animations (Animations tab). Each has its own status dots, which only look at
   that section's fields. Both halves still export as a single line per part. */
function bpHasTime(v) { return v !== '' && v !== null && v !== undefined && !isNaN(v); }
function bpNamesOn(bp) { return !!(bp.normal || bp.underwear); }
function bpAnimsOn(bp) { return !!(bp.wear_anim || bp.remove_anim || bpHasTime(bp.wear_time) || bpHasTime(bp.remove_time)); }

function bpHeadCellHTML(p, scope, on, extra) {
  return `<td class="bp-col-head" onclick="toggleBpRow(this)"><div class="bodypart-row-toggle">
        <span class="bp-status-dot${on ? ' on' : ''}" data-part="${p}" data-scope="${scope}" aria-hidden="true"></span>
        <span class="part-label">${p}</span>${extra || ''}
        <i class="fa-solid fa-chevron-down bp-row-chevron" aria-hidden="true"></i>
      </div></td>`;
}

// `toolbar`: optional controls that belong to the table (Animations: priority,
// auto-pair, show times), in a strip right above its header, inside its frame.
function bpTableHTML(partsHelpKey, cols, rows, toolbar) {
  const helpIcon = key => `<span class="help-icon" tabindex="0" data-tip="${esc(t(key))}"><i class="fa-solid fa-circle-question"></i></span>`;
  return `
        <div class="bp-frame">${toolbar ? `<div class="bp-toolbar">${toolbar}</div>` : ''}
        <div class="bp-table-wrap">
          <table class="bodypart-table">
            <thead><tr>
              <th class="bp-col-part">${t('enabled_parts')}${helpIcon(partsHelpKey)}</th>
              ${cols.map(([key, cls]) => `<th class="${cls || ''}">${t(key)}${helpIcon(key + '_help')}</th>`).join('')}
            </tr></thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
        </div>`;
}

function renderBodypartNamesSectionHTML(d) {
  const rows = BODY_PARTS.map(p => {
    const bp = d.bodyparts[p] || {};
    const def = BP_DEFAULTS[p] || {};
    const nameCell = (slot, labelKey) => `<td data-label="${esc(t(labelKey))}"><div class="bp-combo">
        <input type="text" class="bp-${slot}" data-part="${p}" data-slot="${slot}" value="${esc(bp[slot]||'')}" placeholder="${esc(def[slot]||'')}" autocomplete="off" oninput="updatePartEnabled('${p}')" onkeydown="if(event.key==='ArrowDown'){event.preventDefault();openBpCombo(this,'${p}','${slot}')}"/>
        <button type="button" class="bp-combo-arrow" tabindex="-1" title="${esc(t('bp_combo_show'))}" onclick="openBpCombo(this,'${p}','${slot}')"><i class="fa-solid fa-chevron-down"></i></button>
      </div></td>`;
    return `<tr class="bp-row" data-part="${p}">
      ${bpHeadCellHTML(p, 'names', bpNamesOn(bp))}
      ${nameCell('normal', 'col_normal')}
      ${nameCell('underwear', 'col_underwear')}
    </tr>`;
  }).join('');

  return `
    <div class="section section-wide" id="sec_bodyparts" data-tab="outfit">
      <div class="section-header" onclick="toggleSection('sec_bodyparts')">
        <i class="fa-solid fa-person section-icon"></i>
        <span class="section-label">${t('sec_bodyparts_names')}${sectionHelp('sec_bodyparts_names_help')}</span>
        <i class="fa-solid fa-chevron-down section-chevron"></i>
      </div>
      <div class="section-body">${bpTableHTML('enabled_parts_names_help', [['col_normal'], ['col_underwear']], rows)}
      </div>
    </div>`;
}

// The animations_enabled toggle, the priority + auto-pair options, and the per-part
// wear/remove animations and times. Each animation field is free text with an arrow
// that lists the HUD's preset animations (ANIM_PRESETS) and, for garments that come
// in _left/_right/_both, a small side selector next to it.
function animFieldHTML(p, kind, value, placeholder) {
  const cls = kind === 'wear' ? 'bp-wear-anim' : 'bp-rem-anim';
  const none = value === ANIM_NONE;
  return `<div class="bp-combo anim-combo${none ? ' anim-none' : ''}">
        <input type="text" class="${cls}" data-part="${p}" data-kind="${kind}" data-ph="${esc(placeholder || '')}"${none ? ' data-none="1" disabled' : ''} value="${none ? '' : esc(value)}" placeholder="${esc(none ? t('anim_none_ph') : (placeholder || ''))}" autocomplete="off" oninput="updatePartEnabled('${p}');refreshAnimSide('${p}')" onkeydown="if(event.key==='ArrowDown'){event.preventDefault();openAnimCombo(this,'${p}','${kind}')}"/>
        <button type="button" class="bp-combo-arrow" tabindex="-1" title="${esc(t('anim_combo_show'))}" onclick="openAnimCombo(this,'${p}','${kind}')"><i class="fa-solid fa-chevron-down"></i></button>
      </div>`;
}
// One L / R / Both selector per row, in the body-part cell. It shows when the
// wear or remove field holds a garment with sides, and switches both of them.
function animRowSideState(wear, remove) {
  const a = [wear, remove].map(animParse).find(x => x && x.preset.sides);
  return a ? a.side : '';
}
function animSideHTML(p, bp) {
  const cur = animRowSideState(bp.wear_anim, bp.remove_anim);
  return `<div class="anim-side" data-part="${p}"${cur ? '' : ' hidden'}>${ANIM_SIDES.map(side =>
    `<button type="button" class="anim-side-btn${cur === side ? ' active' : ''}" data-side="${side}" title="${esc(t('anim_side_' + side + '_tip'))}" onclick="event.stopPropagation();setAnimSide('${p}','${side}')">${t('anim_side_' + side)}</button>`
  ).join('')}</div>`;
}

// Cover animations: a Top and a Bottom check button, each with its own row of
// round size buttons. One grid, so Bottom's S / M / L sit right under Top's.
// Sizes stay pickable while their side is off, they only look dimmed.
function coverAnimHTML(d) {
  const group = side => {
    const on = !!d['cover_' + side];
    const cur = COVER_SIZES[side].includes(d['cover_' + side + '_size']) ? d['cover_' + side + '_size'] : COVER_SIZE_DEFAULT;
    return `<div class="cover-group">
      <button type="button" class="cover-chk${on ? ' active' : ''}" data-cover="${side}" aria-pressed="${on}" onclick="toggleCover(this)"><i class="fa-solid fa-check"></i>${t('cover_' + side)}</button>
      <div class="cover-sizes">${COVER_SIZES[side].map(sz =>
        `<button type="button" class="cover-size${sz === cur ? ' active' : ''}${on ? '' : ' off'}" data-cover="${side}" data-size="${sz}" onclick="setCoverSize(this)">${sz.toUpperCase()}</button>`
      ).join('')}</div>
    </div>`;
  };
  return `<div class="cover-anim">${group('top')}${group('bottom')}</div>`;
}
// Replace / Cover: an option row (name + description | Yes / No / Auto) with
// its options under it, aligned left like any other field. The options are
// locked (greyed out) only while the switch is on No: Yes and Auto both leave
// them usable.
function optBlockHTML(labelKey, descKey, field, value, optionsHTML) {
  const locked = value === false;
  return `<div class="opt-block">
          <div class="toggle-row">
            <div><div class="toggle-label">${t(labelKey)}</div><div class="toggle-desc">${t(descKey)}</div></div>
            ${tristateHTML(field, value, `onAnimSubSwitch('${field}')`)}
          </div>
          <div class="opt-sub anim-sub${locked ? ' anim-sub-locked' : ''}" data-sub-of="${field}"${locked ? ' inert' : ''}>${optionsHTML}</div>
        </div>`;
}
function onAnimSubSwitch(field) {
  const locked = document.querySelector(`.tristate[data-field="${field}"] .ts-active`)?.dataset.val === 'false';
  document.querySelectorAll(`.anim-sub[data-sub-of="${field}"]`).forEach(el => { el.classList.toggle('anim-sub-locked', locked); el.inert = locked; });
  saveActiveEditor(); saveToStorage();
}
function toggleCover(btn) {
  const on = !btn.classList.contains('active');
  btn.classList.toggle('active', on);
  btn.setAttribute('aria-pressed', on);
  btn.closest('.cover-group').querySelectorAll('.cover-size').forEach(b => b.classList.toggle('off', !on));
  saveActiveEditor(); saveToStorage();
}
function setCoverSize(btn) {
  btn.closest('.cover-group').querySelectorAll('.cover-size').forEach(b => b.classList.toggle('active', b === btn));
  saveActiveEditor(); saveToStorage();
}

// Priority, auto-pair and show times act on the table, so they sit in its
// toolbar (short label, the long explanation in the ? tooltip).
function animTableToolbarHTML(prio) {
  const help = key => `<span class="help-icon" tabindex="0" data-tip="${esc(t(key))}"><i class="fa-solid fa-circle-question"></i></span>`;
  const sw = (cls, on, fn, labelKey, helpKey) => `<div class="bp-tool">
      <span class="bp-tool-label">${t(labelKey)}${help(helpKey)}</span>
      <label class="toggle"><input type="checkbox" class="${cls}" ${on ? 'checked' : ''} onchange="${fn}(this.checked)"><span class="toggle-track"></span></label>
    </div>`;
  return `<div class="bp-tool">
      <span class="bp-tool-label">${t('tb_prio')}${help('anim_prio_desc')}</span>
      <div class="tristate ts-prio" data-field="f-anim-prio">${ANIM_PRIORITIES.map(v =>
        `<button class="ts-btn${v === prio ? ' ts-active' : ''}" data-val="${v}" onclick="setTristate(this);saveActiveEditor();saveToStorage()">${t('anim_prio_' + v)}</button>`
      ).join('')}</div>
    </div>
    ${sw('f-anim-autopair', animAutoPair(), 'setAnimAutoPair', 'tb_autopair', 'anim_auto_pair_desc')}
    ${sw('f-anim-showtimes', animShowTimes(), 'setAnimShowTimes', 'tb_times', 'anim_show_times_desc')}`;
}

function renderAnimationsSectionHTML(d) {
  const rows = BODY_PARTS.map(p => {
    const bp = d.bodyparts[p] || {};
    const def = BP_DEFAULTS[p] || {};
    return `<tr class="bp-row" data-part="${p}">
      ${bpHeadCellHTML(p, 'anims', bpAnimsOn(bp), animSideHTML(p, bp))}
      <td class="bp-col-side" data-label="${esc(t('anim_side_label'))}"></td>
      <td class="bp-col-anim" data-label="${esc(t('col_wear_anim'))}">${animFieldHTML(p, 'wear', bp.wear_anim || '', def.wear_anim)}</td>
      <td class="bp-col-time" data-label="${esc(t('col_wear_time'))}"><input type="number" class="bp-wear-time" data-part="${p}" value="${bp.wear_time??''}" placeholder="${Number(def.wear_time ?? 1).toFixed(1)}" step="0.1" min="0" oninput="updatePartEnabled('${p}')"/></td>
      <td class="bp-col-anim" data-label="${esc(t('col_rem_anim'))}">${animFieldHTML(p, 'remove', bp.remove_anim || '', def.remove_anim)}</td>
      <td class="bp-col-time" data-label="${esc(t('col_rem_time'))}"><input type="number" class="bp-rem-time" data-part="${p}" value="${bp.remove_time??''}" placeholder="${Number(def.remove_time ?? 1).toFixed(1)}" step="0.1" min="0" oninput="updatePartEnabled('${p}')"/></td>
    </tr>`;
  }).join('');
  const prio = ANIM_PRIORITIES.includes(d.anim_priority) ? d.anim_priority : ANIM_PRIORITY_DEFAULT;
  const replaceAnim = REPLACE_ANIMS.includes(d.replace_anim) ? d.replace_anim : REPLACE_ANIM_DEFAULT;

  return `
    <div class="section section-wide anim-section${animShowTimes() ? '' : ' anim-hide-times'}" id="sec_animations" data-tab="animations">
      <div class="section-header" onclick="toggleSection('sec_animations')">
        <i class="fa-solid fa-film section-icon"></i>
        <span class="section-label">${t('sec_bodyparts_animations')}${sectionHelp('sec_bodyparts_animations_help')}</span>
        <i class="fa-solid fa-chevron-down section-chevron"></i>
      </div>
      <div class="section-body">
        ${optBlockHTML('replace_anim', 'replace_anim_desc', 'f-replace-en', d.replace_anim_enabled,
          `<div class="opt-fields">
            <div class="form-group"><label>${t('replace_anim_pick')}</label>
              <select class="f-replace-anim ctl-fixed">${['', ...REPLACE_ANIMS].map(v =>
                `<option value="${v}"${v === replaceAnim ? ' selected' : ''}>${v || t('ts_auto')}</option>`
              ).join('')}</select></div>
            <div class="form-group"><label>${t('replace_anim_dur')}<span class="help-icon" tabindex="0" data-tip="${esc(t('replace_anim_dur_help'))}"><i class="fa-solid fa-circle-question"></i></span></label>
              <input type="number" class="f-replace-dur ctl-fixed" value="${d.replace_anim_duration ?? ''}" placeholder="${REPLACE_DURATION_DEFAULT}" step="0.5" min="0"/></div>
          </div>`)}
        ${optBlockHTML('cover_anim', 'cover_anim_desc', 'f-cover-en', d.cover_enabled, coverAnimHTML(d))}
        <div class="toggle-row">
          <div><div class="toggle-label">${t('anim_enabled')}</div><div class="toggle-desc">${t('anim_enabled_desc')}</div></div>
          ${tristateHTML('f-anim', d.animations_enabled)}
        </div>
        ${bpTableHTML('enabled_parts_anims_help', [['col_wear_anim'], ['col_wear_time', 'bp-col-time'], ['col_rem_anim'], ['col_rem_time', 'bp-col-time']], rows, animTableToolbarHTML(prio))}
        <details class="tip-box" style="margin-top:12px;">
          <summary><i class="fa-solid fa-circle-info tip-icon"></i>${t('footer_hint_summary')}</summary>
          <div class="tip-content">${t('footer_hint')}</div>
        </details>
      </div>
    </div>`;
}

/* ── ADVANCED PARTICLE CONTROLS ──
   Each property (size/opacity/glow over the particle's life, + burst radius) is a
   card with: a looping preview of the particle, a (?) explainer, an "ignore limits"
   checkbox, and per-end slider + manual number + reset-to-default. The NUMBER input
   carries the f-part-* class (read by saveActiveEditor); the slider mirrors it.
   Values the HUD already defaults to are omitted on export (see layerExportString). */
function advHelpIcon(key) {
  return `<span class="help-icon" tabindex="0" data-tip="${esc(t(key))}"><i class="fa-solid fa-circle-question"></i></span>`;
}
function advRowHead(titleKey, hintKey, helpKey) {
  return `<div class="adv-row-head">
    <span class="adv-row-title">${t(titleKey)}</span>
    <span class="adv-row-hint">${t(hintKey)}</span>
    ${advHelpIcon(helpKey)}
  </div>`;
}
function advCtl(prop, cls, val, def, min, max, step, which) {
  return `<div class="adv-ctl">
    <input type="range" class="adv-range" data-prop="${prop}" min="${min}" max="${max}" step="${step}" value="${val}" oninput="onAdvSlide(this)"/>
    <div class="adv-ctl-foot">
      <small>${which ? t('adv_' + which) : ''}</small>
      <input type="number" class="${cls} adv-num" data-min="${min}" data-max="${max}" step="${step}" value="${Number(val).toFixed(step < 1 ? 2 : 0)}" oninput="onAdvNum(this)" onchange="clampAdvNum(this)"/>
      <button type="button" class="adv-def" data-def="${def}" onclick="advResetDefault(this)" title="${esc(t('adv_reset'))} (${def})"><i class="fa-solid fa-rotate-left"></i></button>
    </div>
    <div class="adv-ctl-legend">${t('adv_min')} ${min} · ${t('adv_max')} ${max} · ${t('adv_def')} ${def}</div>
  </div>`;
}
function advPairHTML(prop, titleKey, hintKey, helpKey, startCls, endCls, sVal, eVal, sDef, eDef, min, max, step) {
  return `<div class="adv-row" data-prop="${prop}">
    ${advRowHead(titleKey, hintKey, helpKey)}
    <div class="adv-row-body">
      ${advCtl(prop, startCls, sVal, sDef, min, max, step, 'start')}
      <i class="fa-solid fa-arrow-right-long adv-arrow"></i>
      ${advCtl(prop, endCls, eVal, eDef, min, max, step, 'end')}
    </div>
  </div>`;
}
function advRadiusHTML(val, def) {
  return `<div class="adv-row adv-row-single" data-prop="radius">
    ${advRowHead('adv_radius', 'adv_radius_hint', 'adv_radius_help')}
    <div class="adv-row-body">
      ${advCtl('radius', 'f-part-radius', val, def, 0, 1.0, 0.05, '')}
    </div>
  </div>`;
}
// A motion param (gravity / amount / speed) styled exactly like the life-curve
// rows (slider + number + reset + min/max/def legend). `locked` greys it when the
// current mode controls that value.
function nwyAdvRow(prop, cls, titleKey, hintKey, val, def, min, max, step, locked) {
  const v = (val === null || val === undefined || isNaN(val)) ? def : val;
  return `<div class="adv-row adv-row-single${locked ? ' nwy-locked' : ''}" data-prop="${prop}">
    <div class="adv-row-head"><span class="adv-row-title">${t(titleKey)}</span><span class="adv-row-hint">${t(hintKey)}</span></div>
    <div class="adv-row-body">${advCtl(prop, cls, v, def, min, max, step, '')}</div>
  </div>`;
}
// Live preview of the layer currently being edited (reads its f-part-* fields).
// Square live preview + the per-layer show checkboxes + the two visual flags
// (emissive / follow) for the layer being edited. Sits in the right column.
// `withFlags`: false in the Basic view, which shows the preview but not the
// emissive / follow switches (advanced settings).
function advPreviewPanelHTML(d, withFlags = true) {
  ensureLayers(d);
  const lay = layerGet(d, activeParticleLayer);
  const _m = partMode(lay.pattern);
  const followLocked = _m.follow !== null;
  const followVal = followLocked ? _m.follow : lay.follow;
  let dots = '';
  for (let i = 0; i < ADV_POOL; i++) dots += '<span class="adv-particle"></span>';   // shared pool
  const mainChip = `<label class="adv-prev-chip adv-prev-chip-main"><input type="checkbox" value="0" ${previewLayers.has(0) ? 'checked' : ''} onchange="togglePreviewLayer(this)"/>${esc(layerName(0))}</label>`;
  let subChips = '';
  for (let i = 1; i < PART_LAYER_COUNT; i++) {
    subChips += `<label class="adv-prev-chip"><input type="checkbox" value="${i}" ${previewLayers.has(i) ? 'checked' : ''} onchange="togglePreviewLayer(this)"/>${esc(layerName(i))}</label>`;
  }
  return `<div class="adv-preview-combined" id="advCombinedPreview">
      <i class="fa-solid fa-person adv-person" aria-hidden="true"></i>
      ${dots}
    </div>
    <div class="adv-preview-layers">${mainChip}<div class="adv-prev-grid">${subChips}</div></div>
    <div class="adv-preview-note"><i class="fa-solid fa-triangle-exclamation"></i> ${t('adv_preview_note')}</div>
    ${withFlags ? `<div class="adv-side-toggles">
      <div class="toggle-row"><div><div class="toggle-label">${t('part_emissive')}</div><div class="toggle-desc">${t('part_emissive_desc')}</div></div>${tristateHTML('f-part-emissive', lay.emissive)}</div>
      <div class="toggle-row"><div><div class="toggle-label">${t('part_follow')}</div><div class="toggle-desc">${followLocked ? t('part_follow_mode') : t('part_follow_desc')}</div></div><div class="tristate-lock${followLocked ? ' locked' : ''}">${tristateHTML('f-part-follow', followVal)}</div></div>
    </div>` : ''}`;
}

function onAdvSlide(slider) {
  const ctl = slider.closest('.adv-ctl');
  const num = ctl && ctl.querySelector('.adv-num');
  if (num) num.value = parseFloat(slider.value).toFixed(parseFloat(slider.step) < 1 ? 2 : 0);
}
function onAdvNum(num) {
  const ctl = num.closest('.adv-ctl');
  const slider = ctl && ctl.querySelector('.adv-range');
  const v = parseFloat(num.value);
  if (slider && !isNaN(v)) slider.value = v;   // the browser clamps to the slider's range
}
function clampAdvNum(num) {
  const nl = document.getElementById('advNoLimits');
  if (nl && nl.checked) return;                // global "no limits" → leave the typed value as-is
  let v = parseFloat(num.value);
  if (isNaN(v)) return;
  const mn = parseFloat(num.dataset.min), mx = parseFloat(num.dataset.max);
  if (v < mn) v = mn; else if (v > mx) v = mx;
  num.value = v.toFixed(parseFloat(num.step) < 1 ? 2 : 0);
  onAdvNum(num);
}
function advResetDefault(btn) {
  const ctl = btn.closest('.adv-ctl');
  const def = parseFloat(btn.dataset.def);
  const num = ctl.querySelector('.adv-num'), slider = ctl.querySelector('.adv-range');
  if (num) num.value = def.toFixed(parseFloat(num.step) < 1 ? 2 : 0);
  if (slider) slider.value = def;
  saveActiveEditor(); saveToStorage();
}
function toggleAdvNoLimitsAll(chk) {
  advNoLimits = chk.checked;   // remember so a repaint (import, layer/mode switch) keeps it
  document.querySelectorAll('.adv-num').forEach(n => {
    if (chk.checked) { n.removeAttribute('min'); n.removeAttribute('max'); }
    else { if (n.dataset.min) n.setAttribute('min', n.dataset.min); if (n.dataset.max) n.setAttribute('max', n.dataset.max); clampAdvNum(n); }
  });
}
function openAdvImport() {
  openModal('advImportModal');
  const ta = document.getElementById('advImportArea');
  if (ta) { ta.value = ''; setTimeout(() => { try { ta.focus(); } catch (e) {} }, 80); }
}

/* ── Combined live preview ──
   Shows several layers at once (whichever are ticked under the preview). The layer
   being edited reads its live on-screen values, the others their stored data. It
   replays the HUD's llParticleSystem rules (bursts, pattern, speed, accel, target)
   in meters, projected flat. Still an approximation of the SL viewer. */
const ADV_POOL = 360;          // DOM particles shared by all layers
const ADV_LAYER_CAP = 120;     // most particles one layer draws
const ADV_STAGE_METERS = 3.2;   // height of the preview in meters
function advLerpRGB(a, b, t) {
  const p = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const ca = p(a), cb = p(b);
  return ca.map((v, i) => Math.round(v + (cb[i] - v) * t));
}
function advNz(v, fb) { return (v === null || v === undefined || isNaN(v)) ? fb : v; }
function advTexUrl(val) {
  val = (val || '').trim();
  if (!val || typeof TEXTURE_LIBRARY === 'undefined' || !TEXTURE_LIBRARY.length) return null;
  const hit = findTexture(val);
  return hit ? ('textures/' + hit.file) : null;
}
function advResolveTexture() { const inp = document.querySelector('.f-part-tex'); return advTexUrl(inp ? inp.value : ''); }
function advTsBool(field) {
  const a = document.querySelector(`.tristate[data-field="${field}"] .ts-active`);
  if (!a) return undefined;
  return a.dataset.val === 'true' ? true : a.dataset.val === 'false' ? false : null;
}
// "Look" = everything the preview needs for one layer, with the HUD defaults of that
// layer for whatever is unset.
function advColors(cs, ce, D) {
  return (cs || ce) ? { colStart: cs || ce, colEnd: ce || cs } : { colStart: D.color_start, colEnd: D.color_end };
}
function advLookFromDOM() {
  const g = s => document.querySelector(s);
  const i = activeParticleLayer, D = PARTICLE_LAYER_DEFAULTS[i];
  const stored = advLookFromData(activeEntityData(), i);
  if (!g('.f-part-tex')) return stored;                     // controls not on screen
  const n = (s, fb) => { const el = g(s); if (!el) return fb; return el.value.trim() !== '' ? parseFloat(el.value) : NaN; };
  const col = (c, e) => { const en = g(e); if (en && !en.checked) return null; const inp = g(c); return inp ? slVecToHex(colorInputValue(inp)) : null; };
  const M = partMode(g('.f-part-pattern') ? g('.f-part-pattern').value : '');
  const enabled = advTsBool('f-part-en');
  return Object.assign(advColors(col('.f-part-col-start', '.f-part-col-start-en'), col('.f-part-col-end', '.f-part-col-end-en'), D), {
    enabled: enabled === true || enabled === false ? enabled : D.enabled,
    tex: advResolveTexture(),
    sizeS: advNz(n('.f-part-size-start', stored.sizeS), D.size_start), sizeE: advNz(n('.f-part-size-end', stored.sizeE), D.size_end),
    alphaS: advNz(n('.f-part-alpha-start', stored.alphaS), D.alpha_start), alphaE: advNz(n('.f-part-alpha-end', stored.alphaE), D.alpha_end),
    glowS: advNz(n('.f-part-glow-start', stored.glowS), D.glow_start), glowE: advNz(n('.f-part-glow-end', stored.glowE), D.glow_end),
    radius: advNz(n('.f-part-radius', stored.radius), D.radius),
    count: advNz(n('.f-part-count', stored.count), D.count),
    speed: advNz(n('.f-part-speed', stored.speed), D.speed), speedMin: D.speed_min,
    gravity: M.grav !== null ? M.grav : advNz(n('.f-part-accel', stored.gravity), D.gravity),
    rate: advNz(n('.f-part-rate', stored.rate), D.rate),
    life: advNz(n('.f-part-life', stored.life), D.life),
    pattern: M.lsl || 'explode',
    emissive: advTsBool('f-part-emissive') !== false,
    follow: M.follow !== null ? M.follow : (advTsBool('f-part-follow') ?? D.follow)
  });
}
function advLookFromData(d, i) {
  const L = layerGet(d, i), D = PARTICLE_LAYER_DEFAULTS[i];
  const M = partMode(L.pattern);
  const hex = (en, v) => (en && v) ? slVecToHex(v) : null;
  return Object.assign(advColors(hex(L.colStartEn, L.colStart), hex(L.colEndEn, L.colEnd), D), {
    enabled: L.enabled === true || L.enabled === false ? L.enabled : D.enabled,
    tex: advTexUrl(L.texture),
    sizeS: advNz(L.sizeS, D.size_start), sizeE: advNz(L.sizeE, D.size_end),
    alphaS: advNz(L.alphaS, D.alpha_start), alphaE: advNz(L.alphaE, D.alpha_end),
    glowS: advNz(L.glowS, D.glow_start), glowE: advNz(L.glowE, D.glow_end),
    radius: advNz(L.radius, D.radius),
    count: advNz(L.count, D.count),
    speed: advNz(L.speedMax, D.speed), speedMin: D.speed_min,
    gravity: M.grav !== null ? M.grav : (Number(L.accel) || 0),
    rate: advNz(L.rate, D.rate), life: advNz(L.life, D.life),
    pattern: M.lsl || 'explode',
    emissive: L.emissive !== false,
    follow: M.follow !== null ? M.follow : (L.follow ?? D.follow)
  });
}
function togglePreviewLayer(cb) { const i = +cb.value; if (cb.checked) previewLayers.add(i); else previewLayers.delete(i); }

// Repeatable pseudo-random 0..1, so a particle keeps its path from frame to frame.
function advRand(a, b, c, salt) {
  const x = Math.sin(a * 127.1 + b * 311.7 + c * 74.7 + salt * 19.3) * 43758.5453;
  return x - Math.floor(x);
}
// The particles of one layer alive at `now` (seconds), oldest burst first.
function advAlive(look, li, now) {
  const rate = Math.max(0.05, look.rate), life = Math.max(0.1, Math.min(30, look.life));
  const bursts = Math.min(ADV_LAYER_CAP, Math.ceil(life / rate));
  const perBurst = Math.max(1, Math.min(Math.round(look.count), Math.floor(ADV_LAYER_CAP / bursts)));
  const last = Math.floor(now / rate), out = [];
  for (let j = bursts - 1; j >= 0; j--) {
    const age = now - (last - j) * rate;
    if (age > life) continue;
    for (let p = 0; p < perBurst; p++) out.push({ age, u: age / life, burst: (last - j) % 9973, p });
  }
  return out;
}
// Position in meters (x right, y up) relative to the emitter.
function advPosition(look, li, q) {
  const r1 = advRand(li, q.burst, q.p, 1), r2 = advRand(li, q.burst, q.p, 2) * Math.PI * 2;
  let dx = 0, dy = 0;
  if (look.pattern === 'explode') {                 // any direction on a sphere
    const z = r1 * 2 - 1; dx = Math.sqrt(1 - z * z) * Math.cos(r2); dy = z;
  } else if (look.pattern === 'angle') {            // flat fan, a ring seen from the front
    dx = Math.sin(r1 * Math.PI * 2); dy = Math.cos(r1 * Math.PI * 2);
  } else if (look.pattern === 'cone') {             // upward cone, PI/6 wide
    const a = r1 * Math.PI / 6; dx = Math.sin(a) * Math.cos(r2); dy = Math.cos(a);
  }                                                 // drop: no direction, no speed
  const speed = look.speedMin + (look.speed - look.speedMin) * advRand(li, q.burst, q.p, 3);
  const dist = look.radius + speed * q.age;
  let x = dx * dist, y = dy * dist + 0.5 * look.gravity * q.age * q.age;
  if (look.follow) {                                // target = emitter, the viewer pulls hard
    const k = (1 - q.u) * (1 - q.u); x *= k; y *= k;
  }
  return { x, y };
}

function styleAdvParticle(dot, L, li, q, scale) {
  const lerp = (a, b, t) => a + (b - a) * t;
  const t = q.u, pos = advPosition(L, li, q);
  const sz = Math.max(2, lerp(L.sizeS, L.sizeE, t) * scale);
  const al = Math.max(0, Math.min(1, lerp(L.alphaS, L.alphaE, t)));
  const gl = Math.max(0, lerp(L.glowS, L.glowE, t)) + (L.emissive ? 0.1 : 0);
  const rgb = advLerpRGB(L.colStart, L.colEnd, t);
  const c = `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`;
  dot.style.display = '';
  dot.style.width = sz + 'px'; dot.style.height = sz + 'px';
  dot.style.transform = `translate(calc(-50% + ${(pos.x * scale).toFixed(1)}px), calc(-50% + ${(-pos.y * scale).toFixed(1)}px))`;
  dot.style.opacity = al.toFixed(2);
  dot.style.zIndex = 1 + Math.floor(advRand(li, q.burst, q.p, 4) * 9);   // mix the layers in depth
  dot.style.filter = `brightness(${(1 + gl * 0.9).toFixed(2)})`;
  if (L.tex) {
    if (dot.dataset.tex !== L.tex) {
      dot.dataset.tex = L.tex;
      const url = `url("${L.tex}")`;
      Object.assign(dot.style, {
        backgroundImage: url, backgroundSize: 'contain', backgroundPosition: 'center', backgroundBlendMode: 'multiply',
        webkitMaskImage: url, maskImage: url, webkitMaskSize: 'contain', maskSize: 'contain',
        webkitMaskPosition: 'center', maskPosition: 'center', webkitMaskRepeat: 'no-repeat', maskRepeat: 'no-repeat',
        borderRadius: '0'
      });
    }
    dot.style.backgroundColor = c;
  } else {
    if (dot.dataset.tex !== '') {
      dot.dataset.tex = '';
      Object.assign(dot.style, { backgroundColor: 'transparent', backgroundBlendMode: 'normal', webkitMaskImage: 'none', maskImage: 'none', borderRadius: '50%' });
    }
    dot.style.backgroundImage = `radial-gradient(circle, ${c} 8%, rgba(${rgb[0]},${rgb[1]},${rgb[2]},0) 70%)`;
  }
}

let _advRAF = null;
function advTick() {
  const stage = document.getElementById('advCombinedPreview');
  if (!stage) { _advRAF = null; return; }        // no editor with particles on screen → stop
  if (stage.offsetParent) {                        // visible (advanced expanded)
    const now = Date.now() / 1000;
    const d = activeEntityData();
    const spans = stage.querySelectorAll('.adv-particle');
    const scale = stage.clientHeight / ADV_STAGE_METERS;
    const layers = [...previewLayers].filter(i => i >= 0 && i < PART_LAYER_COUNT).sort((a, b) => a - b);
    let idx = 0;
    layers.forEach(li => {
      const look = d ? (li === activeParticleLayer ? advLookFromDOM() : advLookFromData(d, li)) : null;
      if (!look || look.enabled === false) return;   // off in the HUD -> hidden even if ticked
      advAlive(look, li, now).forEach(q => { if (idx < spans.length) styleAdvParticle(spans[idx++], look, li, q, scale); });
    });
    for (; idx < spans.length; idx++) spans[idx].style.display = 'none';
  }
  _advRAF = requestAnimationFrame(advTick);
}
function startAdvAnim() { if (!_advRAF) _advRAF = requestAnimationFrame(advTick); }
function initAdvPreviews() { startAdvAnim(); }

/* ── IMPORT FROM AN LSL llParticleSystem(...) LIST ──
   Loads literal values into the current particle fields; variables/expressions
   are left at their defaults (per the HUD author's note). */
function splitTopLevelParams(s) {
  const out = []; let depth = 0, cur = '';
  for (const ch of s) {
    if (ch === '<' || ch === '(' || ch === '[') depth++;
    else if (ch === '>' || ch === ')' || ch === ']') depth--;
    if (ch === ',' && depth <= 0) { out.push(cur); cur = ''; } else cur += ch;
  }
  if (cur.trim()) out.push(cur);
  return out.map(x => x.trim()).filter(Boolean);
}
function parseParticleScript(text) {
  if (!text || !text.trim()) return {};
  let s = String(text).replace(/\/\*[\s\S]*?\*\//g, '');
  s = s.split('\n').map(l => l.replace(/\/\/.*$/, '')).join('\n');
  const br = s.indexOf('['), be = s.lastIndexOf(']');
  if (br !== -1 && be > br) s = s.slice(br + 1, be);
  const toks = splitTopLevelParams(s);
  const out = {};
  const num  = v => (/^[-\s]*[\d.]+\s*$/.test(v)) ? parseFloat(v) : null;
  const vec  = v => { const m = v.match(/^<\s*([-\d.]+)\s*,\s*([-\d.]+)\s*,\s*([-\d.]+)/); return m ? `<${(+m[1]).toFixed(3)}, ${(+m[2]).toFixed(3)}, ${(+m[3]).toFixed(3)}>` : null; };
  const vecX = v => { const m = v.match(/^<\s*([-\d.]+)/); return m ? +m[1] : null; };
  const str  = v => { const m = v.match(/^"(.*)"$/); return m ? m[1] : null; };
  for (let i = 0; i + 1 < toks.length; i += 2) {
    const k = toks[i].replace(/[^A-Za-z_]/g, '');
    const v = toks[i + 1];
    let x;
    if      (k === 'PSYS_SRC_TEXTURE')      { x = str(v);  if (x)        out.particles_texture = x; }
    else if (k === 'PSYS_PART_START_COLOR') { x = vec(v);  if (x)        { out.particles_color_start = x; out.particles_color_start_enabled = true; } }
    else if (k === 'PSYS_PART_END_COLOR')   { x = vec(v);  if (x)        { out.particles_color_end = x;   out.particles_color_end_enabled = true; } }
    else if (k === 'PSYS_PART_START_ALPHA') { x = num(v);  if (x != null) out.particles_alpha_start = x; }
    else if (k === 'PSYS_PART_END_ALPHA')   { x = num(v);  if (x != null) out.particles_alpha_end = x; }
    else if (k === 'PSYS_PART_START_GLOW')  { x = num(v);  if (x != null) out.particles_glow_start = x; }
    else if (k === 'PSYS_PART_END_GLOW')    { x = num(v);  if (x != null) out.particles_glow_end = x; }
    else if (k === 'PSYS_PART_START_SCALE') { x = vecX(v); if (x != null) out.particles_size_start = x; }
    else if (k === 'PSYS_PART_END_SCALE')   { x = vecX(v); if (x != null) out.particles_size_end = x; }
    else if (k === 'PSYS_SRC_BURST_RADIUS') { x = num(v);  if (x != null) out.particles_radius = x; }
  }
  return out;
}
function applyParticleScript() {
  const ta = document.getElementById('advImportArea');
  if (!ta) return;
  const parsed = parseParticleScript(ta.value);
  const keys = Object.keys(parsed).filter(k => !k.endsWith('_enabled'));
  if (!keys.length) { notify(t('adv_import_none'), 'warning'); return; }
  const ent = activeMode === 'group' ? groups.find(g => g.id === activeId) : outfits.find(o => o.id === activeId);
  if (!ent) return;
  saveActiveEditor();
  // Map the parsed particles_* values onto the layer currently being edited.
  const p = parsed, val = {};
  if (p.particles_texture !== undefined) val.texture = p.particles_texture;
  if (p.particles_color_start !== undefined) { val.colStart = p.particles_color_start; val.colStartEn = true; }
  if (p.particles_color_end !== undefined) { val.colEnd = p.particles_color_end; val.colEndEn = true; }
  if (p.particles_alpha_start !== undefined) val.alphaS = p.particles_alpha_start;
  if (p.particles_alpha_end !== undefined) val.alphaE = p.particles_alpha_end;
  if (p.particles_glow_start !== undefined) val.glowS = p.particles_glow_start;
  if (p.particles_glow_end !== undefined) val.glowE = p.particles_glow_end;
  if (p.particles_size_start !== undefined) val.sizeS = p.particles_size_start;
  if (p.particles_size_end !== undefined) val.sizeE = p.particles_size_end;
  if (p.particles_radius !== undefined) val.radius = p.particles_radius;
  if (layerGet(ent.data, activeParticleLayer).enabled == null) val.enabled = true;
  layerSet(ent.data, activeParticleLayer, val);
  closeModal('advImportModal');
  refreshParticlesSection();
  notify(t('adv_import_done').replace('{n}', keys.length));
}

/* ══════════════════════════════════════════════════════════════════════
   PARTICLE LAYERS  (Principal + Sub 1-4)
   Every layer exposes the same option set, exported as one compact line each
   (pt_/sp1_/sp2_). One layer is edited at a time, reusing the
   f-part-* classes, so switching layer saves then repaints the section.
   ══════════════════════════════════════════════════════════════════════ */
const PART_LAYER_COUNT = 3;   // Principal + Sub 1-2
function ensureLayers(d) {
  if (!Array.isArray(d.subLayers)) d.subLayers = [];
  while (d.subLayers.length < PART_LAYER_COUNT - 1) d.subLayers.push(DEFAULT_SUBLAYER());
}

// Friendly motion "modes" (stored in particles_pattern). Each sets a preview shape and
// may LOCK the gravity slider and/or the follow(target) flag to a value (null = left free
// to the user). Export maps these to PSYS pattern + accel + target flags later.
// `lsl` = the LSL PSYS_SRC_PATTERN emitted for this mode (empty = the HUD default,
// EXPLODE). `grav`/`follow` feed the accel and follow(target) export fields.
const PART_MODES = {
  '':         { shape: 'auto',     labelKey: 'part_mode_auto',     grav: null, follow: null,  lsl: ''       },
  'orbit':    { shape: 'orbit',    labelKey: 'part_mode_orbit',    grav: 0,    follow: true,  lsl: 'angle'  },
  'softfall': { shape: 'orbit',    labelKey: 'part_mode_softfall', grav: -1.5, follow: true,  lsl: 'angle'  },
  'rise':     { shape: 'orbit',    labelKey: 'part_mode_rise',     grav: 1.5,  follow: true,  lsl: 'angle'  },
  'burst':    { shape: 'burst',    labelKey: 'part_mode_burst',    grav: null, follow: false, lsl: 'explode' },
  'fountain': { shape: 'fountain', labelKey: 'part_mode_fountain', grav: null, follow: false, lsl: 'cone'   },
  'rain':     { shape: 'rain',     labelKey: 'part_mode_rain',     grav: -3,   follow: false, lsl: 'drop'   },
};
// Reverse map for import: an LSL pattern string -> a mode value. 'angle' is shared by
// the three orbit-family modes, disambiguated at parse time by the accel z-component
// (see parseLayerCompactString) - this entry is only the fallback when that fails.
const PART_PATTERN_TO_MODE = { drop: 'rain', explode: 'burst', cone: 'fountain', angle: 'orbit' };
const PART_MODE_ORDER = ['', 'orbit', 'softfall', 'rise', 'burst', 'fountain', 'rain'];
function partMode(v) { return PART_MODES[v || ''] || PART_MODES['']; }
// Switching mode saves then repaints, so the gravity slider / follow toggle pick up
// the new mode's locked state.
function onModeChange() { saveActiveEditor(); refreshParticlesSection(); }
function layerName(i) { return i === 0 ? t('part_layer_principal') : t('part_layer_sub') + ' ' + i; }

// A uniform view of one layer's data, pulling each field from its real home.
function layerGet(d, i) {
  ensureLayers(d);
  if (i === 0) return {
    enabled: d.particles_enabled, texture: d.particles_texture,
    colStartEn: d.particles_color_start_enabled, colStart: d.particles_color_start,
    colEndEn: d.particles_color_end_enabled, colEnd: d.particles_color_end,
    duration: d.particles_duration,
    sizeS: d.particles_size_start, sizeE: d.particles_size_end,
    alphaS: d.particles_alpha_start, alphaE: d.particles_alpha_end,
    glowS: d.particles_glow_start, glowE: d.particles_glow_end, radius: d.particles_radius,
    pattern: d.particles_pattern, accel: d.particles_accel,
    speedMin: d.particles_speed_min, speedMax: d.particles_speed_max,
    emissive: d.particles_emissive, follow: d.particles_follow,
    count: d.particles_count, rate: d.particles_rate, life: d.particles_life
  };
  const s = d.subLayers[i - 1];
  const common = {
    duration: s.duration, sizeS: s.size_start, sizeE: s.size_end,
    alphaS: s.alpha_start, alphaE: s.alpha_end, glowS: s.glow_start, glowE: s.glow_end,
    radius: s.radius, pattern: s.pattern, accel: s.accel,
    speedMin: s.speed_min, speedMax: s.speed_max, emissive: s.emissive, follow: s.follow,
    count: s.count, rate: s.rate, life: s.life
  };
  if (i === 1) return Object.assign(common, {
    enabled: d.subparticles_enabled, texture: d.subparticles_texture,
    colStartEn: d.subparticles_color_enabled, colStart: d.subparticles_color,
    colEndEn: s.color_end_enabled, colEnd: s.color_end
  });
  return Object.assign(common, {
    enabled: s.enabled, texture: s.texture,
    colStartEn: s.color_start_enabled, colStart: s.color_start,
    colEndEn: s.color_end_enabled, colEnd: s.color_end
  });
}

// Write the on-screen controls back to the active layer's real home. Only fields
// that are !== undefined are written (so a control absent from the current view,
// e.g. the advanced sliders while in Basic, never clobbers stored data).
function layerSet(d, i, v) {
  ensureLayers(d);
  const set = (obj, key, val) => { if (val !== undefined) obj[key] = val; };
  if (i === 0) {
    set(d,'particles_enabled',v.enabled); set(d,'particles_texture',v.texture);
    set(d,'particles_color_start_enabled',v.colStartEn); set(d,'particles_color_end_enabled',v.colEndEn);
    set(d,'particles_color_start',v.colStart); set(d,'particles_color_end',v.colEnd);
    set(d,'particles_duration',v.duration);
    set(d,'particles_size_start',v.sizeS); set(d,'particles_size_end',v.sizeE);
    set(d,'particles_alpha_start',v.alphaS); set(d,'particles_alpha_end',v.alphaE);
    set(d,'particles_glow_start',v.glowS); set(d,'particles_glow_end',v.glowE);
    set(d,'particles_radius',v.radius);
    set(d,'particles_pattern',v.pattern); set(d,'particles_accel',v.accel);
    set(d,'particles_speed_min',v.speedMin); set(d,'particles_speed_max',v.speedMax);
    set(d,'particles_emissive',v.emissive); set(d,'particles_follow',v.follow);
    set(d,'particles_count',v.count); set(d,'particles_rate',v.rate); set(d,'particles_life',v.life);
    return;
  }
  const s = d.subLayers[i - 1];
  if (i === 1) {
    set(d,'subparticles_enabled',v.enabled); set(d,'subparticles_texture',v.texture);
    set(d,'subparticles_color_enabled',v.colStartEn); set(d,'subparticles_color',v.colStart);
    set(s,'color_end_enabled',v.colEndEn); set(s,'color_end',v.colEnd);
  } else {
    set(s,'enabled',v.enabled); set(s,'texture',v.texture);
    set(s,'color_start_enabled',v.colStartEn); set(s,'color_start',v.colStart);
    set(s,'color_end_enabled',v.colEndEn); set(s,'color_end',v.colEnd);
  }
  set(s,'duration',v.duration);
  set(s,'size_start',v.sizeS); set(s,'size_end',v.sizeE);
  set(s,'alpha_start',v.alphaS); set(s,'alpha_end',v.alphaE);
  set(s,'glow_start',v.glowS); set(s,'glow_end',v.glowE); set(s,'radius',v.radius);
  set(s,'pattern',v.pattern); set(s,'accel',v.accel);
  set(s,'speed_min',v.speedMin); set(s,'speed_max',v.speedMax);
  set(s,'emissive',v.emissive); set(s,'follow',v.follow);
  set(s,'count',v.count); set(s,'rate',v.rate); set(s,'life',v.life);
}

function saveActiveLayer(d) {
  const get = sel => document.querySelector(sel);
  if (!get('.f-part-en') && !get('.f-part-tex')) return;   // particle controls not on screen
  const getTs = field => { const a = document.querySelector(`.tristate[data-field="${field}"] .ts-active`); if (!a) return undefined; const x = a.dataset.val; return x === 'auto' ? null : x === 'true'; };
  const nf = sel => { const el = get(sel); if (!el) return undefined; return el.value.trim() !== '' ? parseFloat(el.value) : null; };
  // A slider sitting on its default is stored as unset (null), not as a fixed value.
  const D = PARTICLE_LAYER_DEFAULTS[activeParticleLayer];
  const sl = (sel, def) => { const v = nf(sel); return v !== undefined && v !== null && Math.abs(v - def) < 1e-6 ? null : v; };
  const txt = sel => { const el = get(sel); return el ? el.value : undefined; };
  // When the mode locks gravity/follow, don't persist the shown value, so the user's
  // own free-mode value survives switching to a locked mode and back.
  const mode = partMode(txt('.f-part-pattern'));
  layerSet(d, activeParticleLayer, {
    enabled: getTs('f-part-en'),
    texture: txt('.f-part-tex'),
    colStartEn: get('.f-part-col-start-en') ? get('.f-part-col-start-en').checked : undefined,
    colEndEn:   get('.f-part-col-end-en')   ? get('.f-part-col-end-en').checked   : undefined,
    colStart: get('.f-part-col-start') ? colorInputValue(get('.f-part-col-start')) : undefined,
    colEnd:   get('.f-part-col-end')   ? colorInputValue(get('.f-part-col-end'))   : undefined,
    duration: get('.f-part-dur') ? (get('.f-part-dur').value.trim() === '' ? null : parseFloat(get('.f-part-dur').value)) : undefined,
    sizeS: sl('.f-part-size-start', D.size_start), sizeE: sl('.f-part-size-end', D.size_end),
    alphaS: sl('.f-part-alpha-start', D.alpha_start), alphaE: sl('.f-part-alpha-end', D.alpha_end),
    glowS: sl('.f-part-glow-start', D.glow_start), glowE: sl('.f-part-glow-end', D.glow_end), radius: sl('.f-part-radius', D.radius),
    pattern: txt('.f-part-pattern'),
    accel: mode.grav !== null ? undefined : sl('.f-part-accel', D.gravity),   // easy "gravity" slider (number)
    speedMax: sl('.f-part-speed', D.speed),         // single easy "speed" slider
    emissive: getTs('f-part-emissive'),
    follow: mode.follow !== null ? undefined : getTs('f-part-follow'),
    count: sl('.f-part-count', D.count), rate: nf('.f-part-rate'), life: nf('.f-part-life')
  });
}

/* ══════════════════════════════════════════════════════════════════════
   COMPACT LAYER EXPORT/IMPORT  (pt_ / sp1_ / sp2_)
   Spec from the HUD side (2026-12-12): one line per layer, 16 ";"-separated
   fields in a fixed order. An empty slot means "no override, use the HUD's
   own default", so a field is written only when its value differs from that
   default (PARTICLE_HUD_DEFAULTS).
   Order: enable;texture;color;duration;pattern;rate;life;radius;accel;count;
          speed;size;alpha;glow;emissive;follow
   ══════════════════════════════════════════════════════════════════════ */
function fmtF(v, dp) { return Number(v).toFixed(dp); }
function isDef(v, def, eps) { return v === null || v === undefined || Math.abs(Number(v) - def) < (eps ?? 1e-6); }
function compactVec(v) { return String(v || '').replace(/\s+/g, ''); }

// layerGet() with the editor's defaults filled in wherever they differ from what the
// HUD would do on its own. A layer that is off or untouched is returned as is, so it
// still exports nothing.
function layerFilled(d, i) {
  const lay = layerGet(d, i), D = PARTICLE_LAYER_DEFAULTS[i], H = PARTICLE_HUD_DEFAULTS[i];
  const isSet = v => v !== null && v !== undefined && v !== '' && v !== false;
  const inUse = lay.enabled === true || lay.colStartEn || lay.colEndEn || ['texture','duration','sizeS','sizeE','alphaS','alphaE',
    'glowS','glowE','radius','pattern','accel','speedMax','emissive','count','rate','life'].some(k => isSet(lay[k]))
    || lay.emissive === false || typeof lay.follow === 'boolean';
  if (lay.enabled === false || !inUse) return lay;
  [['duration','duration'],['rate','rate'],['life','life'],['radius','radius'],['count','count'],['speedMax','speed'],
   ['sizeS','size_start'],['sizeE','size_end'],['alphaS','alpha_start'],['alphaE','alpha_end'],
   ['glowS','glow_start'],['glowE','glow_end'],['follow','follow']].forEach(([k, dk]) => {
    if ((lay[k] === null || lay[k] === undefined) && D[dk] !== H[dk]) lay[k] = D[dk];
  });
  // Start/end pairs travel together in one slot, so fill the missing half too.
  [['sizeS','sizeE','size'],['alphaS','alphaE','alpha'],['glowS','glowE','glow']].forEach(([a, b, k]) => {
    lay[a] = lay[a] ?? D[k + '_start']; lay[b] = lay[b] ?? D[k + '_end'];
  });
  return lay;
}

// Build the 16-field string for one layer, or '' if nothing on it overrides the
// HUD defaults (so the caller can skip emitting the key entirely).
function layerExportString(d, i) {
  const lay = layerFilled(d, i);
  const mode = partMode(lay.pattern);
  // A slot may stay empty only when the HUD and the editor agree on its default. If
  // they differ, NaN never matches, so the value is always written and reimports as is.
  const D = PARTICLE_LAYER_DEFAULTS[i], H = PARTICLE_HUD_DEFAULTS[i], A = {};
  Object.keys(H).forEach(k => { A[k] = D[k] === H[k] ? H[k] : NaN; });

  const enable  = lay.enabled === true ? '1' : lay.enabled === false ? '0' : '';
  const texture = cleanTextureValue(lay.texture);
  const color   = (() => {
    if (!lay.colStartEn && !lay.colEndEn) return '';
    const cs = compactVec(lay.colStart || '<1.0, 1.0, 1.0>'), ce = compactVec(lay.colEnd || '<1.0, 1.0, 1.0>');
    return (lay.colStartEn && lay.colEndEn) ? `${cs}:${ce}` : (lay.colStartEn ? cs : ce);
  })();
  const duration = (lay.duration === null || lay.duration === undefined) ? '' : fmtF(lay.duration, 1);
  const pattern  = mode.lsl || '';
  const rate  = isDef(lay.rate, A.rate) ? '' : fmtF(lay.rate, 2);
  const life  = isDef(lay.life, A.life) ? '' : fmtF(lay.life, 1);
  const radius = isDef(lay.radius, A.radius) ? '' : fmtF(lay.radius, 2);
  // Gravity: the mode may lock it (orbit family); otherwise it's the free slider.
  const effGrav = mode.grav !== null ? mode.grav : lay.accel;
  const accel = isDef(effGrav, A.gravity) ? '' : `<0.000,0.000,${fmtF(effGrav, 3)}>`;
  const count = isDef(lay.count, A.count) ? '' : String(Math.round(lay.count));
  // Speed is a single "how fast" slider in the UI; the HUD wants a min:max pair, so
  // the minimum stays at the HUD's own minimum for that layer and only the max varies.
  const speed = isDef(lay.speedMax, A.speed) ? '' : `${fmtF(D.speed_min, 2)}:${fmtF(lay.speedMax, 2)}`;
  const size = (() => {
    if (lay.sizeS == null && lay.sizeE == null) return '';
    const s = lay.sizeS ?? D.size_start, e = lay.sizeE ?? D.size_end;
    if (isDef(s, A.size_start) && isDef(e, A.size_end)) return '';
    return `<${fmtF(s, 2)},${fmtF(s, 2)},0.000>:<${fmtF(e, 2)},${fmtF(e, 2)},0.000>`;
  })();
  const alpha = (() => {
    if (lay.alphaS == null && lay.alphaE == null) return '';
    const s = lay.alphaS ?? D.alpha_start, e = lay.alphaE ?? D.alpha_end;
    if (isDef(s, A.alpha_start) && isDef(e, A.alpha_end)) return '';
    return Math.abs(s - e) < 1e-6 ? fmtF(s, 2) : `${fmtF(s, 2)}:${fmtF(e, 2)}`;
  })();
  const glow = (() => {
    if (lay.glowS == null && lay.glowE == null) return '';
    const s = lay.glowS ?? D.glow_start, e = lay.glowE ?? D.glow_end;
    if (isDef(s, A.glow_start) && isDef(e, A.glow_end)) return '';
    const gs = s * 0.01, ge = e * 0.01;   // UI 0-100 scale -> LSL 0-1 scale (matches legacy export)
    return Math.abs(gs - ge) < 1e-6 ? fmtF(gs, 4) : `${fmtF(gs, 4)}:${fmtF(ge, 4)}`;
  })();
  const emissive = lay.emissive === true ? '1' : lay.emissive === false ? '0' : '';
  // Most modes lock follow, Auto leaves it to the toggle (or the layer's default).
  const fo = mode.follow !== null ? mode.follow : lay.follow;
  const follow = (fo === null || fo === undefined || fo === A.follow) ? '' : (fo ? '1' : '0');

  return [enable, texture, color, duration, pattern, rate, life, radius, accel, count, speed, size, alpha, glow, emissive, follow].join(';');
}

// Parse a compact 16-field line back into a layerSet()-shaped object. Only fields
// that were actually present (non-empty slot) are included, so applying it with
// layerSet() leaves every untouched field at its existing/default value.
function parseLayerCompactString(str) {
  const f = String(str || '').split(';');
  const pick = i => (f[i] !== undefined && f[i].trim() !== '') ? f[i].trim() : undefined;
  const v = {};
  const en = pick(0); if (en !== undefined) v.enabled = en === '1';
  const tex = pick(1); if (tex !== undefined) v.texture = tex;
  const col = pick(2);
  if (col !== undefined) {
    const m = col.match(/^(<[^>]+>)(?::(<[^>]+>))?$/);
    if (m) {
      v.colStart = m[1]; v.colStartEn = true;
      if (m[2]) { v.colEnd = m[2]; v.colEndEn = true; }
    }
  }
  const dur = pick(3); if (dur !== undefined) v.duration = parseFloat(dur);
  const pat = pick(4);
  const accelRaw = pick(8);
  const accelZ = (() => { if (accelRaw === undefined) return undefined; const m = accelRaw.match(/<[^,]+,[^,]+,\s*([-\d.]+)\s*>/); return m ? parseFloat(m[1]) : undefined; })();
  // 'angle' is shared by the three orbit-family modes; tell them apart by the sign
  // of the z-accel that came with it (0 = plain orbit, negative = soft fall, positive = rise).
  if (pat !== undefined) {
    v.pattern = (pat === 'angle')
      ? (accelZ === undefined || Math.abs(accelZ) < 1e-6 ? 'orbit' : (accelZ < 0 ? 'softfall' : 'rise'))
      : (pat === 'explode' && pick(15) !== '0') ? '' : (PART_PATTERN_TO_MODE[pat] || '');
  }
  const rate = pick(5); if (rate !== undefined) v.rate = parseFloat(rate);
  const life = pick(6); if (life !== undefined) v.life = parseFloat(life);
  const radius = pick(7); if (radius !== undefined) v.radius = parseFloat(radius);
  // The raw gravity slider only matters on the free-grav modes (auto/burst/fountain/
  // rain); the orbit-family modes derive gravity from the mode itself, so an
  // incoming accel there is just the number that selected the mode, not a free value.
  const resolvedMode = v.pattern !== undefined ? v.pattern : '';
  if (accelZ !== undefined && partMode(resolvedMode).grav === null) v.accel = accelZ;
  const count = pick(9); if (count !== undefined) v.count = parseInt(count, 10);
  const speed = pick(10);
  if (speed !== undefined) { const parts = speed.split(':'); v.speedMax = parseFloat(parts[1] !== undefined ? parts[1] : parts[0]); }
  const size = pick(11);
  if (size !== undefined) {
    const m = size.match(/^<([-\d.]+)[^>]*>(?::<([-\d.]+)[^>]*>)?$/);
    if (m) { v.sizeS = parseFloat(m[1]); v.sizeE = m[2] !== undefined ? parseFloat(m[2]) : parseFloat(m[1]); }
  }
  const alpha = pick(12);
  if (alpha !== undefined) { const parts = alpha.split(':'); v.alphaS = parseFloat(parts[0]); v.alphaE = parts[1] !== undefined ? parseFloat(parts[1]) : parseFloat(parts[0]); }
  const glow = pick(13);
  if (glow !== undefined) { const parts = glow.split(':'); v.glowS = parseFloat(parts[0]) * 100; v.glowE = (parts[1] !== undefined ? parseFloat(parts[1]) : parseFloat(parts[0])) * 100; }
  const em = pick(14); if (em !== undefined) v.emissive = em === '1';
  const fo = pick(15); if (fo !== undefined && partMode(resolvedMode).follow === null) v.follow = fo === '1';
  return v;
}

// The controls for a single layer. mode 'basic' = enabled/texture/timing/colour.
// mode 'advanced' adds the emission/motion params (easy sliders) and the life curves.
// The preview and the No-limits/Import toolbar live outside this (top + right column).
function renderLayerControls(d, i, mode) {
  const lay = layerGet(d, i);
  const adv = mode === 'advanced';
  const A = PARTICLE_LAYER_DEFAULTS[i];
  const curMode = partMode(lay.pattern);
  const modeOpts = PART_MODE_ORDER.map(v => `<option value="${v}" ${(lay.pattern || '') === v ? 'selected' : ''}>${t(partMode(v).labelKey)}</option>`).join('');
  const gravLocked = curMode.grav !== null;
  const gravShown = gravLocked ? curMode.grav : lay.accel;

  let html = `
    <div class="toggle-row" style="margin-bottom:14px;">
      <div><div class="toggle-label">${t('particles_enabled')}</div></div>
      ${tristateHTML('f-part-en', lay.enabled)}
    </div>
    <div class="form-group full">
      <label>${t('particles_texture')}</label>
      ${textureFieldHTML('f-part-tex', lay.texture, t('texture_ph'))}
    </div>
    <div class="part-colors-grid">
      <div>
        <div class="toggle-row" style="padding-top:4px;padding-bottom:8px;border-bottom:none;">
          <div><div class="toggle-label">${t('particles_color_start')}</div></div>
          <label class="toggle"><input type="checkbox" class="f-part-col-start-en" ${lay.colStartEn ? 'checked' : ''} onchange="toggleColorEnable(this,'partColStartFields');gateColorEnd(this)"><span class="toggle-track"></span></label>
        </div>
        <div id="partColStartFields" style="${lay.colStartEn ? '' : 'opacity:0.35;pointer-events:none;'}">${colorFieldHTML('f-part-col-start', lay.colStart || '<1.0, 1.0, 1.0>', 'particles_color_hint', ['RGB'])}</div>
      </div>
      <div>
        <div class="toggle-row" style="padding-top:4px;padding-bottom:8px;border-bottom:none;">
          <div><div class="toggle-label">${t('particles_color_end')}</div></div>
          <label class="toggle" id="partColEndToggle" style="${!lay.colStartEn ? 'opacity:0.4;pointer-events:none;' : ''}"><input type="checkbox" class="f-part-col-end-en" ${lay.colEndEn ? 'checked' : ''} ${!lay.colStartEn ? 'disabled' : ''} onchange="toggleColorEnable(this,'partColEndFields')"><span class="toggle-track"></span></label>
        </div>
        <div id="partColEndFields" style="${lay.colEndEn ? '' : 'opacity:0.35;pointer-events:none;'}">${colorFieldHTML('f-part-col-end', lay.colEnd || '<1.0, 1.0, 1.0>', 'particles_color_hint', ['RGB'])}</div>
      </div>
    </div>
    <div class="part-timing-row">
      <div class="form-group"><label>${t('particles_duration')}</label><input type="number" class="f-part-dur" value="${lay.duration ?? ''}" placeholder="${A.duration}" step="1" min="0"/></div>
      ${adv
        ? `<div class="form-group"><label>${t('part_rate')}</label><input type="number" class="f-part-rate" value="${lay.rate ?? ''}" placeholder="${A.rate}" step="0.05" min="0"/></div>
           <div class="form-group"><label>${t('part_life')}</label><input type="number" class="f-part-life" value="${lay.life ?? ''}" placeholder="${A.life}" step="0.5" min="0"/></div>`
        : `<div class="form-group"><label>${t('part_pattern')}</label><select class="f-part-pattern" onchange="onModeChange()">${modeOpts}</select></div>`}
    </div>`;

  if (adv) {
    html += `
    <div class="form-group part-mode-field"><label>${t('part_pattern')}</label><select class="f-part-pattern" onchange="onModeChange()">${modeOpts}</select></div>
    <div class="adv-motion-grid">
      <div>${advRadiusHTML(lay.radius ?? A.radius, A.radius)}</div>
      ${nwyAdvRow('accel', 'f-part-accel', 'part_gravity', 'part_grav_hint', gravShown, 0, -5, 5, 0.5, gravLocked)}
      ${nwyAdvRow('count', 'f-part-count', 'part_count', 'part_count_hint', lay.count, A.count, 1, 50, 1, false)}
      ${nwyAdvRow('speed', 'f-part-speed', 'part_speed', 'part_speed_hint', lay.speedMax, A.speed, 0, 3, 0.1, false)}
    </div>
    <p class="editor-hint editor-hint-bare" style="margin:16px 0 10px;"><i class="fa-solid fa-circle-info"></i>&nbsp;${t('adv_intro')}</p>
    <div class="adv-grid">
      <div>${advPairHTML('size',  'adv_size',  'adv_size_hint',  'adv_size_help',  'f-part-size-start',  'f-part-size-end',  lay.sizeS ?? A.size_start, lay.sizeE ?? A.size_end, A.size_start, A.size_end, 0, 2.0, 0.05)}</div>
      <div>${advPairHTML('alpha', 'adv_alpha', 'adv_alpha_hint', 'adv_alpha_help', 'f-part-alpha-start', 'f-part-alpha-end', lay.alphaS ?? A.alpha_start, lay.alphaE ?? A.alpha_end, A.alpha_start, A.alpha_end, 0, 1.0, 0.05)}</div>
      <div>${advPairHTML('glow',  'adv_glow',  'adv_glow_hint2', 'adv_glow_help',  'f-part-glow-start',  'f-part-glow-end',  lay.glowS ?? A.glow_start, lay.glowE ?? A.glow_end, A.glow_start, A.glow_end, 0, 1.0, 0.05)}</div>
    </div>`;
  }
  return html;
}

function layerTabs() {
  let out = '';
  for (let i = 0; i < PART_LAYER_COUNT; i++) {
    out += `<button type="button" class="part-layer-tab${i === activeParticleLayer ? ' active' : ''}" onclick="selectParticleLayer(${i})">${esc(layerName(i))}</button>`;
  }
  return out;
}

function layerAccordion(d) {
  let out = '';
  for (let i = 0; i < PART_LAYER_COUNT; i++) {
    const open = i === activeParticleLayer;
    out += `<div class="part-layer-acc${open ? ' open' : ''}">
      <div class="part-layer-acc-head" onclick="selectParticleLayer(${i})">
        <i class="fa-solid fa-chevron-${open ? 'down' : 'right'} part-layer-acc-chev"></i>
        <span class="part-layer-acc-name">${esc(layerName(i))}</span>
      </div>
      ${open ? `<div class="part-layer-acc-body">${renderLayerControls(d, i, 'basic')}</div>` : ''}
    </div>`;
  }
  return out;
}

function renderParticlesSectionHTML(d) {
  ensureLayers(d);
  const adv = particleView === 'advanced';
  return `
    <div class="section section-wide" id="sec_particles" data-tab="particles">
      <div class="section-header" onclick="toggleSection('sec_particles')">
        <i class="fa-solid fa-wand-magic-sparkles section-icon"></i>
        <span class="section-label">${t('sec_particles')}${sectionHelp('sec_particles_help')}</span>
        <i class="fa-solid fa-chevron-down section-chevron"></i>
      </div>
      <div class="section-body">
        <div class="part-view-bar">
          <div class="part-view-tabs">
            <button type="button" class="part-view-tab ${adv ? '' : 'active'}" onclick="switchParticleView('basic')">${t('part_view_basic')}</button>
            <button type="button" class="part-view-tab ${adv ? 'active' : ''}" onclick="switchParticleView('advanced')">${t('part_view_advanced')}</button>
          </div>
          ${adv ? `<div class="part-adv-toolbar">
            <div class="bp-tool adv-ignore"><span class="bp-tool-label">${t('adv_ignore')}</span><label class="toggle"><input type="checkbox" id="advNoLimits" ${advNoLimits ? 'checked' : ''} onchange="toggleAdvNoLimitsAll(this)"/><span class="toggle-track"></span></label></div>
            <button type="button" class="btn btn-ghost btn-sm adv-import-btn" onclick="openAdvImport()"><i class="fa-solid fa-file-import"></i> ${t('adv_import')}</button>
          </div>` : ''}
        </div>
        ${adv
          ? `<div class="part-layer-tabs">${layerTabs()}</div>
             <div class="part-adv-layout">
               <div class="part-adv-controls">${renderLayerControls(d, activeParticleLayer, 'advanced')}</div>
               <div class="part-adv-side">${advPreviewPanelHTML(d)}</div>
             </div>`
          : `<div class="part-adv-layout">
               <div class="part-adv-controls"><div class="part-layer-accordion">${layerAccordion(d)}</div></div>
               <div class="part-adv-side">${advPreviewPanelHTML(d, false)}</div>
             </div>`}
      </div>
    </div>`;
}

// Only one particle layer is edited at a time, so switching layer or view saves the
// controls currently on screen, then repaints just the Particles section for the new
// layer/view (keeps the rest of the editor and its scroll position intact).
function switchParticleView(view) {
  saveActiveEditor();
  particleView = view;
  refreshParticlesSection();
}
function selectParticleLayer(i) {
  saveActiveEditor();
  activeParticleLayer = Math.max(0, Math.min(PART_LAYER_COUNT - 1, i | 0));
  refreshParticlesSection();
}
function activeEntityData() {
  const ent = activeMode === 'group' ? groups.find(g => g.id === activeId) : outfits.find(o => o.id === activeId);
  return ent ? ent.data : null;
}
function refreshParticlesSection() {
  const d = activeEntityData();
  const old = document.getElementById('sec_particles');
  if (!d || !old) return;
  const tmp = document.createElement('div');
  tmp.innerHTML = renderParticlesSectionHTML(d);
  const neo = tmp.firstElementChild;
  neo.classList.toggle('collapsed', !isSectionOpen('sec_particles'));
  neo.classList.toggle('tab-hidden', activeMainTab !== 'all' && activeMainTab !== 'particles');
  old.replaceWith(neo);
  if (typeof refreshTextureHints === 'function') refreshTextureHints();
  if (typeof initAdvPreviews === 'function') initAdvPreviews();
  observeBpTables();
  saveToStorage();
}

/* ── HOVER ──
   A per-outfit/group avatar hover-height override (-3.000 … 3.000). Gated by an
   on/off toggle so that, like the rest of the cascade, an unset hover is simply
   omitted from the config (the HUD keeps whatever it was). Lives inside the
   Settings panel (see renderSettingsTogglesSectionHTML), not as its own section. */
function hoverFieldHTML(d) {
  const on  = d.hover_enabled ? 'checked' : '';
  const val = (d.hover ?? 1);
  return `
    <div class="hover-setting">
      <div class="toggle-row" style="border-bottom:none;padding-bottom:6px;">
        <div><div class="toggle-label">${t('hover_enabled')}</div><div class="toggle-desc">${t('hover_desc')}</div></div>
        <label class="toggle"><input type="checkbox" class="f-hover-en" ${on} onchange="toggleHoverEnable(this)"><span class="toggle-track"></span></label>
      </div>
      <div id="hoverFields" style="${d.hover_enabled ? '' : 'display:none;'}">
        <div class="hover-control">
          <input type="range" class="f-hover-slider" min="-3" max="3" step="0.001" value="${val}" oninput="onHoverSlider(this)"/>
          <input type="number" class="f-hover" min="-3" max="3" step="0.001" value="${val}" oninput="onHoverNumber(this)" onblur="clampAdv(this,-3,3)"/>
        </div>
        <div class="color-hint">Min: -3.000 · Max: 3.000 · Default: 1.000</div>
      </div>
    </div>`;
}

function toggleHoverEnable(cb) {
  const w = document.getElementById('hoverFields');
  if (!w) return;
  w.style.display = cb.checked ? '' : 'none';
}

function onHoverSlider(el) {
  const num = document.querySelector('.f-hover');
  if (num) num.value = parseFloat(el.value).toFixed(3);
}

function onHoverNumber(el) {
  let v = parseFloat(el.value);
  if (isNaN(v)) return;
  v = Math.max(-3, Math.min(3, v));
  const sl = document.querySelector('.f-hover-slider');
  if (sl) sl.value = v;
}


function renderTitleSectionHTML(d) {
  const wip = `<span class="wip-badge">${t('wip')}</span>`;
  const autoSplit = d.title_mode === 'sequential' && !!d.title_auto_split;
  const segs = (d.title_text || '').split('|');
  return `
    <div class="section" id="sec_title" data-tab="title">
      <div class="section-header" onclick="toggleSection('sec_title')">
        <i class="fa-solid fa-tag section-icon"></i>
        <span class="section-label">${t('sec_title')}${sectionHelp('sec_title_help')}</span>
        <i class="fa-solid fa-chevron-down section-chevron"></i>
      </div>
      <div class="section-body">
        <div class="toggle-row" style="margin-bottom:14px;">
          <div><div class="toggle-label">${t('title_enabled')}</div></div>
          ${tristateHTML('f-title-en', d.title_enabled)}
        </div>
        <div class="form-grid">
          <div class="form-group full">
            <div class="title-text-labelrow">
              <label>${t('title_text')}</label>
              <div class="title-seg-controls" id="titleSegControls" style="display:${autoSplit ? '' : 'none'}">
                <button type="button" class="seg-btn" onclick="addTitleSegment()" title="${t('title_seg_add')}"><i class="fa-solid fa-plus"></i></button>
                <button type="button" class="seg-btn" onclick="removeTitleSegment()" title="${t('title_seg_remove')}"><i class="fa-solid fa-minus"></i></button>
              </div>
            </div>
            <textarea class="f-title-txt" id="titleTextArea" placeholder="♥ My title! ♥ (empty = auto)" style="display:${autoSplit ? 'none' : ''}">${esc((d.title_text||'').replace(/\\n/g, '\n'))}</textarea>
            <div class="title-segments" id="titleSegments" style="display:${autoSplit ? '' : 'none'}">${autoSplit ? segs.map(titleSegmentHTML).join('') : ''}</div>
            <details class="tip-box">
              <summary><i class="fa-solid fa-circle-info tip-icon"></i>${t('title_tokens_summary')}</summary>
              <ul>
                <li><code>{avatar}</code> - ${t('token_avatar')}</li>
                <li><code>{outfit}</code> - ${t('token_outfit')}</li>
                <li><code>{range}</code> - ${t('token_range')}</li>
                <li><code>{me}</code> - ${t('token_me')} (<i class="fa-solid fa-egg" style="font-size:10px;opacity:0.7;"></i>)</li>
                <li class="wip-row"><code>{access}</code> - ${t('token_access')} ${wip}</li>
                <li class="wip-row"><code>{toucher}</code> - ${t('token_toucher')} ${wip}</li>
              </ul>
            </details>
          </div>
        </div>
        <div style="margin-top:14px;">
          <div class="toggle-row" style="padding-top:4px;padding-bottom:10px;border-bottom:none;">
            <div><div class="toggle-label">${t('title_color_override')}</div></div>
            <label class="toggle"><input type="checkbox" class="f-title-col-en" ${d.title_color_enabled ? 'checked' : ''} onchange="toggleColorEnable(this,'titleColFields')"><span class="toggle-track"></span></label>
          </div>
          <div id="titleColFields" style="${d.title_color_enabled ? '' : 'opacity:0.35;pointer-events:none;'}">
            <div class="form-grid">
              <div class="form-group">
                <label>${t('title_color')}</label>
                ${colorFieldHTML('f-title-col', d.title_color||'<1.0, 1.0, 1.0>', 'particles_color_hint', [], true)}
              </div>
              <div class="form-group rgb-speed-col">
                ${rgbSpeedSliderHTML('f-title-col', d.title_color||'<1.0, 1.0, 1.0>')}
              </div>
            </div>
          </div>
        </div>
        <label class="title-modes-heading">${t('title_modes_heading')}</label>
        <div class="title-mode-options">
          <label class="title-mode-option">
            <input type="checkbox" class="f-title-mode-seq" ${d.title_mode === 'sequential' ? 'checked' : ''} onchange="setTitleMode(this,'sequential')"/>
            <span>
              <span class="title-mode-option-title">${t('title_mode_sequential')}</span>
              <span class="title-mode-option-desc">${t('title_mode_sequential_desc')}</span>
            </span>
          </label>
          <div class="title-autosplit-row" id="titleAutoSplitRow" style="display:${d.title_mode === 'sequential' ? '' : 'none'}">
            <label class="title-autosplit-label">
              <input type="checkbox" class="f-title-autosplit" ${autoSplit ? 'checked' : ''} onchange="toggleTitleAutoSplit(this)"/>
              <span>
                <span class="title-autosplit-title">${t('title_auto_split')}</span>
                <span class="title-autosplit-desc">${t('title_auto_split_desc')}</span>
              </span>
            </label>
          </div>
          <div class="title-scroll-size-row" id="titleSeqDurationRow" style="display:${d.title_mode === 'sequential' ? '' : 'none'}">
            <div class="title-scroll-field">
              <label>${t('title_seq_duration')}</label>
              <input type="number" class="f-title-seq-duration" min="0.5" max="60" step="0.5" value="${d.title_seq_duration ?? 2}"/>
            </div>
          </div>
          <label class="title-mode-option">
            <input type="checkbox" class="f-title-mode-scroll" ${d.title_mode === 'scroll' ? 'checked' : ''} onchange="setTitleMode(this,'scroll')"/>
            <span>
              <span class="title-mode-option-title">${t('title_mode_scroll')}</span>
              <span class="title-mode-option-desc">${t('title_mode_scroll_desc')}</span>
            </span>
          </label>
        </div>
        <div class="title-scroll-size-row" id="titleScrollSizeRow" style="display:${d.title_mode === 'scroll' ? '' : 'none'}">
          <div class="title-scroll-field">
            <label>${t('title_mode_scroll_size')}</label>
            <input type="number" class="f-title-scroll-size" min="0.1" max="10" step="0.1" value="${d.title_scroll_size ?? 5}"/>
          </div>
          <div class="title-scroll-field">
            <label>${t('title_scroll_length')}</label>
            <input type="number" class="f-title-scroll-length" min="1" max="255" step="1" value="${d.title_scroll_length ?? 5}"/>
          </div>
        </div>
      </div>
    </div>`;
}

/* ── TITLE AUTO-SPLIT (sequential mode) ──
   When on, the sequential title is edited as one field per message (each joined
   by "|" on save) instead of typing the "|" separators by hand. */
function titleSegmentHTML(text) {
  return `<input type="text" class="f-title-seg title-seg-input" value="${esc(text || '')}" placeholder="${t('title_seg_ph')}"/>`;
}

function addTitleSegment() {
  const cont = document.getElementById('titleSegments');
  if (!cont) return;
  cont.insertAdjacentHTML('beforeend', titleSegmentHTML(''));
  const inputs = cont.querySelectorAll('.f-title-seg');
  inputs[inputs.length - 1].focus();
  saveActiveEditor(); saveToStorage();
}

function removeTitleSegment() {
  const cont = document.getElementById('titleSegments');
  if (!cont) return;
  const inputs = cont.querySelectorAll('.f-title-seg');
  if (inputs.length > 1) { inputs[inputs.length - 1].remove(); saveActiveEditor(); saveToStorage(); }
}

function toggleTitleAutoSplit(cb) {
  const ta       = document.getElementById('titleTextArea');
  const cont     = document.getElementById('titleSegments');
  const controls = document.getElementById('titleSegControls');
  if (!ta || !cont) return;
  if (cb.checked) {
    // one field per "|"-separated message
    cont.innerHTML = (ta.value || '').split('|').map(titleSegmentHTML).join('');
    cont.style.display = '';
    ta.style.display = 'none';
    if (controls) controls.style.display = '';
  } else {
    ta.value = [...cont.querySelectorAll('.f-title-seg')].map(i => i.value).join('|');
    cont.style.display = 'none';
    ta.style.display = '';
    if (controls) controls.style.display = 'none';
  }
  saveActiveEditor(); saveToStorage();
}

function renderBiographySectionHTML(d) {
  return `
    <div class="section" id="sec_biography" data-tab="outfit">
      <div class="section-header" onclick="toggleSection('sec_biography')">
        <i class="fa-solid fa-id-card section-icon"></i>
        <span class="section-label">${t('sec_biography')}${sectionHelp('sec_biography_help')}</span>
        <i class="fa-solid fa-chevron-down section-chevron"></i>
      </div>
      <div class="section-body">
        <div class="form-group">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;">
            <label style="margin-bottom:0;">${t('biography_text')}</label>
            <button type="button" class="emoji-open-btn" onclick="openEmojiPicker(event)" title="${esc(t('insert_emoji'))}">
              <i class="fa-regular fa-face-smile"></i>
            </button>
          </div>
          <textarea class="f-bio" placeholder="${t('biography_ph')}" style="min-height:200px;" oninput="updateBioCounter(this)">${esc((d.biography||'').replace(/\\n/g, '\n'))}</textarea>
          <div class="bio-counter-row">
            <div class="toggle-desc" style="margin:0;">${t('biography_desc')}</div>
            <span class="bio-counter" id="bioCounter">${bioByteLen((d.biography||'').replace(/\\n/g,'\n'))} / 1023</span>
          </div>
        </div>
      </div>
    </div>`;
}

/* ── COMMANDS ──
   Chat commands fired when the outfit/group is applied. Stored as a single
   string of "/<channel> <command>" segments joined by ";;" (e.g.
   "/85 on;;/100 state 1"). Edited as one row per command (channel + text).
   Not cumulative across the cascade: an outfit's commands override the group's. */
function parseCommands(str) {
  if (!str || !str.trim()) return [];
  return str.split(';;').map(s => s.trim()).filter(Boolean).map(seg => {
    const m = /^\/(\d+)\s+([\s\S]*)$/.exec(seg);
    if (m) return { channel: m[1], cmd: m[2] };
    const only = /^\/(\d+)\s*$/.exec(seg);
    if (only) return { channel: only[1], cmd: '' };
    return { channel: '', cmd: seg };
  });
}

function commandRowHTML(channel, cmd) {
  return `<div class="cmd-row" ondragover="onCmdDragOver(event,this)">
    <span class="cmd-drag" draggable="true" ondragstart="onCmdDragStart(event,this)" ondragend="onCmdDragEnd()" title="${esc(t('commands_reorder'))}"><i class="fa-solid fa-grip-vertical"></i></span>
    <span class="cmd-chan-wrap"><span class="cmd-slash">/</span><input type="number" class="cmd-chan" min="1" step="1" value="${channel != null ? esc(channel) : ''}" placeholder="85"/></span>
    <input type="text" class="cmd-text" value="${esc(cmd || '')}" placeholder="${esc(t('commands_cmd_ph'))}"/>
    <button type="button" class="cmd-remove" onclick="removeCommandRow(this)" title="${esc(t('commands_remove'))}"><i class="fa-solid fa-xmark"></i></button>
  </div>`;
}

/* ── Command reordering (drag the grip handle) ──
   Rows reorder live while dragging, then the new DOM order is read back by
   serializeCommands on dragend (same order-from-DOM approach as the tag chips). */
let _cmdDragRow = null;
function onCmdDragStart(e, handle) {
  _cmdDragRow = handle.closest('.cmd-row');
  e.dataTransfer.effectAllowed = 'move';
  try { e.dataTransfer.setData('text/plain', ''); } catch (x) {}
  setTimeout(() => { if (_cmdDragRow) _cmdDragRow.classList.add('cmd-dragging'); }, 0);
}
function onCmdDragOver(e, row) {
  if (!_cmdDragRow || row === _cmdDragRow) return;
  e.preventDefault();
  const rect = row.getBoundingClientRect();
  const after = (e.clientY - rect.top) > rect.height / 2;
  row.parentElement.insertBefore(_cmdDragRow, after ? row.nextSibling : row);
}
function onCmdDragEnd() {
  if (_cmdDragRow) _cmdDragRow.classList.remove('cmd-dragging');
  _cmdDragRow = null;
  saveActiveEditor(); saveToStorage();
}

function renderCommandsSectionHTML(d) {
  const rows = parseCommands(d.commands);
  return `
    <div class="section" id="sec_commands" data-tab="settings">
      <div class="section-header" onclick="toggleSection('sec_commands')">
        <i class="fa-solid fa-terminal section-icon"></i>
        <span class="section-label">${t('sec_commands')}${sectionHelp('sec_commands_help')}</span>
        <i class="fa-solid fa-chevron-down section-chevron"></i>
      </div>
      <div class="section-body">
        <p class="editor-hint editor-hint-bare"><i class="fa-solid fa-circle-info"></i>&nbsp;${t('commands_hint')}</p>
        <div class="cmd-list" id="cmdList">${rows.map(r => commandRowHTML(r.channel, r.cmd)).join('')}</div>
        <button type="button" class="btn btn-ghost btn-sm cmd-add-btn" onclick="addCommandRow()">
          <i class="fa-solid fa-plus"></i> ${t('commands_add')}
        </button>
      </div>
    </div>`;
}

function addCommandRow() {
  const list = document.getElementById('cmdList');
  if (!list) return;
  list.insertAdjacentHTML('beforeend', commandRowHTML('', ''));
  const rows = list.querySelectorAll('.cmd-row');
  const chan = rows[rows.length - 1] && rows[rows.length - 1].querySelector('.cmd-chan');
  if (chan) chan.focus();
  saveActiveEditor(); saveToStorage();
}

function removeCommandRow(btn) {
  const row = btn.closest('.cmd-row');
  if (row) row.remove();
  saveActiveEditor(); saveToStorage();
}

// Read the command rows back into the "/<ch> <cmd>;;…" string. Returns null when
// the section isn't on screen, so saveActiveEditor leaves d.commands untouched.
function serializeCommands() {
  const list = document.getElementById('cmdList');
  if (!list) return null;
  const segs = [];
  list.querySelectorAll('.cmd-row').forEach(row => {
    const chEl  = row.querySelector('.cmd-chan');
    const cmdEl = row.querySelector('.cmd-text');
    const ch  = (chEl  ? chEl.value  : '').trim();
    const cmd = (cmdEl ? cmdEl.value : '').trim();
    if (!ch && !cmd) return;
    segs.push(ch ? ('/' + ch + (cmd ? ' ' + cmd : '')) : cmd);
  });
  return segs.join(';;');
}

/* ══════════════════════════════════════════════════════════════════════
   MAIN TABS  (Outfit / Title / Animations / Particles / Settings / All)
   A purely visual layer on top of the existing section boxes: every tab-able
   box already carries a data-tab attribute (set where it's rendered above).
   Switching tabs never re-renders or unmounts anything - it only toggles a
   .tab-hidden class - so saveActiveEditor (which reads every f-* field from
   the DOM regardless of which tab is open) keeps working unmodified.
   ══════════════════════════════════════════════════════════════════════ */
const MAIN_TABS = [
  ['all',        'tab_all'],
  ['outfit',     'tab_outfit'],
  ['title',      'tab_title'],
  ['animations', 'tab_animations'],
  ['particles',  'tab_particles'],
  ['settings',   'tab_settings'],
];
function mainTabsHTML() {
  return `<div class="main-tabs" id="mainTabs">${MAIN_TABS.map(([key, labelKey]) =>
    `<button type="button" class="main-tab${activeMainTab === key ? ' active' : ''}" data-tab-btn="${key}" onclick="switchMainTab('${key}')">${t(labelKey)}</button>`
  ).join('')}</div>`;
}
function switchMainTab(tabKey) {
  activeMainTab = tabKey;
  const ec = document.getElementById('editorContainer');
  const editor = ec && ec.querySelector('.outfit-editor');
  if (!editor) return;
  editor.dataset.activeTab = tabKey;
  editor.querySelectorAll('[data-tab]').forEach(el => {
    const tabs = el.dataset.tab.split(' ');
    el.classList.toggle('tab-hidden', tabKey !== 'all' && !tabs.includes(tabKey));
  });
  applySectionCollapse(editor);
  const bar = document.getElementById('mainTabs');
  if (bar) bar.querySelectorAll('.main-tab').forEach(b => b.classList.toggle('active', b.dataset.tabBtn === tabKey));
}

/* ══════════════════════════════════════════════════════════════════════
   OUTFIT EDITOR
   ══════════════════════════════════════════════════════════════════════ */

function renderEditor(id) {
  const o = outfits.find(x => x.id === id);
  if (!o) return;
  const d = o.data;
  activeMode = 'outfit';
  activeParticleLayer = 0; particleView = 'basic';
  document.getElementById('emptyState').style.display = 'none';
  const ec = document.getElementById('editorContainer');
  ec.style.display = '';

  ec.innerHTML = `
  <div class="outfit-editor" id="editor_${id}">
    <div class="editor-title-row">
      <div class="editor-title-main">
        <button class="favorite-star-toggle ${o.favorite ? 'active' : ''}" onclick="toggleFavorite('${id}')" title="${t(o.favorite ? 'unmark_favorite' : 'mark_favorite')}">
          <i class="fa-${o.favorite ? 'solid' : 'regular'} fa-star"></i>
        </button>
        <div>
          <div class="editor-title"><span class="editor-title-text">${esc(groupName(o))} / ${esc(o.name)}</span><button type="button" class="name-edit-btn" onclick="openRenameModal('${id}')" title="${esc(t('rename_tooltip'))}"><i class="fa-solid fa-pen"></i></button></div>
          <div class="editor-subtitle" style="font-family:'Share Tech Mono',monospace;font-size:11px;">"${esc(groupName(o))}/${esc(o.name)}"</div>
        </div>
      </div>
      <div class="editor-title-actions">
        <button class="btn btn-ghost btn-sm" onclick="duplicateOutfit('${id}')">
          <i class="fa-solid fa-copy"></i> ${t('btn_duplicate')}
        </button>
        <button class="btn btn-ghost btn-sm" onclick="previewOutfitConfig('${id}')">
          <i class="fa-solid fa-code"></i> ${t('preview_config')}
        </button>
        <button class="btn btn-ghost btn-sm" onclick="openPasteConfigModal('${id}','outfit')">
          <i class="fa-solid fa-paste"></i> ${t('paste_outfit')}
        </button>
        <button class="btn btn-danger btn-sm" onclick="confirmDeleteOutfit('${id}')">
          <i class="fa-solid fa-trash"></i> ${t('btn_delete')}
        </button>
      </div>
    </div>

    ${mainTabsHTML()}

    ${renderOutfitGeneralSectionHTML(d, id, 'outfit', d.tags)}
    ${renderBiographySectionHTML(d)}
    ${renderBodypartNamesSectionHTML(d)}
    ${renderAnimationsSectionHTML(d)}
    ${renderParticlesSectionHTML(d)}
    ${renderTitleSectionHTML(d)}
    ${renderSettingsTogglesSectionHTML(d)}
    ${featureOn('commands') ? renderCommandsSectionHTML(d) : ''}

  </div>`;

  initTagWidget(id, 'outfit');
  switchMainTab(activeMainTab);
  if (typeof refreshTextureHints === 'function') refreshTextureHints();
  if (typeof initAdvPreviews === 'function') initAdvPreviews();
  observeBpTables();
}

/* ══════════════════════════════════════════════════════════════════════
   GROUP EDITOR (GCE)
   Mutually exclusive with the outfit editor above - both render into the
   same #editorContainer, so identical section ids (sec_toggles, etc.)
   are safe to reuse verbatim.
   ══════════════════════════════════════════════════════════════════════ */

function renderGroupEditor(id) {
  const g = groups.find(x => x.id === id);
  if (!g) return;
  const d = g.data;
  activeMode = 'group';
  activeParticleLayer = 0; particleView = 'basic';
  document.getElementById('emptyState').style.display = 'none';
  const ec = document.getElementById('editorContainer');
  ec.style.display = '';

  const outfitCount = outfits.filter(o => o.groupId === id).length;

  ec.innerHTML = `
  <div class="outfit-editor" id="group_editor_${id}">
    <div class="editor-title-row">
      <div class="editor-title-main">
        <div>
          <div class="editor-title"><span class="editor-title-text"><i class="fa-solid fa-users" style="font-size:14px;margin-right:6px;"></i>${esc(g.name)}</span><button type="button" class="name-edit-btn" onclick="openRenameGroupModal('${id}')" title="${esc(t('rename_tooltip'))}"><i class="fa-solid fa-pen"></i></button></div>
          <div class="editor-subtitle" style="font-family:'Share Tech Mono',monospace;font-size:11px;">${t('group_editor_subtitle').replace('{n}', outfitCount)}</div>
        </div>
      </div>
      <div class="editor-title-actions">
        <button class="btn btn-ghost btn-sm" onclick="previewGroupConfig('${id}')">
          <i class="fa-solid fa-code"></i> ${t('preview_config')}
        </button>
        <button class="btn btn-ghost btn-sm" onclick="openPasteConfigModal('${id}','group')">
          <i class="fa-solid fa-paste"></i> ${t('paste_outfit')}
        </button>
        <button class="btn btn-danger btn-sm" onclick="confirmDeleteGroup('${id}')">
          <i class="fa-solid fa-trash"></i> ${t('btn_delete_group')}
        </button>
      </div>
    </div>
    <p class="editor-hint editor-hint-bare" style="margin-bottom:16px;">
      <i class="fa-solid fa-circle-info"></i>&nbsp;${t('group_cascade_hint')}
    </p>

    ${mainTabsHTML()}

    ${renderOutfitGeneralSectionHTML(d, id, 'group', g.groupTags)}
    ${renderBiographySectionHTML(d)}
    ${renderBodypartNamesSectionHTML(d)}
    ${renderAnimationsSectionHTML(d)}
    ${renderParticlesSectionHTML(d)}
    ${renderTitleSectionHTML(d)}
    ${renderSettingsTogglesSectionHTML(d)}
    ${featureOn('commands') ? renderCommandsSectionHTML(d) : ''}

  </div>`;

  initTagWidget(id, 'group');
  switchMainTab(activeMainTab);
  if (typeof refreshTextureHints === 'function') refreshTextureHints();
  if (typeof initAdvPreviews === 'function') initAdvPreviews();
  observeBpTables();
}

function updatePartEnabled(part) {
  const val = cls => {
    const el = document.querySelector(`.${cls}[data-part="${part}"]`);
    return el?.dataset.none === '1' ? ANIM_NONE : (el?.value || '').trim();
  };
  const setDot = (scope, on) =>
    document.querySelector(`.bp-status-dot[data-part="${part}"][data-scope="${scope}"]`)?.classList.toggle('on', on);
  setDot('names', !!(val('bp-normal') || val('bp-underwear')));
  setDot('anims', !!(val('bp-wear-anim') || val('bp-wear-time') || val('bp-rem-anim') || val('bp-rem-time')));
}

/* ── BODY-PART TABLE: TABLE OR CARDS ──
   Each body-part table turns into stacked tap-to-expand cards when the room it
   actually gets (not the window) is too narrow for its columns. The sidebar,
   the time columns and the window all change that room, so a ResizeObserver
   watches the tables themselves. */
const BP_CARDS_BELOW = { names: 560, anims: 640, animsTimes: 840 };
function bpTableCardsLimit(wrap) {
  const sec = wrap.closest('.section');
  if (!sec || !sec.classList.contains('anim-section')) return BP_CARDS_BELOW.names;
  return sec.classList.contains('anim-hide-times') ? BP_CARDS_BELOW.anims : BP_CARDS_BELOW.animsTimes;
}
function fitBpTable(wrap) {
  const w = wrap.clientWidth;
  if (!w) return;   // hidden (other tab or folded section): decide once it shows
  const cards = w < bpTableCardsLimit(wrap);
  wrap.classList.toggle('bp-cards', cards);
  placeAnimSides(wrap, cards);
}
// The L / R / Both selector sits next to the part name in the table, and inside
// the opened card (its own cell) in the cards layout, never on the card header.
function placeAnimSides(wrap, cards) {
  wrap.querySelectorAll('tr.bp-row').forEach(row => {
    const side = row.querySelector('.anim-side');
    if (!side) return;
    const home = cards ? row.querySelector('td.bp-col-side')
                       : row.querySelector('.bp-col-head .bodypart-row-toggle');
    if (!home || side.parentElement === home) return;
    if (cards) home.appendChild(side);
    else home.insertBefore(side, home.querySelector('.bp-row-chevron'));
  });
}
const _bpTableRO = typeof ResizeObserver === 'function'
  ? new ResizeObserver(entries => entries.forEach(e => fitBpTable(e.target))) : null;
function observeBpTables() {
  const wraps = document.querySelectorAll('.bp-table-wrap');
  wraps.forEach(fitBpTable);
  if (!_bpTableRO) return;
  _bpTableRO.disconnect();
  wraps.forEach(w => _bpTableRO.observe(w));
}

// Expands/collapses a body-part row into a card on the mobile layout (bodyparts
// table becomes block-stacked there - see the @media rules in app.css). A no-op
// on wider layouts where the table stays a normal table and the class has no effect.
function toggleBpRow(cell) {
  cell.closest('.bp-row')?.classList.toggle('bp-row-open');
}

/* ── BODY-PART NAME COMBOBOX ──
   A small custom dropdown of the layer names already used for this part/slot
   (collected across every outfit and group). Unlike a native datalist it opens
   ONLY from the arrow (or ArrowDown), never on plain focus/click, and sits exactly
   under the field. The field stays free-text - picking a name just fills it in.
   One shared floating menu is reused for all fields. */
let _bpComboInput = null;
let _bpComboOnPick = null;   // set by a combo whose items need more than "fill the field"
function bpComboMenuEl() {
  let menu = document.getElementById('bpComboMenu');
  if (menu) return menu;
  menu = document.createElement('div');
  menu.id = 'bpComboMenu';
  menu.className = 'bp-combo-menu';
  document.body.appendChild(menu);
  menu.addEventListener('mousedown', e => {
    const item = e.target.closest('.bp-combo-item');
    if (!item || !_bpComboInput) return;
    e.preventDefault();
    const value = item.dataset.value ?? item.textContent;
    if (_bpComboOnPick) _bpComboOnPick(value);
    else {
      _bpComboInput.value = value;
      const p = _bpComboInput.dataset.part;
      if (p) updatePartEnabled(p);
    }
    saveActiveEditor(); saveToStorage();
    closeBpCombo();
  });
  return menu;
}
// Opens the shared menu under `input` with `html`. A second click on the same
// field's arrow closes it instead (toggle). Returns false when it closed.
function showBpComboMenu(input, html, onPick) {
  const menu = bpComboMenuEl();
  if (menu.style.display === 'block' && _bpComboInput === input) { closeBpCombo(); return false; }
  menu.innerHTML = html;
  _bpComboInput = input;
  _bpComboOnPick = onPick || null;
  const r = input.getBoundingClientRect();
  menu.style.left = r.left + 'px';
  menu.style.top  = (r.bottom + 2) + 'px';
  menu.style.minWidth = r.width + 'px';
  menu.style.display = 'block';
  return true;
}
function openBpCombo(anchorEl, part, slot) {
  const field = anchorEl.closest('.bp-combo');
  const input = field ? field.querySelector('input') : null;
  if (!input) return;
  const map = collectLayerNames();
  const set = map[part] ? map[part][slot] : null;
  const names = set ? [...set].sort((a, b) => a.localeCompare(b)) : [];
  showBpComboMenu(input, names.length
    ? names.map(n => `<div class="bp-combo-item" data-value="${esc(n)}">${esc(n)}</div>`).join('')
    : `<div class="bp-combo-empty">${esc(t('bp_combo_empty'))}</div>`);
}

/* ── PRESET ANIMATION COMBOBOX ──
   Lists the HUD's preset animations made for this field's body part. Picking one fills the name and its
   time, and (with "auto-pick the matching animation" on) the opposite field too:
   wear_hat also sets remove_hat. Garments with sides keep the side already chosen
   in the row, else start on _both. */
const ANIM_AUTOPAIR_KEY = 'subbi_anim_autopair_v1' + KEY_SUFFIX;
function animAutoPair() {
  try { return localStorage.getItem(ANIM_AUTOPAIR_KEY) !== '0'; } catch (e) { return true; }
}
function setAnimAutoPair(on) {
  try { localStorage.setItem(ANIM_AUTOPAIR_KEY, on ? '1' : '0'); } catch (e) {}
  document.querySelectorAll('.f-anim-autopair').forEach(cb => { cb.checked = !!on; });
}
// Wear/remove time columns: hidden by default (picking an animation fills its
// time anyway). An editor preference like auto-pair, not saved in the outfit.
const ANIM_SHOWTIMES_KEY = 'subbi_anim_showtimes_v1' + KEY_SUFFIX;
function animShowTimes() {
  try { return localStorage.getItem(ANIM_SHOWTIMES_KEY) === '1'; } catch (e) { return false; }
}
function setAnimShowTimes(on) {
  try { localStorage.setItem(ANIM_SHOWTIMES_KEY, on ? '1' : '0'); } catch (e) {}
  document.querySelectorAll('.f-anim-showtimes').forEach(cb => { cb.checked = !!on; });
  document.querySelectorAll('.anim-section').forEach(s => s.classList.toggle('anim-hide-times', !on));
  document.querySelectorAll('.anim-section .bp-table-wrap').forEach(fitBpTable);
}
const ANIM_FIELD_CLS = { wear: 'bp-wear-anim', remove: 'bp-rem-anim' };
const ANIM_TIME_CLS  = { wear: 'bp-wear-time', remove: 'bp-rem-time' };
const animInput = (part, kind) => document.querySelector(`.${ANIM_FIELD_CLS[kind]}[data-part="${part}"]`);
const animTimeInput = (part, kind) => document.querySelector(`.${ANIM_TIME_CLS[kind]}[data-part="${part}"]`);

function openAnimCombo(anchorEl, part, kind) {
  const input = anchorEl.closest('.bp-combo')?.querySelector('input');
  if (!input) return;
  const cur = animParse(input.value);
  const item = preset => {
    const name = `${kind}_${preset.g}`;
    const time = preset.sides
      ? `${animPresetTime(kind, preset, 'left').toFixed(1)}s / ${animPresetTime(kind, preset, 'both').toFixed(1)}s`
      : `${animPresetTime(kind, preset).toFixed(1)}s`;
    const active = cur && cur.preset === preset ? ' active' : '';
    return `<div class="bp-combo-item anim-item${active}" data-value="${esc(preset.g)}">
      <span class="anim-item-name">${esc(name)}${preset.sides ? `<span class="anim-item-sides">${t('anim_side_left')}/${t('anim_side_right')}/${t('anim_side_both')}</span>` : ''}</span>
      <span class="anim-item-time">${time}</span>
    </div>`;
  };
  const own = ANIM_PRESETS.filter(x => x.part === part);
  const none = input.dataset.none === '1';
  const html =
    `<div class="bp-combo-item anim-special" data-value="${ANIM_CUSTOM}"><i class="fa-solid fa-pen"></i>${esc(t('anim_opt_custom'))}</div>` +
    `<div class="bp-combo-item anim-special${none ? ' active' : ''}" data-value="${ANIM_NONE}"><i class="fa-solid fa-ban"></i>${esc(t('anim_opt_none'))}</div>` +
    `<div class="bp-combo-sep"></div>` +
    (own.length ? own.map(item).join('') : `<div class="bp-combo-empty">${esc(t('anim_combo_empty'))}</div>`);
  showBpComboMenu(input, html, g => {
    if (g === ANIM_CUSTOM) {
      setAnimNone(input, false);
      input.value = '';
      refreshAnimSide(part);
      updatePartEnabled(part);
      setTimeout(() => input.focus(), 0);
      return;
    }
    if (g === ANIM_NONE) {
      setAnimNone(input, true);
      refreshAnimSide(part);
      updatePartEnabled(part);
      return;
    }
    const preset = ANIM_PRESETS.find(x => x.g === g);
    if (preset) applyAnimPreset(part, kind, preset, animRowSide(part, kind, preset), true);
  });
}

// Menu value for "Custom": just empties the field so the user can type their own.
const ANIM_CUSTOM = '__custom__';
// Locks a field as "No anim" (empty, placeholder "no anim", disabled) or unlocks it.
function setAnimNone(input, on) {
  input.dataset.none = on ? '1' : '';
  input.disabled = !!on;
  if (on) input.value = '';
  input.placeholder = on ? t('anim_none_ph') : (input.dataset.ph || '');
  input.closest('.anim-combo')?.classList.toggle('anim-none', !!on);
}

// The side to use when picking a garment with sides: the one already in this
// field, else the one in the opposite field, else _both.
function animRowSide(part, kind, preset) {
  if (!preset.sides) return '';
  for (const k of [kind, kind === 'wear' ? 'remove' : 'wear']) {
    const a = animParse(animInput(part, k)?.value);
    if (a && a.preset.sides) return a.side;
  }
  return 'both';
}

// Fills one field with a preset (name + time). `pair`: also fill the opposite
// field when auto-pair is on.
function applyAnimPreset(part, kind, preset, side, pair) {
  const set = (k) => {
    const input = animInput(part, k), time = animTimeInput(part, k);
    if (input) { setAnimNone(input, false); input.value = animPresetName(k, preset, side); }
    if (time) time.value = animPresetTime(k, preset, side).toFixed(1);
  };
  set(kind);
  if (pair && animAutoPair()) set(kind === 'wear' ? 'remove' : 'wear');
  refreshAnimSide(part);
  updatePartEnabled(part);
}

// Side selector click: switch every field of the row that holds a garment with
// sides (wear and/or remove) to that side, with its time.
function setAnimSide(part, side) {
  ['wear', 'remove'].forEach(kind => {
    const a = animParse(animInput(part, kind)?.value);
    if (a && a.preset.sides) applyAnimPreset(part, kind, a.preset, side, false);
  });
  saveActiveEditor(); saveToStorage();
}

// Shows/hides a row's side selector to match what its fields hold.
function refreshAnimSide(part) {
  const box = document.querySelector(`.anim-side[data-part="${part}"]`);
  if (!box) return;
  const cur = animRowSideState(animInput(part, 'wear')?.value, animInput(part, 'remove')?.value);
  box.hidden = !cur;
  box.querySelectorAll('.anim-side-btn').forEach(b => b.classList.toggle('active', b.dataset.side === cur));
}
function closeBpCombo() {
  const menu = document.getElementById('bpComboMenu');
  if (menu) menu.style.display = 'none';
  _bpComboInput = null;
  _bpComboOnPick = null;
}

// Sections start folded in the All tab (an overview) and open in every other tab.
// Whatever the user folds or opens is remembered separately for each of the two
// cases, so it survives switching outfits, tabs and re-renders.
function sectionScope() { return activeMainTab === 'all' ? 'all' : 'tab'; }
function isSectionOpen(id) {
  const scope = sectionScope();
  return sectionOpen[scope][id] ?? (scope === 'tab');
}

function toggleSection(id) {
  const collapsed = document.getElementById(id).classList.toggle('collapsed');
  sectionOpen[sectionScope()][id] = !collapsed;
}

function applySectionCollapse(editor) {
  editor.querySelectorAll(':scope > .section').forEach(s => s.classList.toggle('collapsed', !isSectionOpen(s.id)));
}

function gateColorEnd(startCb) {
  const endToggle = document.getElementById('partColEndToggle');
  const endCb     = document.querySelector('.f-part-col-end-en');
  if (!endToggle || !endCb) return;
  endToggle.style.opacity       = startCb.checked ? '' : '0.4';
  endToggle.style.pointerEvents = startCb.checked ? '' : 'none';
  endCb.disabled = !startCb.checked;
  if (!startCb.checked && endCb.checked) {
    endCb.checked = false;
    toggleColorEnable(endCb, 'partColEndFields');
  }
}

function clampAdv(el, min, max) {
  const v = parseFloat(el.value);
  if (isNaN(v) || el.value.trim() === '') return;
  if (v < min) el.value = min;
  else if (v > max) el.value = max;
}

function toggleColorEnable(cb, wrapperId) {
  const w = document.getElementById(wrapperId);
  if (!w) return;
  w.style.opacity = cb.checked ? '1' : '0.35';
  w.style.pointerEvents = cb.checked ? '' : 'none';
  // When turning the color off, collapse any open preset dropdown so it doesn't
  // stay hanging open under the now-dimmed control.
  if (!cb.checked) {
    w.querySelectorAll('.color-field').forEach(field => {
      const list = field.querySelector('.color-preset-list');
      if (list && list.style.display !== 'none') closeColorPresetMenu(field);
    });
  }
}

/* ── TAG WIDGET ──
   Shared by outfit tags (kind:'outfit', bound to an outfit's d.tags - part
   of the cascade) and group tags (kind:'group', bound to a group's
   top-level groupTags field - a separate, non-cascading category). Same
   visual chips/drag/color-picker either way; only the backing data, the
   gender auto-chip and the cross-item suggestion pool differ. */
function initTagWidget(entityId, kind) {
  kind = kind || 'outfit';
  const wrap   = document.getElementById(`tagWrap_${entityId}`);
  const hidden = document.getElementById(`tagHidden_${entityId}`);
  const input  = document.getElementById(`tagInput_${entityId}`);
  const acEl   = document.getElementById(`tagAc_${entityId}`);
  const addBtn = document.getElementById(`tagAddBtn_${entityId}`);
  if (!wrap || !hidden || !input || !acEl) return;

  const TAG_PALETTE = ['#e8197a','#e86019','#e8c819','#6de819','#19d4e8','#1965e8','#8c19e8','#e819c8','#19e888','#e84040','#8899cc','#19e8b8','#e89c19','#8c8c19',''];

  let acHighlighted = -1;
  let chipDragSrc   = null;

  function getEntity() { return kind === 'group' ? groups.find(x => x.id === entityId) : outfits.find(x => x.id === entityId); }

  function tagsPool() {
    return kind === 'group'
      ? groups.filter(x => x.id !== entityId).map(x => x.groupTags || '')
      : outfits.map(x => x.data.tags || '');
  }

  function getTags() {
    const v = hidden.value.trim();
    return v ? v.split(/\s+/) : [];
  }

  function commit(tags) {
    hidden.value = tags.join(' ');
    renderChips();
    saveActiveEditor();
  }

  function renderChips() {
    wrap.querySelectorAll('.tag-chip').forEach(c => c.remove());
    const tags = getTags();
    const frag = document.createDocumentFragment();

    if (kind === 'outfit') {
      // Auto chip for gender - read from DOM for real-time updates
      const gSel = document.querySelector('.f-gender');
      const o = getEntity();
      const g = (gSel ? gSel.value : null) || (o && o.data.gender);
      if (g && g !== 'Auto') {
        const gChip = document.createElement('span');
        gChip.className = 'tag-chip tag-chip-auto';
        gChip.title = 'Auto-tag from gender setting';
        gChip.innerHTML = `<span class="tag-chip-label">${esc(g.toLowerCase())}</span>`;
        frag.appendChild(gChip);
      }
    }

    tags.forEach(tag => {
      const color = tagColors[tag] || '';
      const chip  = document.createElement('span');
      chip.className   = 'tag-chip';
      chip.dataset.tag = tag;
      if (color) chip.style.cssText = `border-color:${color};color:${color};background:${color}22;`;
      chip.innerHTML = `<span class="tag-chip-label">${esc(tag)}</span><button class="tag-chip-x" data-tag="${esc(tag)}" tabindex="-1" type="button">×</button>`;

      chip.draggable = true;
      chip.addEventListener('dragstart', e => {
        chipDragSrc = tag;
        e.dataTransfer.effectAllowed = 'move';
        setTimeout(() => chip.classList.add('chip-dragging'), 0);
      });
      chip.addEventListener('dragover',  e => { e.preventDefault(); chip.classList.add('chip-drag-over'); });
      chip.addEventListener('dragleave', ()  => chip.classList.remove('chip-drag-over'));
      chip.addEventListener('drop', e => {
        e.preventDefault(); e.stopPropagation();
        chip.classList.remove('chip-drag-over');
        if (!chipDragSrc || chipDragSrc === tag) return;
        const t2 = getTags();
        const si = t2.indexOf(chipDragSrc), ti = t2.indexOf(tag);
        if (si === -1 || ti === -1) return;
        t2.splice(si, 1); t2.splice(ti, 0, chipDragSrc);
        commit(t2);
      });
      chip.addEventListener('dragend', () => { chip.classList.remove('chip-dragging'); chipDragSrc = null; });
      chip.addEventListener('click', e => {
        if (e.target.closest('.tag-chip-x')) return;
        openColorPicker(tag, chip);
      });
      frag.appendChild(chip);
    });
    wrap.insertBefore(frag, input);
    input.placeholder = tags.length ? '' : t('tags_ph');
  }

  function openColorPicker(tag, chipEl) {
    let picker = document.getElementById('_tagColorPicker');
    if (!picker) {
      picker = document.createElement('div');
      picker.id = '_tagColorPicker';
      picker.className = 'tag-color-picker';
    }
    const curColor = tagColors[tag] || '';
    picker.innerHTML = `
      <div class="tcp-rename-row">
        <i class="fa-solid fa-pen tcp-rename-icon"></i>
        <input type="text" class="tcp-rename-input" value="${esc(tag)}" maxlength="24" spellcheck="false" autocomplete="off">
      </div>
      ${TAG_PALETTE.map(c =>
        `<button class="tcp-swatch${c === curColor ? ' tcp-active' : ''}${c ? '' : ' tcp-reset'}" data-color="${esc(c)}" style="${c ? 'background:' + c : ''}" title="${c || 'Remove color'}"></button>`
      ).join('')}
    `;
    const scrollEl = document.getElementById('mainPanel');
    if (picker.parentElement !== scrollEl) scrollEl.appendChild(picker);
    const panelRect = scrollEl.getBoundingClientRect();
    const rect = chipEl.getBoundingClientRect();
    picker.style.top  = (rect.bottom - panelRect.top + scrollEl.scrollTop + 4) + 'px';
    picker.style.left = Math.min(rect.left - panelRect.left, panelRect.width - 184) + 'px';
    picker.style.display = 'flex';

    const renameInput = picker.querySelector('.tcp-rename-input');
    function commitRename() {
      const newTag = normalize(renameInput.value);
      if (!newTag || newTag === tag) { renameInput.value = tag; return; }
      renameTagGlobally(tag, newTag);
      const entity = getEntity();
      hidden.value = kind === 'group' ? (entity.groupTags || '') : (entity.data.tags || '');
      renderChips();
      renderSidebar();
      notify(t('tag_renamed'));
      picker.style.display = 'none';
    }
    renameInput.addEventListener('keydown', e => {
      if (e.key === 'Enter') { e.preventDefault(); commitRename(); }
      else if (e.key === 'Escape') { e.preventDefault(); renameInput.value = tag; renameInput.blur(); }
    });

    picker.onmousedown = e => {
      if (e.target.closest('.tcp-rename-input')) return;
      e.preventDefault();
      const btn = e.target.closest('.tcp-swatch');
      if (!btn) return;
      const col = btn.dataset.color;
      if (col) tagColors[tag] = col; else delete tagColors[tag];
      saveTagColors();
      picker.style.display = 'none';
      renderChips();
      renderSidebar();
    };
    function closeOnClick(ev) {
      if (!picker.contains(ev.target)) {
        picker.style.display = 'none';
        document.removeEventListener('mousedown', closeOnClick);
      }
    }
    setTimeout(() => document.addEventListener('mousedown', closeOnClick), 0);
  }

  function openAllTagsMenu(btnEl) {
    let menu = document.getElementById('_tagAllMenu');
    if (!menu) {
      menu = document.createElement('div');
      menu.id = '_tagAllMenu';
      menu.className = 'tag-all-menu';
      document.body.appendChild(menu);
    }
    const current = new Set(getTags());
    const counts  = new Map();
    tagsPool().forEach(tagsStr => {
      tagsStr.trim().split(/\s+/).filter(Boolean).forEach(tag => {
        if (!current.has(tag)) counts.set(tag, (counts.get(tag) || 0) + 1);
      });
    });
    const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    menu.innerHTML = sorted.length
      ? sorted.map(([tag]) => {
          const col = tagColors[tag] || '';
          const s = col ? ` style="border-color:${col};color:${col}"` : '';
          return `<button class="tag-all-item"${s} data-tag="${esc(tag)}">${esc(tag)}</button>`;
        }).join('')
      : `<span class="tag-all-empty">${t('tags_all_empty')}</span>`;
    const scrollEl = document.getElementById('mainPanel');
    if (menu.parentElement !== scrollEl) scrollEl.appendChild(menu);

    const panelRect = scrollEl.getBoundingClientRect();
    const btnRect   = btnEl.getBoundingClientRect();
    menu.style.top  = (btnRect.bottom - panelRect.top + scrollEl.scrollTop + 4) + 'px';
    menu.style.left = Math.min(btnRect.right - panelRect.left - 4, panelRect.width - 224) + 'px';
    menu.style.display = 'flex';

    menu.onmousedown = e => {
      e.preventDefault();
      const btn = e.target.closest('.tag-all-item');
      if (!btn) return;
      addTag(btn.dataset.tag);
      btn.remove();
      if (!menu.children.length) menu.style.display = 'none';
    };
    function closeMenu(ev) {
      if (!menu.contains(ev.target) && ev.target !== btnEl) {
        menu.style.display = 'none';
        document.removeEventListener('mousedown', closeMenu);
      }
    }
    setTimeout(() => document.addEventListener('mousedown', closeMenu), 0);
  }

  function normalize(raw) {
    return raw.toLowerCase().trim().replace(/[^a-z0-9\-]/g, '').slice(0, 24);
  }

  function addTag(raw) {
    const tag = normalize(raw);
    if (!tag) return;
    const tags = getTags();
    if (tags.includes(tag)) return;
    commit([...tags, tag]);
  }

  function removeTag(tag) {
    commit(getTags().filter(x => x !== tag));
  }

  function collectSuggestions(query) {
    const q = query.toLowerCase();
    const current = new Set(getTags());
    const all = new Set();
    tagsPool().forEach(tagsStr => {
      tagsStr.trim().split(/\s+/).filter(Boolean).forEach(tag => {
        if (!current.has(tag) && tag.startsWith(q)) all.add(tag);
      });
    });
    return [...all].sort().slice(0, 8);
  }

  function openAc(query) {
    if (!query) { closeAc(); return; }
    const suggestions = collectSuggestions(query);
    if (!suggestions.length) { closeAc(); return; }
    acHighlighted = -1;
    acEl.innerHTML = suggestions.map(tag =>
      `<div class="tag-ac-item" data-tag="${esc(tag)}">${esc(tag)}</div>`
    ).join('');
    const r = input.getBoundingClientRect();
    acEl.style.top   = (r.bottom + 2) + 'px';
    acEl.style.left  = r.left + 'px';
    acEl.style.width = r.width + 'px';
    acEl.style.display = '';
  }

  function closeAc() {
    acEl.style.display = 'none';
    acEl.innerHTML = '';
    acHighlighted = -1;
  }

  function acSetHighlight(idx) {
    const items = acEl.querySelectorAll('.tag-ac-item');
    acHighlighted = Math.max(-1, Math.min(idx, items.length - 1));
    items.forEach((el, i) => el.classList.toggle('active', i === acHighlighted));
  }

  function acPickCurrent() {
    if (acHighlighted < 0) return null;
    const items = acEl.querySelectorAll('.tag-ac-item');
    return items[acHighlighted] ? items[acHighlighted].dataset.tag : null;
  }

  input.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); acSetHighlight(acHighlighted + 1); return; }
    if (e.key === 'ArrowUp')   { e.preventDefault(); acSetHighlight(acHighlighted - 1); return; }
    if (e.key === 'Escape') { closeAc(); return; }
    if (e.key === 'Enter' || e.key === ',' || e.key === ';') {
      const picked = acPickCurrent();
      if (picked) { e.preventDefault(); addTag(picked); input.value = ''; closeAc(); return; }
      if (input.value.trim()) { e.preventDefault(); addTag(input.value); input.value = ''; closeAc(); return; }
    }
    if (e.key === 'Tab') {
      const picked = acPickCurrent();
      if (picked) { e.preventDefault(); addTag(picked); input.value = ''; closeAc(); return; }
      const q = input.value.trim();
      if (q) {
        e.preventDefault();
        const suggs = collectSuggestions(q);
        addTag(suggs.length === 1 ? suggs[0] : q);
        input.value = ''; closeAc();
      }
      return;
    }
    if (e.key === 'Backspace' && input.value === '') {
      const tags = getTags();
      if (tags.length) removeTag(tags[tags.length - 1]);
    }
  });

  input.addEventListener('input', () => openAc(input.value.trim()));

  input.addEventListener('blur', () => {
    setTimeout(() => {
      const picked = acPickCurrent();
      const raw = input.value.trim();
      if (picked) { addTag(picked); }
      else if (raw) { addTag(raw); }
      input.value = '';
      closeAc();
    }, 150);
  });

  acEl.addEventListener('mousedown', e => {
    e.preventDefault();
    const item = e.target.closest('.tag-ac-item');
    if (item) { addTag(item.dataset.tag); input.value = ''; closeAc(); input.focus(); }
  });

  wrap.addEventListener('click', e => {
    const btn = e.target.closest('.tag-chip-x');
    if (btn) { removeTag(btn.dataset.tag); input.focus(); return; }
    if (!e.target.closest('.tag-chip')) input.focus();
  });

  if (addBtn) addBtn.addEventListener('click', e => { e.stopPropagation(); openAllTagsMenu(addBtn); });

  if (kind === 'outfit') {
    // Re-render chips when gender changes
    const genderSel = document.querySelector('.f-gender');
    if (genderSel) genderSel.addEventListener('change', renderChips);
  }

  renderChips();
}

function saveActiveEditor() {
  if (importing) return;
  if (!activeId) return;
  const entity = activeMode === 'group' ? groups.find(x => x.id === activeId) : outfits.find(x => x.id === activeId);
  if (!entity) return;
  const d = entity.data;
  const get = sel => document.querySelector(sel);
  if (!get('.f-gender')) return;

  const getTs = field => {
    const active = document.querySelector(`.tristate[data-field="${field}"] .ts-active`);
    if (!active) return null;
    const v = active.dataset.val;
    return v === 'auto' ? null : v === 'true';
  };
  d.gender               = get('.f-gender').value;
  d.animations_enabled   = getTs('f-anim');
  const _prio = document.querySelector('.tristate[data-field="f-anim-prio"] .ts-active');
  if (_prio) d.anim_priority = _prio.dataset.val;
  d.replace_anim_enabled = getTs('f-replace-en');
  d.cover_enabled        = getTs('f-cover-en');
  if (get('.f-replace-anim')) d.replace_anim = get('.f-replace-anim').value;
  if (get('.f-replace-dur')) {
    const _rd = parseFloat(get('.f-replace-dur').value);
    d.replace_anim_duration = isNaN(_rd) ? null : Math.max(0, _rd);   // empty = HUD default (7 s)
  }
  ['top', 'bottom'].forEach(side => {
    const chk = get(`.cover-chk[data-cover="${side}"]`);
    if (!chk) return;
    d['cover_' + side] = chk.classList.contains('active');
    const sz = get(`.cover-size.active[data-cover="${side}"]`);
    if (sz) d['cover_' + side + '_size'] = sz.dataset.size;
  });
  d.skelfix_change       = getTs('f-skelfix-change');
  d.skelfix_reload       = getTs('f-skelfix-reload');
  d.nudity_permission    = getTs('f-nudity');
  d.hairstyle_permission = getTs('f-hairstyle');
  d.clothes_permission   = getTs('f-clothes');
  d.accessories_permission = getTs('f-accessories');
  d.lock_ankles          = getTs('f-lock-ankles');
  d.pg_safe_mode         = get('.f-pg-safe').value;
  d.hover_enabled        = get('.f-hover-en') ? get('.f-hover-en').checked : false;
  if (get('.f-hover')) {
    const _hv = parseFloat(get('.f-hover').value);
    d.hover = isNaN(_hv) ? 1 : Math.max(-3, Math.min(3, _hv));
  }

  BODY_PARTS.forEach(p => {
    const bp = d.bodyparts[p];
    if (!document.querySelector(`.bp-status-dot[data-part="${p}"]`)) return;
    const wt = (document.querySelector(`.bp-wear-time[data-part="${p}"]`) || {}).value ?? '';
    const rt = (document.querySelector(`.bp-rem-time[data-part="${p}"]`)  || {}).value ?? '';
    bp.normal      = (document.querySelector(`.bp-normal[data-part="${p}"]`)    || {}).value || '';
    bp.underwear   = (document.querySelector(`.bp-underwear[data-part="${p}"]`) || {}).value || '';
    const animVal  = el => !el ? '' : el.dataset.none === '1' ? ANIM_NONE : el.value || '';
    bp.wear_anim   = animVal(document.querySelector(`.bp-wear-anim[data-part="${p}"]`));
    bp.wear_time   = wt === '' ? '' : parseFloat(wt);
    bp.remove_anim = animVal(document.querySelector(`.bp-rem-anim[data-part="${p}"]`));
    bp.remove_time = rt === '' ? '' : parseFloat(rt);
    bp.enabled     = !!(bp.normal || bp.underwear || bp.wear_anim || bp.wear_time !== '' || bp.remove_anim || bp.remove_time !== '');
  });

  saveActiveLayer(d);   // reads the particle layer currently on screen into its home
  d.title_enabled           = getTs('f-title-en');
  d.title_auto_split        = get('.f-title-autosplit') ? get('.f-title-autosplit').checked : false;
  const _segCont            = document.getElementById('titleSegments');
  if (_segCont && _segCont.style.display !== 'none') {
    d.title_text = smartQuotes([...document.querySelectorAll('.f-title-seg')].map(i => i.value).join('|')).replace(/\n/g, '\\n');
  } else {
    d.title_text = smartQuotes(get('.f-title-txt').value).replace(/\n/g, '\\n');
  }
  d.title_mode              = get('.f-title-mode-seq') && get('.f-title-mode-seq').checked ? 'sequential'
                             : get('.f-title-mode-scroll') && get('.f-title-mode-scroll').checked ? 'scroll' : null;
  d.title_scroll_size       = get('.f-title-scroll-size') ? (parseFloat(get('.f-title-scroll-size').value) || 5) : 5;
  if (get('.f-title-scroll-length')) d.title_scroll_length = parseInt(get('.f-title-scroll-length').value) || d.title_scroll_length;
  if (get('.f-title-seq-duration'))  d.title_seq_duration  = parseFloat(get('.f-title-seq-duration').value) || d.title_seq_duration;
  d.title_color_enabled     = get('.f-title-col-en') ? get('.f-title-col-en').checked : false;
  d.title_color             = colorInputValue(get('.f-title-col'));
  if (get('.f-bio')  !== null) d.biography = smartQuotes(get('.f-bio').value).replace(/\n/g, '\\n');
  const _cmds = serializeCommands();
  if (_cmds !== null) d.commands = _cmds;

  if (activeMode === 'outfit') {
    if (get('.f-tags') !== null) d.tags = get('.f-tags').value.trim();
  } else {
    if (get('.f-group-tags') !== null) entity.groupTags = get('.f-group-tags').value.trim();
  }
}

/* ── BIO COUNTER ──
   SL measures text in UTF-8 bytes, so an emoji costs 3-4, not 1. We count bytes
   (not JS string length) and keep the field under the 1023-byte HUD limit by
   trimming whole code points off the end if a paste/insert would overflow. */
const BIO_LIMIT = 1023;
function bioByteLen(s) { return new TextEncoder().encode(s || '').length; }

function updateBioCounter(ta) {
  if (ta.value.indexOf('"') !== -1) {                // typographic quotes cost 3 bytes: convert before counting
    const pos = ta.selectionStart;
    ta.value = smartQuotes(ta.value);
    try { ta.selectionStart = ta.selectionEnd = pos; } catch (e) {}
  }
  if (bioByteLen(ta.value) > BIO_LIMIT) {
    const arr = Array.from(ta.value);                 // split by code point so emoji stay whole
    while (arr.length && bioByteLen(arr.join('')) > BIO_LIMIT) arr.pop();
    const pos = Math.min(ta.selectionStart, arr.length);
    ta.value = arr.join('');
    try { ta.selectionStart = ta.selectionEnd = pos; } catch (e) {}
  }
  const c = document.getElementById('bioCounter');
  if (!c) return;
  const len = bioByteLen(ta.value);
  c.textContent = len + ' / ' + BIO_LIMIT;
  c.classList.toggle('bio-counter-over', len >= 1000);
}

/* ── EMOJI PICKER (emoji-picker-element) ── */
let _emojiPickerReady = false;

function openEmojiPicker(e) {
  e.stopPropagation();
  const popup = document.getElementById('emojiPickerPopup');
  if (!popup) return;
  if (popup.classList.contains('open')) { closeEmojiPicker(); return; }

  if (!_emojiPickerReady) {
    const picker = popup.querySelector('emoji-picker');
    if (picker) {
      picker.addEventListener('emoji-click', ev => insertEmoji(ev.detail.unicode));
      _emojiPickerReady = true;
    }
  }

  const panel = document.getElementById('mainPanel');
  if (popup.parentElement !== panel) panel.appendChild(popup);
  const panelRect = panel.getBoundingClientRect();
  const rect = e.currentTarget.getBoundingClientRect();
  const top  = rect.bottom - panelRect.top + panel.scrollTop + 6;
  const left = Math.max(4, Math.min(rect.right - panelRect.left - 340, panel.clientWidth - 348));
  popup.style.top  = top + 'px';
  popup.style.left = left + 'px';
  popup.classList.add('open');
}

function closeEmojiPicker() {
  const popup = document.getElementById('emojiPickerPopup');
  if (popup) popup.classList.remove('open');
}

function insertEmoji(emoji) {
  const ta = document.querySelector('.f-bio');
  if (!ta) return;
  const s = ta.selectionStart, end = ta.selectionEnd;
  ta.value = ta.value.slice(0, s) + emoji + ta.value.slice(end);
  ta.selectionStart = ta.selectionEnd = s + emoji.length;
  ta.focus();
  updateBioCounter(ta);
  closeEmojiPicker();
}
