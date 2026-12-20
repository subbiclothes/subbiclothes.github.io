function loadFile(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    const txt = e.target.result;
    if (featureOn('groupChain') && looksLikeGroupChain(txt)) importGroupChain(txt);
    else parseConfig(txt);
    closeModal('uploadModal');
  };
  reader.readAsText(file);
  event.target.value = '';
}

function parsePasteArea() {
  const text = document.getElementById('pasteArea').value.trim();
  if (!text) return;
  if (featureOn('groupChain') && looksLikeGroupChain(text)) importGroupChain(text);
  else parseConfig(text);
  document.getElementById('pasteArea').value = '';
  closeModal('uploadModal');
}

/* ══════════════════════════════════════════════════════════════════════
   QUICK GROUP+OUTFIT SCAFFOLD
   A compact list format for sketching a whole wardrobe at once:

     Group/{OutfitA,OutfitB}, Group2/{OutfitC}, …

   Groups are separated by ", "; outfits inside each {…} by ",". Names may
   contain spaces, #, !, ?, parentheses, etc. (anything but "{", "}", ","). It
   only CREATES what's missing - existing groups/outfits are left untouched, so
   it's safe to re-run or mix with an already-loaded config.
   ══════════════════════════════════════════════════════════════════════ */

// Tell this list apart from a real ![SC] - OutfitsSettings (OCE) paste: the config
// has  "Group/Outfit": {  blocks, the list has  Name/{ … }  segments.
function looksLikeGroupChain(text) {
  if (/"[^"]*"\s*:\s*\{/.test(text)) return false;   // a real config block → not a list
  return /\/\s*\{[^}]*\}/.test(text);                // at least one Name/{…}
}

function parseGroupChain(text) {
  const result = [];
  const re = /\{([^}]*)\}/g;   // walk each { … } block; the name is the text before its "{"
  let lastIndex = 0, m;
  while ((m = re.exec(text)) !== null) {
    const name = text.slice(lastIndex, m.index)
      .replace(/^[\s,]+/, '')      // drop the ", " separator left by the previous group
      .replace(/\s*\/\s*$/, '')    // drop the "/" that delimits name from its {…}
      .trim();
    lastIndex = re.lastIndex;
    const outfitNames = m[1].split(',').map(s => s.trim()).filter(Boolean);
    if (name) result.push({ group: name, outfitNames });
  }
  return result;
}

function importGroupChain(text) {
  const parsed = parseGroupChain(text);
  if (!parsed.length) { notify(t('chain_none'), 'warning'); return; }

  let newGroups = 0, newOutfits = 0, seq = 0;
  const newId = () => 'o_' + Date.now() + '_' + (seq++) + '_' + Math.random().toString(36).slice(2, 6);

  parsed.forEach(entry => {
    const existed = groups.some(g => g.name === entry.group);
    const g = findOrCreateGroupByName(entry.group);
    if (!existed) newGroups++;
    entry.outfitNames.forEach(name => {
      if (outfits.some(o => o.groupId === g.id && o.name === name)) return; // keep existing
      outfits.push({ id: newId(), groupId: g.id, name, favorite: false, data: DEFAULT_OUTFIT() });
      newOutfits++;
    });
  });

  renderSidebar();
  if (!activeId && outfits.length) selectOutfit(outfits[0].id);
  saveToStorage();
  notify(t('chain_done').replace('{g}', newGroups).replace('{o}', newOutfits));
}

