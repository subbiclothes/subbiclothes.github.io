function applyBtn(field) {
  return `<button class="apply-all-btn" title="${t('apply_to_all')}" onclick="showApplyMenu(event,'${field}')"><i class="fa-solid fa-angles-right"></i></button>`;
}

// A "?" help icon for a section header. Because the header itself toggles the
// section on click, this stops the click from also collapsing/expanding it and
// shows the tooltip inline so touch/keyboard users get it too (mouse hover is
// wired globally in init.js, same as the body-part column help icons).
function sectionHelp(key) {
  return `<span class="help-icon" tabindex="0" data-tip="${esc(t(key))}" onclick="event.stopPropagation();showHelpTip(this)"><i class="fa-solid fa-circle-question"></i></span>`;
}

let _applyField = null;

function showApplyMenu(e, fieldKey) {
  e.stopPropagation();
  saveActiveEditor();
  const src = outfits.find(x => x.id === activeId);
  if (!src) return;
  _applyField = fieldKey;
  const gCount = outfits.filter(o => o.groupId === src.groupId && o.id !== src.id).length;
  const aCount = outfits.filter(o => o.id !== src.id).length;
  const menu = document.getElementById('applyMenuPopup');
  document.getElementById('applyMenuGroup').innerHTML = `<i class="fa-solid fa-users"></i> ${esc(groupName(src))} <span class="apply-count">(${gCount})</span>`;
  document.getElementById('applyMenuAll').innerHTML = `<i class="fa-solid fa-layer-group"></i> ${t('all_outfits')} <span class="apply-count">(${aCount})</span>`;
  const panel = document.getElementById('mainPanel');
  const panelRect = panel.getBoundingClientRect();
  const rect = e.currentTarget.getBoundingClientRect();
  if (menu.parentElement !== panel) panel.appendChild(menu);
  menu.style.top  = (rect.bottom - panelRect.top + panel.scrollTop + 6) + 'px';
  menu.style.left = Math.min(rect.left - panelRect.left, panel.clientWidth - 230) + 'px';
  menu.classList.add('open');
}

function closeApplyMenu() {
  const menu = document.getElementById('applyMenuPopup');
  if (menu) menu.classList.remove('open');
  _applyField = null;
}

function applyToOutfits(toGroup) {
  if (!_applyField || !activeId) return;
  const src = outfits.find(x => x.id === activeId);
  if (!src) return;
  const val = src.data[_applyField];
  const targets = toGroup
    ? outfits.filter(o => o.groupId === src.groupId && o.id !== src.id)
    : outfits.filter(o => o.id !== src.id);
  targets.forEach(o => { o.data[_applyField] = val; });
  saveToStorage();
  notify(t('applied_n').replace('{n}', targets.length));
  closeApplyMenu();
}

function tristateHTML(field, value) {
  const ya = value === true  ? 'ts-active' : '';
  const no = value === false ? 'ts-active' : '';
  const au = (value === null || value === undefined) ? 'ts-active' : '';
  return `<div class="tristate" data-field="${field}">
    <button class="ts-btn ${ya}" data-val="true"  onclick="setTristate(this)">${t('ts_yes')}</button>
    <button class="ts-btn ${no}" data-val="false" onclick="setTristate(this)">${t('ts_no')}</button>
    <button class="ts-btn ${au}" data-val="auto"  onclick="setTristate(this)">${t('ts_auto')}</button>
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

  const listItems = presets.map((p, i) => {
    const active = p.value === value || (rgbMatch && p.value === 'RGB') ? 'preset-item-active' : '';
    const sep = (i > 0 && specialValues.includes(presets[i - 1].value) && !specialValues.includes(p.value))
      ? '<div class="preset-item-sep"></div>' : '';
    return `${sep}<div class="preset-item ${active}" data-value="${esc(p.value)}" data-label="${esc(p.label)}" onclick="pickPreset(this)">
      <span class="preset-item-dot" style="background:${presetSwatchBg(p.value)}"></span>
      <span>${esc(p.label)}</span>
    </div>`;
  }).join('');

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
    <div class="color-preset-list" style="display:none">${listItems}</div>
    <div class="color-hint">${t(hintKey)}</div>
  </div>`;
}

