// Release channel, chosen from the URL:
//   ?test  (or ?env=test)  → dev sandbox: beta features + admin tools
//   ?beta  (or ?env=beta)  → beta: preview features for testers
//   (none)                 → beta here, because this copy is served from /beta/
// This is the dev/beta deployment (it lives under /outfit-config-editor/beta/), so
// it defaults to the beta channel - testers don't need to add ?beta by hand. The
// public build at /outfit-config-editor/ keeps 'stable' as its default. Each channel
// gets its own localStorage namespace ('', '_beta', '_test'); features.js (featureOn)
// decides what each channel shows.
const OCE_CHANNEL = (() => {
  try {
    const p = new URLSearchParams(location.search);
    if (p.has('test') || p.get('env') === 'test') return 'test';
    if (p.has('beta') || p.get('env') === 'beta') return 'beta';
    if (/\/beta\//.test(location.pathname)) return 'beta';   // served from the /beta/ dev path
    return 'stable';
  } catch (e) { return 'stable'; }
})();
// Back-compat alias: existing code (admin.js) keys off this test-only flag.
const OCE_TEST_MODE = OCE_CHANNEL === 'test';
const KEY_SUFFIX = OCE_CHANNEL === 'stable' ? '' : '_' + OCE_CHANNEL;

// "Not yet working" options (marked with the WIP badge) are hidden unless the URL
// carries ?wip (or &wip), so the normal UI only shows what the HUD actually does.
const WIP_ON = (() => {
  try { return new URLSearchParams(location.search).has('wip'); } catch (e) { return false; }
})();

const STORAGE_KEY  = 'subbi_outfits_v1'   + KEY_SUFFIX;
const GROUPS_KEY   = 'subbi_groups_v1'    + KEY_SUFFIX;
const COLORS_KEY   = 'subbi_tagcolors_v1' + KEY_SUFFIX;
const FAVCOLORS_KEY = 'subbi_favcolors_v1' + KEY_SUFFIX;

function saveToStorage() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(outfits)); } catch(e) {}
  try { localStorage.setItem(GROUPS_KEY, JSON.stringify(groups)); } catch(e) {}
}

function saveTagColors() {
  try { localStorage.setItem(COLORS_KEY, JSON.stringify(tagColors)); } catch(e) {}
}

function saveFavColors() {
  try { localStorage.setItem(FAVCOLORS_KEY, JSON.stringify(favColors)); } catch(e) {}
}
function loadFavColors() {
  try { const r = localStorage.getItem(FAVCOLORS_KEY); if (r) favColors = JSON.parse(r) || []; } catch(e) { favColors = []; }
}

function loadFromStorage() {
  let restored = false;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) { outfits = JSON.parse(raw); restored = true; }
  } catch(e) {}
  try {
    const rawGroups = localStorage.getItem(GROUPS_KEY);
    if (rawGroups) groups = JSON.parse(rawGroups);
  } catch(e) {}
  migrateGroups();
  migrateHover();
  migrateTitleParams();
  return restored;
}

// One-time cleanup for a legacy export bug: an older version wrote "hover": 0.000
// into every block, so re-importing those files left outfits "hover-enabled" at 0.
// A 0 was never a real user choice here (the HUD default/placeholder is 1.0), so
// normalise any stored 0 back to the default and turn the override off.
function migrateHover() {
  let changed = false;
  const fix = d => {
    if (d && d.hover === 0) { d.hover = 1.0; d.hover_enabled = false; changed = true; }
  };
  outfits.forEach(o => fix(o.data));
  groups.forEach(g => fix(g.data));
  if (changed) saveToStorage();
}

// One-time migration: scroll length and seconds per message used to be stored but
// never exported, so every title ran on the HUD defaults (20 characters / 3 s).
// Titles already using a mode keep that look, the rest take the new default.
function migrateTitleParams() {
  const flag = 'subbi_title_params_v1' + KEY_SUFFIX;
  try { if (localStorage.getItem(flag)) return; } catch (e) { return; }
  [...outfits, ...groups].forEach(({ data: d }) => {
    if (!d) return;
    if ((d.title_scroll_length ?? 20) === 20) d.title_scroll_length = d.title_mode === 'scroll' ? 20 : 5;
    if (d.title_mode === 'sequential' && (d.title_seq_duration ?? 2) === 2) d.title_seq_duration = 3;
  });
  saveToStorage();
  try { localStorage.setItem(flag, '1'); } catch (e) {}
}

// One-time migration: legacy outfits carried a free-text "avatar" string instead
// of a groupId reference. Dedupe those names into real Group entities (first-seen
// order) and link each outfit by id, so renaming a group is instant everywhere.
function migrateGroups() {
  let changed = false;
  outfits.forEach(o => {
    if (o.groupId) return;
    if (o.avatar) {
      const g = findOrCreateGroupByName(o.avatar);
      o.groupId = g.id;
      delete o.avatar;
      changed = true;
    }
  });
  if (changed) saveToStorage();
}

function loadTagColors() {
  try {
    const raw = localStorage.getItem(COLORS_KEY);
    if (raw) tagColors = JSON.parse(raw);
  } catch(e) {}
  // One-time migration: pull per-outfit tagColors into global map
  outfits.forEach(o => {
    if (o.data && o.data.tagColors) {
      Object.assign(tagColors, o.data.tagColors);
      delete o.data.tagColors;
    }
  });
}