function parseConfig(text) {
  importing = true;
  animLegacyConverted = 0;
  const overwrite     = document.getElementById('chk-overwrite')?.checked ?? true;
  const removeMismatch = document.getElementById('chk-remove-mismatch')?.checked ?? false;
  const noCreate      = document.getElementById('chk-no-create')?.checked ?? false;
  // "Import only these categories": null means all (no filtering). We only filter
  // when the user actually unticked some category in the Advanced options.
  const _catChks = [...document.querySelectorAll('.load-cat-chk')];
  const _selCats = _catChks.filter(c => c.checked).map(c => c.value);
  const cats = (_catChks.length && _selCats.length !== _catChks.length) ? _selCats : null;
  const blockOpts = { overwrite, noCreate, cats };

  const lines = text.split('\n');
  const blockRegex = /^\s*"([^"]+\/[^"]+)"\s*:\s*\{/;
  let currentKey = null, blockLines = [], inBlock = false, parsed = 0;
  const parsedKeys = new Set();

  lines.forEach(line => {
    if (!inBlock) {
      const m = line.match(blockRegex);
      if (m) { currentKey = m[1]; blockLines = ['{']; inBlock = true; }
    } else {
      if (line.includes('// === END OUTFIT ===')) {
        blockLines.push('}');
        if (tryParseBlock(currentKey, blockLines.join('\n'), blockOpts)) {
          parsedKeys.add(currentKey);
          parsed++;
        }
        inBlock = false; currentKey = null; blockLines = [];
      } else {
        const stripped = line.replace(/\/\/.*$/, '').trimEnd();
        const t = stripped.trim();
        // The JSON-like export closes each block with a "}," (or "}") line right
        // before the END marker - skip it; the block is closed by us above.
        if (t && t !== '}' && t !== '},') blockLines.push(stripped);
      }
    }
  });

  // Restore global tag colors if present in file
  const colorLine = lines.find(l => l.trimStart().startsWith('// SUBBI_OCE_COLORS:'));
  if (colorLine) {
    try {
      const parsedColors = JSON.parse(colorLine.slice(colorLine.indexOf(':') + 1).trim());
      Object.assign(tagColors, parsedColors);
      saveTagColors();
    } catch(e) {}
  }

  // Restore Group Tags (independent category, one self-contained JSON line per group)
  lines.forEach(line => {
    const trimmed = line.trim();
    if (!trimmed.startsWith('{"group-tags-')) return;
    try {
      const obj = JSON.parse(trimmed);
      const fullKey = Object.keys(obj)[0];
      const gname = fullKey.replace(/^group-tags-/, '');
      const g = findOrCreateGroupByName(gname);
      g.groupTags = obj[fullKey].split(',').map(s => s.trim()).filter(Boolean).join(' ');
    } catch(e) {}
  });

  // Restore Favorites (independent flag, single self-contained JSON line).
  // On overwrite, clear favorite on every outfit this import touched first,
  // so re-importing after unfavoriting something in the file round-trips.
  const favLine = lines.find(l => l.trim().startsWith('{"favorites"'));
  if (overwrite) {
    outfits.forEach(o => { if (parsedKeys.has(groupName(o) + '/' + o.name)) o.favorite = false; });
  }
  if (favLine) {
    try {
      const obj = JSON.parse(favLine.trim());
      (obj.favorites || '').split(',').map(s => s.trim()).filter(Boolean).forEach(key => {
        const idx = key.indexOf('/');
        if (idx === -1) return;
        const gname = key.slice(0, idx), oname = key.slice(idx + 1);
        const o = outfits.find(x => groupName(x) === gname && x.name === oname);
        if (o) o.favorite = true;
      });
    } catch(e) {}
  }

  if (removeMismatch) {
    outfits = outfits.filter(o => parsedKeys.has(groupName(o) + '/' + o.name));
    if (activeId && !outfits.find(o => o.id === activeId) && !groups.find(g => g.id === activeId)) activeId = null;
  }

  importing = false;
  if (activeId && activeMode === 'outfit' && outfits.find(o => o.id === activeId)) renderEditor(activeId);
  if (activeId && activeMode === 'group' && groups.find(g => g.id === activeId)) renderGroupEditor(activeId);
  renderSidebar();
  if (parsed > 0 && !activeId && outfits.length) selectOutfit(outfits[0].id);
  notify(t('outfits_loaded').replace('{n}', parsed)
    + (animLegacyConverted ? ' · ' + t('anim_legacy_converted').replace('{n}', animLegacyConverted) : ''));
  saveToStorage();
}

// Best-effort repair for the hand-rolled (JSON-like, comment-tolerant) block
// format written by serializeSettingsBlock: fills in commas the original
// generator omits between consecutive fields.
function fixBlockJson(blockText) {
  const addMissingCommas = src => {
    const ls = src.split('\n');
    const out = [];
    for (let i = 0; i < ls.length; i++) {
      let s = ls[i].trimEnd();
      if (s && !s.endsWith(',') && !s.endsWith('{') && !s.endsWith('[')) {
        for (let j = i + 1; j < ls.length; j++) {
          const nx = ls[j].trim();
          if (nx && !nx.startsWith('}') && !nx.startsWith(']')) { s += ','; break; }
          else if (nx) break;
        }
      }
      out.push(s);
    }
    return out.join('\n');
  };
  return addMissingCommas(blockText).replace(/,\s*([}\]])/g, '$1');
}