// A texture input paired with a "browse" button that opens the image picker
// (see textures.js). Used by both the Particles and Subparticles texture fields.
// The field stores the raw UUID/name the HUD expects; the browse button just
// writes the chosen image's UUID into it. The hint under it shows the friendly
// library name when the current value matches a known texture.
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
  </div>`;
}

/* ══════════════════════════════════════════════════════════════════════
   SHARED SECTION BUILDERS
   These take only a settings object `d` (same shape for an outfit's
   .data or a group's .data) and are reused, unmodified, by both the
   outfit editor (renderEditor) and the group editor (renderGroupEditor).
   Adding a field here (e.g. a new bodypart) automatically appears in both.
   ══════════════════════════════════════════════════════════════════════ */

function renderSettingsSectionHTML(d, showApplyButtons) {
  const wip = `<span class="wip-badge">${t('wip')}</span>`;
  const ab = field => showApplyButtons ? applyBtn(field) : '';
  return `
    <div class="section" id="sec_settings">
      <div class="section-header" onclick="toggleSection('sec_settings')">
        <i class="fa-solid fa-sliders section-icon"></i>
        <span class="section-label">${t('sec_settings')}${sectionHelp('sec_settings_help')}</span>
        <i class="fa-solid fa-chevron-down section-chevron"></i>
      </div>
      <div class="section-body">
        <div class="form-grid">
          <div class="form-group">
            <label>${t('gender')}</label>
            <div style="display:flex;gap:5px;align-items:center;">
              <select class="f-gender" style="flex:1;">
                <option value="Auto"    ${d.gender==='Auto'||!d.gender?'selected':''}>${t('gender_auto')}</option>
                <option value="Neutral" ${d.gender==='Neutral'?'selected':''}>${t('gender_neutral')}</option>
                <option value="Female"  ${d.gender==='Female'?'selected':''}>${t('gender_female')}</option>
                <option value="Male"    ${d.gender==='Male'?'selected':''}>${t('gender_male')}</option>
              </select>
              ${ab('gender')}
            </div>
            <div class="toggle-desc">${t('gender_desc')}</div>
          </div>
          <div class="form-group">
            <label>${t('pg_safe_mode')} ${wip}</label>
            <select class="f-pg-safe">
              <option value="" ${!d.pg_safe_mode?'selected':''}>${t('pg_none')}</option>
              <option value="Dress me"       ${d.pg_safe_mode==='Dress me'?'selected':''}>${t('pg_opt_dress')}</option>
              <option value="Replace Avatar" ${d.pg_safe_mode==='Replace Avatar'?'selected':''}>${t('pg_opt_replace')}</option>
              <option value="Block Nudity"   ${d.pg_safe_mode==='Block Nudity'?'selected':''}>${t('pg_opt_block')}</option>
            </select>
            <div class="toggle-desc">${t('pg_safe_mode_desc')}</div>
          </div>
        </div>
        ${featureOn('hover') ? hoverFieldHTML(d) : ''}
      </div>
    </div>`;
}

// The behavior/permission tristate toggles — split out from the Settings
// section (which keeps just gender + PG-Safe mode) so it can live at the
// bottom of the editor while gender/PG-Safe stay up top.
function renderTogglesSectionHTML(d, showApplyButtons) {
  const wip = `<span class="wip-badge">${t('wip')}</span>`;
  const ab = field => showApplyButtons ? applyBtn(field) : '';
  return `
    <div class="section" id="sec_toggles">
      <div class="section-header" onclick="toggleSection('sec_toggles')">
        <i class="fa-solid fa-toggle-on section-icon"></i>
        <span class="section-label">${t('sec_toggles')}${sectionHelp('sec_toggles_help')}</span>
        <i class="fa-solid fa-chevron-down section-chevron"></i>
      </div>
      <div class="section-body">
        <div class="toggle-row">
          <div><div class="toggle-label">${t('anim_enabled')}</div><div class="toggle-desc">${t('anim_enabled_desc')}</div></div>
          <div style="display:flex;align-items:center;gap:5px;">${ab('animations_enabled')}${tristateHTML('f-anim', d.animations_enabled)}</div>
        </div>
        <div class="toggle-row">
          <div><div class="toggle-label">${t('skelfix_change')}</div><div class="toggle-desc">${t('skelfix_change_desc')}</div></div>
          <div style="display:flex;align-items:center;gap:5px;">${ab('skelfix_change')}${tristateHTML('f-skelfix-change', d.skelfix_change)}</div>
        </div>
        <div class="toggle-row">
          <div><div class="toggle-label">${t('skelfix_reload')}</div><div class="toggle-desc">${t('skelfix_reload_desc')}</div></div>
          <div style="display:flex;align-items:center;gap:5px;">${ab('skelfix_reload')}${tristateHTML('f-skelfix-reload', d.skelfix_reload)}</div>
        </div>
        <div class="toggle-row">
          <div><div class="toggle-label">${t('nudity')}</div><div class="toggle-desc">${t('nudity_desc')}</div></div>
          <div style="display:flex;align-items:center;gap:5px;">${ab('nudity_permission')}${tristateHTML('f-nudity', d.nudity_permission)}</div>
        </div>
        <div class="toggle-row">
          <div><div class="toggle-label">${t('hairstyle_perm')} ${wip}</div><div class="toggle-desc">${t('hairstyle_perm_desc')}</div></div>
          <div style="display:flex;align-items:center;gap:5px;">${ab('hairstyle_permission')}${tristateHTML('f-hairstyle', d.hairstyle_permission)}</div>
        </div>
        <div class="toggle-row">
          <div><div class="toggle-label">${t('clothes_perm')} ${wip}</div><div class="toggle-desc">${t('clothes_perm_desc')}</div></div>
          <div style="display:flex;align-items:center;gap:5px;">${ab('clothes_permission')}${tristateHTML('f-clothes', d.clothes_permission)}</div>
        </div>
        <div class="toggle-row">
          <div><div class="toggle-label">${t('lock_ankles')} ${wip}</div><div class="toggle-desc">${t('lock_ankles_desc')}</div></div>
          <div style="display:flex;align-items:center;gap:5px;">${ab('lock_ankles')}${tristateHTML('f-lock-ankles', d.lock_ankles)}</div>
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
// its own slot. Purely a UI convenience — it doesn't touch the exported config.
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

function renderBodypartsSectionHTML(d) {
  const layerNames = collectLayerNames();
  const layerDatalists = BODY_PARTS.map(p => {
    const nOpts = [...layerNames[p].normal].sort().map(n => `<option value="${esc(n)}"></option>`).join('');
    const uOpts = [...layerNames[p].underwear].sort().map(n => `<option value="${esc(n)}"></option>`).join('');
    return `<datalist id="bpNormalNames_${p}">${nOpts}</datalist><datalist id="bpUnderwearNames_${p}">${uOpts}</datalist>`;
  }).join('');
  const bpRows = BODY_PARTS.map(p => {
    const bp = d.bodyparts[p] || {};
    const def = BP_DEFAULTS[p] || {};
    const en = bp.enabled ? 'checked' : '';
    return `<tr class="bp-row" data-part="${p}">
      <td><div class="bodypart-row-toggle">
        <input type="checkbox" class="row-enable" ${en} data-part="${p}" style="pointer-events:none;"/>
        <span class="part-label">${p}</span>
      </div></td>
      <td><input type="text" class="bp-normal"    data-part="${p}" value="${esc(bp.normal||'')}"      placeholder="${esc(def.normal||'')}"            list="bpNormalNames_${p}"    oninput="updatePartEnabled('${p}')"/></td>
      <td><input type="text" class="bp-underwear" data-part="${p}" value="${esc(bp.underwear||'')}"   placeholder="${esc(def.underwear||'')}"         list="bpUnderwearNames_${p}" oninput="updatePartEnabled('${p}')"/></td>
      <td class="bp-col-anim"><input type="text" class="bp-wear-anim" data-part="${p}" value="${esc(bp.wear_anim||'')}"   placeholder="${esc(def.wear_anim||'—')}"        oninput="updatePartEnabled('${p}')"/></td>
      <td class="bp-col-anim bp-col-time"><input type="number" class="bp-wear-time" data-part="${p}" value="${bp.wear_time??''}"     placeholder="${def.wear_time??1.0}" step="0.1" min="0" oninput="updatePartEnabled('${p}')"/></td>
      <td class="bp-col-anim"><input type="text" class="bp-rem-anim"  data-part="${p}" value="${esc(bp.remove_anim||'')}" placeholder="${esc(def.remove_anim||'—')}"      oninput="updatePartEnabled('${p}')"/></td>
      <td class="bp-col-anim bp-col-time"><input type="number" class="bp-rem-time"  data-part="${p}" value="${bp.remove_time??''}"   placeholder="${def.remove_time??1.0}" step="0.1" min="0" oninput="updatePartEnabled('${p}')"/></td>
    </tr>`;
  }).join('');

  const helpIcon = key => `<span class="help-icon" tabindex="0" data-tip="${esc(t(key))}"><i class="fa-solid fa-circle-question"></i></span>`;

  return `
    <div class="section" id="sec_bodyparts">
      <div class="section-header" onclick="toggleSection('sec_bodyparts')">
        <i class="fa-solid fa-person section-icon"></i>
        <span class="section-label">${t('sec_bodyparts')}${sectionHelp('sec_bodyparts_help')}</span>
        <i class="fa-solid fa-chevron-down section-chevron"></i>
      </div>
      <div class="section-body">
        <div class="bp-toolbar">
          <p class="editor-hint editor-hint-bare">
            <i class="fa-solid fa-circle-info"></i>&nbsp;${t('bodyparts_hint')}
          </p>
          <button type="button" class="bp-anim-toggle${bpAnimColsVisible ? ' active' : ''}" id="bpAnimToggleBtn" onclick="toggleBpAnimCols()">
            <i class="fa-solid fa-film"></i>
            <span id="bpAnimToggleLabel">${t(bpAnimColsVisible ? 'bp_hide_anim' : 'bp_show_anim')}</span>
            <i class="fa-solid fa-chevron-down bp-anim-chevron"></i>
          </button>
        </div>
        <div class="bp-table-wrap">
          <table class="bodypart-table${bpAnimColsVisible ? '' : ' bp-anim-collapsed'}">
            <thead><tr>
              <th class="bp-col-part">${t('enabled_parts')}</th>
              <th>${t('col_normal')}${helpIcon('col_normal_help')}</th>
              <th>${t('col_underwear')}${helpIcon('col_underwear_help')}</th>
              <th class="bp-col-anim">${t('col_wear_anim')}${helpIcon('col_wear_anim_help')}</th>
              <th class="bp-col-anim bp-col-time">${t('col_wear_time')}${helpIcon('col_wear_time_help')}</th>
              <th class="bp-col-anim">${t('col_rem_anim')}${helpIcon('col_rem_anim_help')}</th>
              <th class="bp-col-anim bp-col-time">${t('col_rem_time')}${helpIcon('col_rem_time_help')}</th>
            </tr></thead>
            <tbody>${bpRows}</tbody>
          </table>
        </div>
        ${layerDatalists}
        <details class="tip-box" style="margin-top:12px;">
          <summary><i class="fa-solid fa-circle-info tip-icon"></i>${t('footer_hint_summary')}</summary>
          <div class="tip-content">${t('footer_hint')}</div>
        </details>
      </div>
    </div>`;
}

function toggleBpAnimCols() {
  bpAnimColsVisible = !bpAnimColsVisible;
  const table = document.querySelector('.bodypart-table');
  if (table) table.classList.toggle('bp-anim-collapsed', !bpAnimColsVisible);
  const btn = document.getElementById('bpAnimToggleBtn');
  if (btn) btn.classList.toggle('active', bpAnimColsVisible);
  const label = document.getElementById('bpAnimToggleLabel');
  if (label) label.textContent = t(bpAnimColsVisible ? 'bp_hide_anim' : 'bp_show_anim');
}