// Fills a DEFAULT_OUTFIT()-shaped settings object `d` from a parsed block
// `obj` - shared by outfit blocks and group ("avatar/*") blocks, since both
// carry the same cascading field set.
let animLegacyConverted = 0;   // old-format animations converted by the last import
function parseSettingsBlock(obj, d) {
  if (obj.gender)                          d.gender = obj.gender;
  if (obj.animations_enabled !== undefined) d.animations_enabled = obj.animations_enabled;
  if (obj.skelfix_change !== undefined)    d.skelfix_change = obj.skelfix_change;
  if (obj.skelfix_reload !== undefined)    d.skelfix_reload = obj.skelfix_reload;
  if (obj.nudity_permission !== undefined) d.nudity_permission = obj.nudity_permission;
  if (obj.hairstyle_permission !== undefined) d.hairstyle_permission = obj.hairstyle_permission;
  if (obj.clothes_permission !== undefined)   d.clothes_permission = obj.clothes_permission;
  if (obj.accessories_permission !== undefined) d.accessories_permission = obj.accessories_permission;
  if (obj.lock_ankles !== undefined)          d.lock_ankles = obj.lock_ankles;
  if (obj.pg_safe_mode !== undefined)         d.pg_safe_mode = obj.pg_safe_mode;
  if (obj.hover !== undefined) {
    // A legacy export wrote "hover": 0.000 everywhere, so treat an imported 0 as
    // "not set" (keep the 1.0 default, override off) rather than enabling it.
    const h = parseFloat(obj.hover);
    if (!isNaN(h) && h !== 0) { d.hover = Math.max(-3, Math.min(3, h)); d.hover_enabled = true; }
  }

  BODY_PARTS.forEach(p => {
    const bpKey = Object.keys(obj).find(k => k.trim() === p);
    if (bpKey) d.bodyparts[p] = {
      enabled: true,
      normal:      obj[bpKey].normal || '',
      underwear:   obj[bpKey].underwear || '',
      // An explicit "" means no animation (what "No anim" exports).
      wear_anim:   obj[bpKey].wear_anim === '' ? ANIM_NONE : (obj[bpKey].wear_anim || ''),
      wear_time:   parseFloat(obj[bpKey].wear_time || ''),
      remove_anim: obj[bpKey].remove_anim === '' ? ANIM_NONE : (obj[bpKey].remove_anim || ''),
      remove_time: parseFloat(obj[bpKey].remove_time || '')
    };
  });
  // Preset animations come in as wear_hat_p4 etc. Keep the plain name in the field
  // and move the suffix to the outfit's priority selector (first one found wins).
  // A notecard in the old format is converted: the old animations (wear_top,
  // rem_arms...) become the preset made for that body part, and a preset name
  // with no priority suffix (wear_glasses, remove_hat...) stays. Both get the
  // preset's time, since the old times were made for the old animations.
  let animPrio = '';
  BODY_PARTS.forEach(p => {
    const bp = d.bodyparts[p];
    if (!obj[Object.keys(obj).find(k => k.trim() === p)]) return;
    [['wear', 'wear_anim', 'wear_time'], ['remove', 'remove_anim', 'remove_time']].forEach(([kind, k, tk]) => {
      const a = animParse(bp[k]);
      if (a && a.prio) {
        if (!animPrio) animPrio = a.prio;
        if (a.prio === animPrio) bp[k] = bp[k].trim().slice(0, -('_' + a.prio).length);
        return;
      }
      const preset = a ? a.preset : animLegacyPreset(bp[k], p);
      if (!preset) return;
      const side = a ? a.side : '';
      bp[k]  = animPresetName(kind, preset, side);
      bp[tk] = animPresetTime(kind, preset, side);
      animLegacyConverted++;
    });
  });
  if (animPrio) d.anim_priority = animPrio;

  if (obj.particles_enabled !== undefined) d.particles_enabled = obj.particles_enabled;
  if (obj.particles_texture)               d.particles_texture = obj.particles_texture;
  if (obj.particles_duration !== undefined) d.particles_duration = obj.particles_duration;

  // Handle both legacy single color and new start:end gradient format
  if (obj.particles_color) {
    const gradMatch = obj.particles_color.match(/^(<[^>]+>):(<[^>]+>)$/);
    if (gradMatch) {
      d.particles_color_start         = decodeColorFromInput(gradMatch[1]);
      d.particles_color_end           = decodeColorFromInput(gradMatch[2]);
      d.particles_color_start_enabled = true;
      d.particles_color_end_enabled   = true;
    } else {
      d.particles_color_start         = decodeColorFromInput(obj.particles_color);
      d.particles_color_end           = decodeColorFromInput(obj.particles_color);
      d.particles_color_start_enabled = true;
    }
  }
  if (obj.particles_color_start) { d.particles_color_start = decodeColorFromInput(obj.particles_color_start); d.particles_color_start_enabled = true; }
  if (obj.particles_color_end)   { d.particles_color_end   = decodeColorFromInput(obj.particles_color_end);   d.particles_color_end_enabled   = true; }

  // Advanced particle fields - mirror serializeSettingsBlock so an
  // export → import round-trip doesn't silently drop them. Glow is written
  // to the file scaled by 0.01 (see output.js), so undo that on the way in.
  if (obj.particles_radius      !== undefined) d.particles_radius      = parseFloat(obj.particles_radius);
  if (obj.particles_alpha_start !== undefined) d.particles_alpha_start = parseFloat(obj.particles_alpha_start);
  if (obj.particles_alpha_end   !== undefined) d.particles_alpha_end   = parseFloat(obj.particles_alpha_end);
  if (obj.particles_glow_start  !== undefined) d.particles_glow_start  = parseFloat((parseFloat(obj.particles_glow_start) * 100).toFixed(2));
  if (obj.particles_glow_end    !== undefined) d.particles_glow_end    = parseFloat((parseFloat(obj.particles_glow_end) * 100).toFixed(2));
  if (obj.particles_size_start  !== undefined) d.particles_size_start  = parseFloat(obj.particles_size_start);
  if (obj.particles_size_end    !== undefined) d.particles_size_end    = parseFloat(obj.particles_size_end);

  if (obj.subparticles_enabled !== undefined) d.subparticles_enabled = obj.subparticles_enabled;
  if (obj.subparticles_texture)               d.subparticles_texture = obj.subparticles_texture;
  if (obj.subparticles_color) {
    d.subparticles_color = decodeColorFromInput(obj.subparticles_color);
    d.subparticles_color_enabled = true;
  }

  // Compact per-layer format (pt_ / sp1_ / sp2_) - takes over from whatever the
  // legacy particles_*/subparticles_* keys above set, field by field (an empty slot
  // in the compact line just leaves that field untouched). The *_particles names
  // are the earlier spelling of these keys, still read so older exports load.
  ['pt_', 'sp1_', 'sp2_'].forEach((key, i) => {
    const line = obj[key] !== undefined ? obj[key] : obj[key + 'particles'];
    if (line !== undefined) layerSet(d, i, parseLayerCompactString(line));
  });

  if (obj.title_enabled !== undefined) d.title_enabled = obj.title_enabled;
  if (obj.title_text !== undefined) {
    const decoded = decodeTitleText(obj.title_text);
    d.title_text = decoded.text;
    d.title_mode = decoded.mode;
    if (decoded.scrollSize)   d.title_scroll_size   = decoded.scrollSize;
    if (decoded.scrollLength) d.title_scroll_length = decoded.scrollLength;
    if (decoded.seqDuration)  d.title_seq_duration  = decoded.seqDuration;
  }
  if (obj.title_color)             { d.title_color   = decodeColorFromInput(obj.title_color); d.title_color_enabled = true; }
  if (obj.biography !== undefined)   d.biography     = obj.biography;
  if (obj.commands !== undefined)    d.commands      = obj.commands;
}