function renderParticlesSectionHTML(d) {
  return `
    <div class="section" id="sec_particles">
      <div class="section-header" onclick="toggleSection('sec_particles')">
        <i class="fa-solid fa-wand-magic-sparkles section-icon"></i>
        <span class="section-label">${t('sec_particles')}${sectionHelp('sec_particles_help')}</span>
        <i class="fa-solid fa-chevron-down section-chevron"></i>
      </div>
      <div class="section-body">
        <div class="toggle-row" style="margin-bottom:14px;">
          <div><div class="toggle-label">${t('particles_enabled')}</div></div>
          ${tristateHTML('f-part-en', d.particles_enabled)}
        </div>
        <div class="form-grid">
          <div class="form-group full">
            <label>${t('particles_texture')}</label>
            ${textureFieldHTML('f-part-tex', d.particles_texture, t('texture_ph'))}
          </div>
          <div class="form-group">
            <label>${t('particles_duration')}</label>
            <input type="number" class="f-part-dur" value="${d.particles_duration??''}" placeholder="4" step="1" min="0"/>
          </div>
        </div>
        <div style="margin-top:14px;display:grid;grid-template-columns:1fr 1fr;gap:12px 20px;">
          <div>
            <div class="toggle-row" style="padding:4px 0 8px;border-bottom:none;">
              <div><div class="toggle-label">${t('particles_color_start')}</div></div>
              <label class="toggle"><input type="checkbox" class="f-part-col-start-en" ${d.particles_color_start_enabled ? 'checked' : ''} onchange="toggleColorEnable(this,'partColStartFields');gateColorEnd(this)"><span class="toggle-track"></span></label>
            </div>
            <div id="partColStartFields" style="${d.particles_color_start_enabled ? '' : 'opacity:0.35;pointer-events:none;'}">
              ${colorFieldHTML('f-part-col-start', d.particles_color_start||'<1.0, 1.0, 1.0>', 'particles_color_hint', ['RGB'])}
            </div>
          </div>
          <div>
            <div class="toggle-row" style="padding:4px 0 8px;border-bottom:none;">
              <div><div class="toggle-label">${t('particles_color_end')}</div></div>
              <label class="toggle" id="partColEndToggle" style="${!d.particles_color_start_enabled ? 'opacity:0.4;pointer-events:none;' : ''}"><input type="checkbox" class="f-part-col-end-en" ${d.particles_color_end_enabled ? 'checked' : ''} ${!d.particles_color_start_enabled ? 'disabled' : ''} onchange="toggleColorEnable(this,'partColEndFields')"><span class="toggle-track"></span></label>
            </div>
            <div id="partColEndFields" style="${d.particles_color_end_enabled ? '' : 'opacity:0.35;pointer-events:none;'}">
              ${colorFieldHTML('f-part-col-end', d.particles_color_end||'<1.0, 1.0, 1.0>', 'particles_color_hint', ['RGB'])}
            </div>
          </div>
        </div>
        <div class="section collapsed" id="sec_part_adv" style="margin-top:16px;">
          <div class="section-header" onclick="toggleSection('sec_part_adv')">
            <i class="fa-solid fa-flask section-icon"></i>
            <span class="section-label">${t('sec_particles_adv')}</span>
            <i class="fa-solid fa-chevron-down section-chevron"></i>
          </div>
          <div class="section-body">
            <div class="form-grid" style="margin-bottom:12px;">
              <div class="form-group">
                <label>${t('adv_radius')}</label>
                <input type="number" class="adv-input f-part-radius" value="${d.particles_radius??''}" placeholder="0.5" step="0.1" min="0.1" max="1.0" onblur="clampAdv(this,0.1,1.0)"/>
                <div class="color-hint">Min: 0.1 · Max: 1.0 · Default: 0.5</div>
              </div>
            </div>
            <div class="form-grid" style="margin-bottom:12px;">
              <div class="form-group">
                <label>${t('adv_alpha_start')}</label>
                <input type="number" class="adv-input f-part-alpha-start" value="${d.particles_alpha_start??''}" placeholder="0.8" step="0.1" min="0" max="1.0" onblur="clampAdv(this,0,1.0)"/>
                <div class="color-hint">Min: 0.0 · Max: 1.0 · Default: 0.8</div>
              </div>
              <div class="form-group">
                <label>${t('adv_alpha_end')}</label>
                <input type="number" class="adv-input f-part-alpha-end" value="${d.particles_alpha_end??''}" placeholder="1.0" step="0.1" min="0" max="1.0" onblur="clampAdv(this,0,1.0)"/>
                <div class="color-hint">Min: 0.0 · Max: 1.0 · Default: 1.0</div>
              </div>
            </div>
            <div class="form-grid" style="margin-bottom:12px;">
              <div class="form-group">
                <label>${t('adv_glow_start')}</label>
                <input type="number" class="adv-input f-part-glow-start" value="${d.particles_glow_start??''}" placeholder="0.0" step="0.1" min="0" max="1.0" onblur="clampAdv(this,0,1.0)"/>
                <div class="color-hint">Min: 0.0 · Max: 1.0 · Default: 0.0</div>
              </div>
              <div class="form-group">
                <label>${t('adv_glow_end')}</label>
                <input type="number" class="adv-input f-part-glow-end" value="${d.particles_glow_end??''}" placeholder="0.1" step="0.1" min="0" max="1.0" onblur="clampAdv(this,0,1.0)"/>
                <div class="color-hint">Min: 0.0 · Max: 1.0 · Default: 0.1</div>
              </div>
            </div>
            <div class="form-grid">
              <div class="form-group">
                <label>${t('adv_size_start')}</label>
                <input type="number" class="adv-input f-part-size-start" value="${d.particles_size_start??''}" placeholder="0.3" step="0.1" min="0.1" max="2.0" onblur="clampAdv(this,0.1,2.0)"/>
                <div class="color-hint">Min: 0.1 · Max: 2.0 · Default: 0.3</div>
              </div>
              <div class="form-group">
                <label>${t('adv_size_end')}</label>
                <input type="number" class="adv-input f-part-size-end" value="${d.particles_size_end??''}" placeholder="1.0" step="0.1" min="0.1" max="2.0" onblur="clampAdv(this,0.1,2.0)"/>
                <div class="color-hint">Min: 0.1 · Max: 2.0 · Default: 1.0</div>
              </div>
            </div>
          </div>
        </div>
        ${featureOn('subparticles') ? renderSubparticlesSectionHTML(d) : ''}
      </div>
    </div>`;
}

/* ── HOVER ──
   A per-outfit/group avatar hover-height override (-3.000 … 3.000). Gated by an
   on/off toggle so that, like the rest of the cascade, an unset hover is simply
   omitted from the config (the HUD keeps whatever it was). Lives inside the
   Settings panel (see renderSettingsSectionHTML), not as its own section. */
function hoverFieldHTML(d) {
  const on  = d.hover_enabled ? 'checked' : '';
  const val = (d.hover ?? 0);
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
        <div class="color-hint">Min: -3.000 · Max: 3.000 · Default: 0.000</div>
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

/* ── SUBPARTICLES ──
   A secondary particle layer. Same enabled/texture/color shape as Particles but
   trimmed to a single color (no gradient, no advanced block). The enabled flag is
   a tristate (Yes/No/Auto) like particles_enabled so the OCE→GCE cascade works.
   Rendered as a nested, collapsed subsection inside the Particles panel (like the
   "Advanced" block), so it isn't called standalone from the editors. */
function renderSubparticlesSectionHTML(d) {
  return `
    <div class="section collapsed" id="sec_subparticles" style="margin-top:16px;">
      <div class="section-header" onclick="toggleSection('sec_subparticles')">
        <i class="fa-solid fa-star section-icon"></i>
        <span class="section-label">${t('sec_subparticles')}</span>
        <i class="fa-solid fa-chevron-down section-chevron"></i>
      </div>
      <div class="section-body">
        <div class="toggle-row" style="margin-bottom:14px;">
          <div><div class="toggle-label">${t('subparticles_enabled')}</div></div>
          ${tristateHTML('f-subpart-en', d.subparticles_enabled)}
        </div>
        <div class="form-grid">
          <div class="form-group full">
            <label>${t('subparticles_texture')}</label>
            ${textureFieldHTML('f-subpart-tex', d.subparticles_texture, t('texture_ph'))}
          </div>
        </div>
        <div style="margin-top:14px;">
          <div class="toggle-row" style="padding:4px 0 8px;border-bottom:none;">
            <div><div class="toggle-label">${t('subparticles_color')}</div></div>
            <label class="toggle"><input type="checkbox" class="f-subpart-col-en" ${d.subparticles_color_enabled ? 'checked' : ''} onchange="toggleColorEnable(this,'subpartColFields')"><span class="toggle-track"></span></label>
          </div>
          <div id="subpartColFields" style="${d.subparticles_color_enabled ? '' : 'opacity:0.35;pointer-events:none;'}">
            ${colorFieldHTML('f-subpart-col', d.subparticles_color||'<1.0, 1.0, 1.0>', 'particles_color_hint', ['RGB'])}
          </div>
        </div>
      </div>
    </div>`;
}

function renderTitleSectionHTML(d) {
  const wip = `<span class="wip-badge">${t('wip')}</span>`;
  const autoSplit = d.title_mode === 'sequential' && !!d.title_auto_split;
  const segs = (d.title_text || '').split('|');
  // Special color modes tip is only relevant on the Preset tab of the title color
  const _tc = d.title_color || '<1.0, 1.0, 1.0>';
  const titleColorIsPreset = /^RGB(?::\d+)?$/i.test(_tc) || COLOR_PRESETS.some(p => p.value === _tc);
  return `
    <div class="section" id="sec_title">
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
          </div>
        </div>
        <div style="margin-top:14px;">
          <div class="toggle-row" style="padding:4px 0 10px;border-bottom:none;">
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
        <details class="tip-box" id="titleSpecialModes" style="margin-top:12px;display:${titleColorIsPreset ? '' : 'none'};">
          <summary><i class="fa-solid fa-circle-info tip-icon"></i>${t('title_special_intro')}</summary>
          <ul>
            <li>${t('title_tip_rgb')}</li>
            <li>${t('title_tip_rainbow')}</li>
            <li>${t('title_tip_random')}</li>
          </ul>
        </details>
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
          <label class="title-mode-option">
            <input type="checkbox" class="f-title-mode-scroll" ${d.title_mode === 'scroll' ? 'checked' : ''} onchange="setTitleMode(this,'scroll')"/>
            <span>
              <span class="title-mode-option-title">${t('title_mode_scroll')}</span>
              <span class="title-mode-option-desc">${t('title_mode_scroll_desc')}</span>
            </span>
          </label>
        </div>
        <div class="title-scroll-size-row" id="titleScrollSizeRow" style="display:${d.title_mode === 'scroll' ? '' : 'none'}">
          <label>${t('title_mode_scroll_size')}</label>
          <input type="number" class="f-title-scroll-size" min="1" max="50" value="${d.title_scroll_size ?? 5}"/>
        </div>
        <details class="tip-box" style="margin-top:12px;">
          <summary><i class="fa-solid fa-circle-info tip-icon"></i>${t('title_tokens_summary')}</summary>
          <ul>
            <li><code>{avatar}</code> — ${t('token_avatar')}</li>
            <li><code>{outfit}</code> — ${t('token_outfit')}</li>
            <li><code>{range}</code> — ${t('token_range')}</li>
            <li><code>{me}</code> — ${t('token_me')} (<i class="fa-solid fa-egg" style="font-size:10px;opacity:0.7;"></i>)</li>
            <li><code>{access}</code> — ${t('token_access')} ${wip}</li>
            <li><code>{toucher}</code> — ${t('token_toucher')} ${wip}</li>
          </ul>
        </details>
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
    <div class="section" id="sec_biography">
      <div class="section-header" onclick="toggleSection('sec_biography')">
        <i class="fa-solid fa-id-card section-icon"></i>
        <span class="section-label">${t('sec_biography')}${sectionHelp('sec_biography_help')}</span>
        <i class="fa-solid fa-chevron-down section-chevron"></i>
      </div>
      <div class="section-body">
        <div class="form-group">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;">
            <label style="margin-bottom:0;">${t('biography_text')}</label>
            <button type="button" class="emoji-open-btn" onclick="openEmojiPicker(event)" title="Insert emoji">
              <i class="fa-regular fa-face-smile"></i>
            </button>
          </div>
          <textarea class="f-bio" placeholder="${t('biography_ph')}" maxlength="1023" style="min-height:100px;" oninput="updateBioCounter(this)">${esc((d.biography||'').replace(/\\n/g, '\n'))}</textarea>
          <div class="bio-counter-row">
            <div class="toggle-desc" style="margin:0;">${t('biography_desc')}</div>
            <span class="bio-counter" id="bioCounter">${(d.biography||'').replace(/\\n/g,'\n').length} / 1023</span>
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
  return `<div class="cmd-row">
    <span class="cmd-chan-wrap"><span class="cmd-slash">/</span><input type="number" class="cmd-chan" min="1" step="1" value="${channel != null ? esc(channel) : ''}" placeholder="85"/></span>
    <input type="text" class="cmd-text" value="${esc(cmd || '')}" placeholder="${esc(t('commands_cmd_ph'))}"/>
    <button type="button" class="cmd-remove" onclick="removeCommandRow(this)" title="${esc(t('commands_remove'))}"><i class="fa-solid fa-xmark"></i></button>
  </div>`;
}

function renderCommandsSectionHTML(d) {
  const rows = parseCommands(d.commands);
  return `
    <div class="section" id="sec_commands">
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
   OUTFIT EDITOR
   ══════════════════════════════════════════════════════════════════════ */

function renderEditor(id) {
  const o = outfits.find(x => x.id === id);
  if (!o) return;
  const d = o.data;
  activeMode = 'outfit';
  document.getElementById('emptyState').style.display = 'none';
  const ec = document.getElementById('editorContainer');
  ec.style.display = '';

  ec.innerHTML = `
  <div class="outfit-editor" id="editor_${id}">
    <div class="editor-title-row">
      <div style="display:flex;align-items:center;gap:10px;">
        <button class="favorite-star-toggle ${o.favorite ? 'active' : ''}" onclick="toggleFavorite('${id}')" title="${t(o.favorite ? 'unmark_favorite' : 'mark_favorite')}">
          <i class="fa-${o.favorite ? 'solid' : 'regular'} fa-star"></i>
        </button>
        <div>
          <div class="editor-title">${esc(groupName(o))} / ${esc(o.name)}</div>
          <div class="editor-subtitle" style="font-family:'Share Tech Mono',monospace;font-size:11px;color:var(--text-dim);">"${esc(groupName(o))}/${esc(o.name)}"</div>
        </div>
      </div>
      <div style="display:flex;gap:8px;margin-left:auto;flex-wrap:wrap;">
        <button class="btn btn-ghost btn-sm" onclick="openRenameModal('${id}')">
          <i class="fa-solid fa-pen"></i> ${t('btn_rename')}
        </button>
        <button class="btn btn-ghost btn-sm" onclick="duplicateOutfit('${id}')">
          <i class="fa-solid fa-copy"></i> ${t('btn_duplicate')}
        </button>
        <button class="btn btn-ghost btn-sm" onclick="copyOutfitConfig('${id}')">
          <i class="fa-solid fa-code"></i> ${t('copy_outfit')}
        </button>
        <button class="btn btn-ghost btn-sm" onclick="openPasteConfigModal('${id}','outfit')">
          <i class="fa-solid fa-paste"></i> ${t('paste_outfit')}
        </button>
        <button class="btn btn-danger btn-sm" onclick="confirmDeleteOutfit('${id}')">
          <i class="fa-solid fa-trash"></i> ${t('btn_delete')}
        </button>
      </div>
    </div>

    ${renderSettingsSectionHTML(d, true)}

    <!-- TAGS -->
    <div class="section" id="sec_tags">
      <div class="section-header" onclick="toggleSection('sec_tags')">
        <i class="fa-solid fa-tags section-icon"></i>
        <span class="section-label">${t('sec_tags')}${sectionHelp('sec_tags_help')}</span>
        <i class="fa-solid fa-chevron-down section-chevron"></i>
      </div>
      <div class="section-body">
        <div style="display:flex;gap:6px;align-items:center;">
          <div style="flex:1;position:relative;">
            <div class="tag-input-wrap" id="tagWrap_${id}">
              <input type="text" class="tag-text-input" id="tagInput_${id}" autocomplete="off" spellcheck="false"/>
            </div>
            <input type="hidden" class="f-tags" id="tagHidden_${id}" value="${esc(d.tags||'')}"/>
            <div class="tag-ac-dropdown" id="tagAc_${id}" style="display:none;"></div>
          </div>
          <button class="btn btn-ghost btn-sm tag-add-btn" id="tagAddBtn_${id}" type="button" title="Add existing tag"><i class="fa-solid fa-plus"></i></button>
        </div>
        <div class="toggle-desc" style="margin-top:6px;">${t('tags_desc')}</div>
      </div>
    </div>

    ${renderBodypartsSectionHTML(d)}
    ${renderParticlesSectionHTML(d)}
    ${renderTitleSectionHTML(d)}
    ${renderBiographySectionHTML(d)}
    ${renderTogglesSectionHTML(d, true)}
    ${featureOn('commands') ? renderCommandsSectionHTML(d) : ''}

  </div>`;

  initTagWidget(id, 'outfit');
  if (typeof refreshTextureHints === 'function') refreshTextureHints();
}

/* ══════════════════════════════════════════════════════════════════════
   GROUP EDITOR (GCE)
   Mutually exclusive with the outfit editor above — both render into the
   same #editorContainer, so identical section ids (sec_settings, etc.)
   are safe to reuse verbatim.
   ══════════════════════════════════════════════════════════════════════ */

function renderGroupEditor(id) {
  const g = groups.find(x => x.id === id);
  if (!g) return;
  const d = g.data;
  activeMode = 'group';
  document.getElementById('emptyState').style.display = 'none';
  const ec = document.getElementById('editorContainer');
  ec.style.display = '';

  const outfitCount = outfits.filter(o => o.groupId === id).length;

  ec.innerHTML = `
  <div class="outfit-editor" id="group_editor_${id}">
    <div class="editor-title-row">
      <div>
        <div class="editor-title"><i class="fa-solid fa-users" style="font-size:14px;margin-right:6px;"></i>${esc(g.name)}</div>
        <div class="editor-subtitle" style="font-family:'Share Tech Mono',monospace;font-size:11px;color:var(--text-dim);">${t('group_editor_subtitle').replace('{n}', outfitCount)}</div>
      </div>
      <div style="display:flex;gap:8px;margin-left:auto;flex-wrap:wrap;">
        <button class="btn btn-ghost btn-sm" onclick="openRenameGroupModal('${id}')">
          <i class="fa-solid fa-pen"></i> ${t('btn_rename')}
        </button>
        <button class="btn btn-ghost btn-sm" onclick="copyGroupConfig('${id}')">
          <i class="fa-solid fa-code"></i> ${t('copy_outfit')}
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

    ${renderSettingsSectionHTML(d, false)}

    <!-- GROUP TAGS (independent category, not part of the override cascade) -->
    <div class="section" id="sec_tags">
      <div class="section-header" onclick="toggleSection('sec_tags')">
        <i class="fa-solid fa-tags section-icon"></i>
        <span class="section-label">${t('sec_group_tags')}${sectionHelp('sec_group_tags_help')}</span>
        <i class="fa-solid fa-chevron-down section-chevron"></i>
      </div>
      <div class="section-body">
        <div style="display:flex;gap:6px;align-items:center;">
          <div style="flex:1;position:relative;">
            <div class="tag-input-wrap" id="tagWrap_${id}">
              <input type="text" class="tag-text-input" id="tagInput_${id}" autocomplete="off" spellcheck="false"/>
            </div>
            <input type="hidden" class="f-group-tags" id="tagHidden_${id}" value="${esc(g.groupTags||'')}"/>
            <div class="tag-ac-dropdown" id="tagAc_${id}" style="display:none;"></div>
          </div>
          <button class="btn btn-ghost btn-sm tag-add-btn" id="tagAddBtn_${id}" type="button" title="Add existing tag"><i class="fa-solid fa-plus"></i></button>
        </div>
        <div class="toggle-desc" style="margin-top:6px;">${t('group_tags_desc')}</div>
      </div>
    </div>

    ${renderBodypartsSectionHTML(d)}
    ${renderParticlesSectionHTML(d)}
    ${renderTitleSectionHTML(d)}
    ${renderBiographySectionHTML(d)}
    ${renderTogglesSectionHTML(d, false)}
    ${featureOn('commands') ? renderCommandsSectionHTML(d) : ''}

  </div>`;

  initTagWidget(id, 'group');
  if (typeof refreshTextureHints === 'function') refreshTextureHints();
}

function updatePartEnabled(part) {
  const fields = [
    document.querySelector(`.bp-normal[data-part="${part}"]`),
    document.querySelector(`.bp-underwear[data-part="${part}"]`),
    document.querySelector(`.bp-wear-anim[data-part="${part}"]`),
    document.querySelector(`.bp-wear-time[data-part="${part}"]`),
    document.querySelector(`.bp-rem-anim[data-part="${part}"]`),
    document.querySelector(`.bp-rem-time[data-part="${part}"]`)
  ];
  const hasValue = fields.some(f => f && f.value.trim() !== '');
  const cb = document.querySelector(`.row-enable[data-part="${part}"]`);
  if (cb) cb.checked = hasValue;
}

function toggleSection(id) {
  document.getElementById(id).classList.toggle('collapsed');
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
   Shared by outfit tags (kind:'outfit', bound to an outfit's d.tags — part
   of the cascade) and group tags (kind:'group', bound to a group's
   top-level groupTags field — a separate, non-cascading category). Same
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
      // Auto chip for gender — read from DOM for real-time updates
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
      : `<span class="tag-all-empty">No hay tags todavía</span>`;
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
  d.skelfix_change       = getTs('f-skelfix-change');
  d.skelfix_reload       = getTs('f-skelfix-reload');
  d.nudity_permission    = getTs('f-nudity');
  d.hairstyle_permission = getTs('f-hairstyle');
  d.clothes_permission   = getTs('f-clothes');
  d.lock_ankles          = getTs('f-lock-ankles');
  d.pg_safe_mode         = get('.f-pg-safe').value;
  d.hover_enabled        = get('.f-hover-en') ? get('.f-hover-en').checked : false;
  if (get('.f-hover')) {
    const _hv = parseFloat(get('.f-hover').value);
    d.hover = isNaN(_hv) ? 0 : Math.max(-3, Math.min(3, _hv));
  }

  BODY_PARTS.forEach(p => {
    const bp = d.bodyparts[p];
    if (!document.querySelector(`.row-enable[data-part="${p}"]`)) return;
    const wt = (document.querySelector(`.bp-wear-time[data-part="${p}"]`) || {}).value ?? '';
    const rt = (document.querySelector(`.bp-rem-time[data-part="${p}"]`)  || {}).value ?? '';
    bp.normal      = (document.querySelector(`.bp-normal[data-part="${p}"]`)    || {}).value || '';
    bp.underwear   = (document.querySelector(`.bp-underwear[data-part="${p}"]`) || {}).value || '';
    bp.wear_anim   = (document.querySelector(`.bp-wear-anim[data-part="${p}"]`) || {}).value || '';
    bp.wear_time   = wt === '' ? '' : parseFloat(wt);
    bp.remove_anim = (document.querySelector(`.bp-rem-anim[data-part="${p}"]`)  || {}).value || '';
    bp.remove_time = rt === '' ? '' : parseFloat(rt);
    bp.enabled     = !!(bp.normal || bp.underwear || bp.wear_anim || bp.wear_time !== '' || bp.remove_anim || bp.remove_time !== '');
  });

  d.particles_enabled       = getTs('f-part-en');
  d.particles_texture       = get('.f-part-tex').value;
  const _dur = get('.f-part-dur').value.trim();
  d.particles_duration      = _dur === '' ? null : parseFloat(_dur);
  d.particles_color_start_enabled = get('.f-part-col-start-en') ? get('.f-part-col-start-en').checked : false;
  d.particles_color_end_enabled   = get('.f-part-col-end-en')   ? get('.f-part-col-end-en').checked   : false;
  d.particles_color_start   = colorInputValue(get('.f-part-col-start'));
  d.particles_color_end     = colorInputValue(get('.f-part-col-end'));
  const _nf = sel => { const el = get(sel); return el && el.value.trim() !== '' ? parseFloat(el.value) : null; };
  d.particles_radius       = _nf('.f-part-radius');
  d.particles_alpha_start  = _nf('.f-part-alpha-start');
  d.particles_alpha_end    = _nf('.f-part-alpha-end');
  d.particles_glow_start   = _nf('.f-part-glow-start');
  d.particles_glow_end     = _nf('.f-part-glow-end');
  d.particles_size_start   = _nf('.f-part-size-start');
  d.particles_size_end     = _nf('.f-part-size-end');
  d.subparticles_enabled         = getTs('f-subpart-en');
  if (get('.f-subpart-tex')) d.subparticles_texture = get('.f-subpart-tex').value;
  d.subparticles_color_enabled   = get('.f-subpart-col-en') ? get('.f-subpart-col-en').checked : false;
  d.subparticles_color           = colorInputValue(get('.f-subpart-col'));
  d.title_enabled           = getTs('f-title-en');
  d.title_auto_split        = get('.f-title-autosplit') ? get('.f-title-autosplit').checked : false;
  const _segCont            = document.getElementById('titleSegments');
  if (_segCont && _segCont.style.display !== 'none') {
    d.title_text = [...document.querySelectorAll('.f-title-seg')].map(i => i.value).join('|').replace(/\n/g, '\\n');
  } else {
    d.title_text = get('.f-title-txt').value.replace(/\n/g, '\\n');
  }
  d.title_mode              = get('.f-title-mode-seq') && get('.f-title-mode-seq').checked ? 'sequential'
                             : get('.f-title-mode-scroll') && get('.f-title-mode-scroll').checked ? 'scroll' : null;
  d.title_scroll_size       = get('.f-title-scroll-size') ? (parseInt(get('.f-title-scroll-size').value) || 5) : 5;
  d.title_color_enabled     = get('.f-title-col-en') ? get('.f-title-col-en').checked : false;
  d.title_color             = colorInputValue(get('.f-title-col'));
  if (get('.f-bio')  !== null) d.biography = get('.f-bio').value.replace(/\n/g, '\\n');
  const _cmds = serializeCommands();
  if (_cmds !== null) d.commands = _cmds;

  if (activeMode === 'outfit') {
    if (get('.f-tags') !== null) d.tags = get('.f-tags').value.trim();
  } else {
    if (get('.f-group-tags') !== null) entity.groupTags = get('.f-group-tags').value.trim();
  }
}

/* ── BIO COUNTER ── */
function updateBioCounter(ta) {
  const c = document.getElementById('bioCounter');
  if (!c) return;
  const len = ta.value.length;
  c.textContent = len + ' / 1023';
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