// opts: { overwrite, noCreate, cats }. cats is null (import everything) or an array
// of category keys to limit the import to (see applyCategories / PASTE_CATEGORY_FIELDS).
function tryParseBlock(key, blockText, opts) {
  opts = opts || {};
  const overwrite = opts.overwrite !== false;
  const cats = opts.cats || null;
  const [avatar, ...rest] = key.split('/');
  const name = rest.join('/');
  try {
    const obj = JSON.parse(fixBlockJson(blockText));

    if (name === '*') {
      const groupExists = groups.some(g => g.name === avatar);
      if (opts.noCreate && !groupExists) return false;   // only update existing groups
      const g = findOrCreateGroupByName(avatar);
      if (cats) {
        const tmp = DEFAULT_OUTFIT();
        parseSettingsBlock(obj, tmp);
        applyCategories(g.data, tmp, cats.filter(c => c !== 'tags'));   // groups carry no outfit tags
      } else {
        parseSettingsBlock(obj, g.data);
      }
      return true;
    }

    // Resolve the group without creating it yet, so "only update existing" can bail
    // before a new group would be spawned for an outfit we are not going to add.
    let g = groups.find(x => x.name === avatar);
    const existing = g ? outfits.find(o => o.groupId === g.id && o.name === name) : null;
    if (opts.noCreate && !existing) return false;
    if (!g) g = findOrCreateGroupByName(avatar);

    const d = DEFAULT_OUTFIT();
    parseSettingsBlock(obj, d);
    if (obj.tags !== undefined) d.tags = obj.tags;

    if (existing) {
      if (!overwrite) return true;                       // matched but overwrite is off: leave it
      if (cats) applyCategories(existing.data, d, cats);
      else existing.data = d;
    } else {
      let nd = d;
      if (cats) { nd = DEFAULT_OUTFIT(); applyCategories(nd, d, cats); }
      outfits.push({ id: 'o_' + Date.now() + '_' + Math.random().toString(36).slice(2,6), groupId: g.id, name, favorite: false, data: nd });
    }
    return true;
  } catch(e) {
    console.warn('Could not parse block:', key, e);
    return false;
  }
}
