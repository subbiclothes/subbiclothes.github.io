const BODY_PARTS = ['head','face','upper','torso','arms','hands','waist','crotch','legs','feet','bodysuit'];

// Default placeholder values - semantically mapped to each body part slot.
// wear_anim / remove_anim are the preset animation each part falls back to
// (ANIM_PRESETS, set from BP_ANIM_DEFAULT below), with that preset's times.
const BP_DEFAULTS = {
  head:     { normal: 'hat',      underwear: 'underhat' },
  face:     { normal: 'glasses',  underwear: 'midwear' },
  upper:    { normal: 'jacket',   underwear: 'midwear' },
  torso:    { normal: 't-shirt',  underwear: 'undertop' },
  arms:     { normal: 'sleeves',  underwear: 'undersleeves' },
  hands:    { normal: 'gloves',   underwear: 'midwear' },
  waist:    { normal: 'belt',     underwear: 'midwear' },
  crotch:   { normal: 'pants',    underwear: 'underwear' },
  legs:     { normal: 'socks',    underwear: 'undersocks' },
  feet:     { normal: 'shoes',    underwear: 'socks' },
  bodysuit: { normal: 'bodysuit', underwear: 'midwear' },
};
// The preset animation each body part uses when its field is left empty.
const BP_ANIM_DEFAULT = {
  head: 'hat', face: 'glasses', upper: 'jacket_open', torso: 'tshirt',
  arms: 'sleeves', hands: 'gloves', waist: 'belt_buckle', crotch: 'pants',
  legs: 'stockings', feet: 'boots', bodysuit: 'catsuit',
};

/* ── PRESET WEAR/REMOVE ANIMATIONS ──
   The animations that ship inside the HUD, one entry per garment, grouped by the
   body part they were made for. Names are wear_<g> / remove_<g>. Garments with
   `sides` come in three versions, _left / _right / _both: `wear`/`remove` are the
   times of the one-sided ones and `wear_both`/`remove_both` those of _both.
   On export each preset name gets the priority suffix (ANIM_PRIORITIES). */
const ANIM_PRESETS = [
  { part: 'head',     g: 'hat',            wear: 1.0, remove: 1.0 },
  { part: 'head',     g: 'helmet',         wear: 0.9, remove: 1.3 },
  { part: 'head',     g: 'beanie',         wear: 0.9, remove: 1.5 },
  { part: 'face',     g: 'glasses',        wear: 0.6, remove: 1.1 },
  { part: 'face',     g: 'mask',           wear: 0.5, remove: 2.5 },
  { part: 'face',     g: 'facemask',       wear: 0.5, remove: 1.8 },
  { part: 'upper',    g: 'jacket_open',    wear: 1.4, remove: 2.4 },
  { part: 'upper',    g: 'jacket_zip',     wear: 0.6, remove: 2.8 },
  { part: 'upper',    g: 'jacket_buttons', wear: 1.2, remove: 2.8 },
  { part: 'torso',    g: 'tshirt',         wear: 1.2, remove: 1.9 },
  { part: 'torso',    g: 'shirt',          wear: 1.0, remove: 2.8 },
  { part: 'torso',    g: 'bra',            wear: 0.3, remove: 2.2 },
  { part: 'arms',     g: 'sleeves',        wear: 1.4, remove: 1.8 },
  { part: 'arms',     g: 'armband',        sides: true, wear: 1.4, remove: 2.1, wear_both: 1.5, remove_both: 2.0 },
  { part: 'arms',     g: 'bracers',        sides: true, wear: 0.3, remove: 2.5, wear_both: 0.6, remove_both: 1.6 },
  { part: 'hands',    g: 'gloves',         wear: 1.0, remove: 1.5 },
  { part: 'hands',    g: 'longgloves',     wear: 0.8, remove: 1.8 },
  { part: 'hands',    g: 'bracelet',       sides: true, wear: 1.0, remove: 1.8, wear_both: 1.5, remove_both: 1.5 },
  { part: 'waist',    g: 'belt_buckle',    wear: 0.8, remove: 2.0 },
  { part: 'waist',    g: 'corset',         wear: 0.6, remove: 2.1 },
  { part: 'waist',    g: 'sash',           wear: 0.9, remove: 2.0 },
  { part: 'crotch',   g: 'pants',          wear: 2.0, remove: 2.0 },
  { part: 'crotch',   g: 'skirt',          wear: 1.0, remove: 2.2 },
  { part: 'crotch',   g: 'leggings',       wear: 0.3, remove: 2.3 },
  { part: 'legs',     g: 'stockings',      wear: 2.9, remove: 2.9 },
  { part: 'legs',     g: 'garter',         sides: true, wear: 0.5, remove: 2.2, wear_both: 0.6, remove_both: 1.6 },
  { part: 'legs',     g: 'legwarmers',     wear: 0.5, remove: 1.7 },
  { part: 'feet',     g: 'sneakers',       wear: 0.3, remove: 2.3 },
  { part: 'feet',     g: 'heels',          wear: 0.6, remove: 1.0 },
  { part: 'feet',     g: 'boots',          wear: 1.0, remove: 2.4 },
  { part: 'bodysuit', g: 'catsuit',        wear: 0.5, remove: 2.6 },
  { part: 'bodysuit', g: 'dress',          wear: 0.8, remove: 1.9 },
  { part: 'bodysuit', g: 'swimsuit',       wear: 0.6, remove: 2.5 },
];
const ANIM_SIDES = ['left', 'right', 'both'];
// Low / Medium / High, as the suffix the HUD's animation files carry.
const ANIM_PRIORITIES = ['p2', 'p4', 'p5'];
const ANIM_PRIORITY_DEFAULT = 'p4';
// High was p6 before; old saves and notecards still carry it.
function animPriority(p) {
  if (p === 'p6') return 'p5';
  return ANIM_PRIORITIES.includes(p) ? p : ANIM_PRIORITY_DEFAULT;
}
// Replace animation: the options the editor offers. '' is Auto (the default).
const REPLACE_ANIMS = ['Energy', 'Fantasy', 'Glitch', 'Mannequin', 'Meditate', 'Pray', 'Real', 'Spin'];
const REPLACE_ANIM_DEFAULT = '';
const REPLACE_DURATION_DEFAULT = 7;   // seconds
// Cover animations: each of top / bottom is on or off, with its own size.
const COVER_SIZES = { top: ['xs', 's', 'm', 'l', 'xl'], bottom: ['s', 'm', 'l'] };
const COVER_SIZE_DEFAULT = 'm';

// "wear_armband_left" -> { preset, kind: 'wear', side: 'left' }, for every preset name.
const ANIM_PRESET_INDEX = (() => {
  const idx = {};
  ANIM_PRESETS.forEach(preset => ['wear', 'remove'].forEach(kind => {
    if (preset.sides) ANIM_SIDES.forEach(side => { idx[`${kind}_${preset.g}_${side}`] = { preset, kind, side }; });
    else idx[`${kind}_${preset.g}`] = { preset, kind, side: '' };
  }));
  return idx;
})();

function animPresetName(kind, preset, side) {
  return `${kind}_${preset.g}${preset.sides ? '_' + (side || 'both') : ''}`;
}
function animPresetTime(kind, preset, side) {
  return (preset.sides && (side || 'both') === 'both') ? preset[kind + '_both'] : preset[kind];
}
// Reads a typed/imported animation name. Returns null for a custom (non-preset)
// name, else { preset, kind, side, prio } where prio is the _pN suffix it carried
// ('' if none).
function animParse(name) {
  const s = String(name || '').trim();
  const m = s.match(/^(.*)_(p[2456])$/);
  if (m && ANIM_PRESET_INDEX[m[1]]) return { ...ANIM_PRESET_INDEX[m[1]], prio: animPriority(m[2]) };
  return ANIM_PRESET_INDEX[s] ? { ...ANIM_PRESET_INDEX[s], prio: '' } : null;
}
// Export name: a preset name gets the outfit's priority suffix. A suffix the user
// typed by hand is kept as is, and custom animations are never touched.
function animExportName(name, prio) {
  const a = animParse(name);
  if (!a) return name;
  if (a.prio) return `${name.trim().slice(0, -3)}_${a.prio}`;
  return `${name.trim()}_${animPriority(prio)}`;
}

/* ── OLD-FORMAT ANIMATIONS ──
   The animations of the HUD before the preset set (BodypartsRLV.lsl bp_awear /
   bp_arem). A notecard that still uses them is converted on import to the preset
   made for that body part ('*' = any other part). Change the targets here. */
const ANIM_LEGACY_FAMILY = {
  wear_top: 'top',       rem_top: 'top',
  wear_arms: 'arms',     rem_arms: 'arms',
  wear_bottom: 'bottom', remove_pants: 'bottom',
  wear_feet: 'feet',     rem_feet: 'feet',
};
const ANIM_LEGACY_TARGET = {
  top:    { upper: 'jacket_open', torso: 'tshirt', '*': 'tshirt' },
  arms:   { arms: 'sleeves', hands: 'gloves', '*': 'sleeves' },
  bottom: { crotch: 'pants', legs: 'stockings', '*': 'pants' },
  feet:   { '*': 'boots' },
};
// The preset an old-format animation name becomes on `part`, or null.
function animLegacyPreset(name, part) {
  const fam = ANIM_LEGACY_FAMILY[String(name || '').trim()];
  if (!fam) return null;
  const g = ANIM_LEGACY_TARGET[fam][part] || ANIM_LEGACY_TARGET[fam]['*'];
  return ANIM_PRESETS.find(x => x.g === g) || null;
}

// Fill BP_DEFAULTS' animation names and times from the presets above.
Object.keys(BP_DEFAULTS).forEach(p => {
  const preset = ANIM_PRESETS.find(x => x.g === BP_ANIM_DEFAULT[p]);
  if (!preset) return;
  ['wear', 'remove'].forEach(kind => {
    BP_DEFAULTS[p][kind + '_anim'] = animPresetName(kind, preset, 'both');
    BP_DEFAULTS[p][kind + '_time'] = animPresetTime(kind, preset, 'both');
  });
});

// "No anim": the field is locked empty and exports "" (the HUD plays nothing).
// Stored as this marker so it is not mistaken for "empty = use the default".
const ANIM_NONE = '__none__';

// Particle defaults, per layer (0 Principal, 1 Sub 1, 2 Sub 2). Glow is in UI units
// (x100), size in meters, gravity is the z component of accel.
//
// PARTICLE_HUD_DEFAULTS is what the HUD does with an empty slot: it mirrors L_int in
// the HUD's subparticles.lsl. PARTICLE_LAYER_DEFAULTS is what the editor shows and
// previews for an unset field. Where the two differ, export writes the value out, so
// the result in SL matches the editor whatever the HUD's own default is. Once L_int
// carries the new values, copy them here and those slots go back to being empty.
const PARTICLE_PRINCIPAL_DEFAULTS = {
  enabled: true, color_start: '#00ffff', color_end: '#ff00ff', duration: 6, follow: true,
  rate: 0.3, life: 3, radius: 0.5, gravity: 0, count: 10, speed: 1, speed_min: 0.1,
  size_start: 0.3, size_end: 1.0, alpha_start: 0.8, alpha_end: 1.0, glow_start: 0.0, glow_end: 0.1,
};
const PARTICLE_HUD_SUB_DEFAULTS = Object.assign({}, PARTICLE_PRINCIPAL_DEFAULTS, {
  color_start: '#ffffff', color_end: '#ffffff',
  rate: 0.5, life: 8, radius: 0.7, count: 3, speed: 0.5, speed_min: 0.05,
  size_start: 0.1, size_end: 0.5, alpha_start: 1.0, alpha_end: 1.0,
});
const PARTICLE_HUD_DEFAULTS = [
  PARTICLE_PRINCIPAL_DEFAULTS,
  PARTICLE_HUD_SUB_DEFAULTS,
  Object.assign({}, PARTICLE_HUD_SUB_DEFAULTS, { enabled: false }),   // Sub 2 is off unless enabled
];
// Subs are smaller than Principal. Sub 1 ends before it, Sub 2 outlasts it.
const PARTICLE_LAYER_DEFAULTS = [
  PARTICLE_PRINCIPAL_DEFAULTS,
  Object.assign({}, PARTICLE_HUD_DEFAULTS[1], {
    duration: 4, life: 4, speed: 1, size_start: 0.05, size_end: 0.2, glow_end: 0,
  }),
  Object.assign({}, PARTICLE_HUD_DEFAULTS[2], {
    duration: 7, life: 4, radius: 0.3, count: 2, speed: 0.2, size_start: 0.1, size_end: 0.2, follow: false,
  }),
];

const COLOR_PRESETS = [
  { label: 'Rainbow',       value: 'Rainbow' },
  { label: 'Random',        value: 'Random' },
  { label: 'RGB',           value: 'RGB' },
  // ── Reds ──
  { label: 'Red',           value: '<1.000, 0.000, 0.000>' },
  { label: 'Hot Red',       value: '<1.000, 0.243, 0.243>' },
  { label: 'Blood',         value: '<0.545, 0.000, 0.000>' },
  { label: 'Dark Red',      value: '<0.529, 0.000, 0.000>' },
  { label: 'Maroon',        value: '<0.502, 0.000, 0.000>' },
  { label: 'Crimson',       value: '<0.863, 0.078, 0.235>' },
  { label: 'Scarlet',       value: '<1.000, 0.000, 0.251>' },
  { label: 'Ruby',          value: '<0.878, 0.067, 0.373>' },
  { label: 'Strawberry',    value: '<0.988, 0.298, 0.306>' },
  // ── Red-Orange ──
  { label: 'Coral',         value: '<0.996, 0.490, 0.416>' },
  { label: 'Salmon',        value: '<0.980, 0.502, 0.447>' },
  { label: 'Rust',          value: '<0.722, 0.255, 0.055>' },
  { label: 'Red Orange',    value: '<1.000, 0.373, 0.000>' },
  { label: 'Copper',        value: '<0.722, 0.451, 0.200>' },
  // ── Oranges ──
  { label: 'Orange',        value: '<1.000, 0.522, 0.106>' },
  { label: 'Dark Orange',   value: '<1.000, 0.549, 0.000>' },
  { label: 'Autumn',        value: '<0.800, 0.400, 0.000>' },
  { label: 'Sunset',        value: '<1.000, 0.647, 0.000>' },
  { label: 'Amber',         value: '<1.000, 0.749, 0.000>' },
  // ── Yellows ──
  { label: 'Gold',          value: '<1.000, 0.843, 0.000>' },
  { label: 'Summer',        value: '<1.000, 0.843, 0.000>' },
  { label: 'Yellow',        value: '<1.000, 1.000, 0.000>' },
  { label: 'Neon Yellow',   value: '<1.000, 1.000, 0.110>' },
  { label: 'Khaki',         value: '<1.000, 1.000, 0.529>' },
  // ── Yellow-Greens ──
  { label: 'Yellow Green',  value: '<0.604, 0.804, 0.196>' },
  { label: 'Olive Drab',    value: '<0.420, 0.557, 0.137>' },
  { label: 'Toxic Green',   value: '<0.612, 1.000, 0.000>' },
  { label: 'Chartreuse',    value: '<0.498, 1.000, 0.000>' },
  // ── Greens ──
  { label: 'Neon Green',    value: '<0.224, 1.000, 0.078>' },
  { label: 'Lime Green',    value: '<0.196, 0.804, 0.196>' },
  { label: 'Green',         value: '<0.000, 1.000, 0.000>' },
  { label: 'Pale Green',    value: '<0.596, 0.984, 0.596>' },
  { label: 'Spring',        value: '<0.565, 0.933, 0.565>' },
  { label: 'Forest',        value: '<0.133, 0.545, 0.133>' },
  { label: 'Dark Green',    value: '<0.000, 0.373, 0.000>' },
  { label: 'Sea Green',     value: '<0.180, 0.545, 0.341>' },
  { label: 'Emerald',       value: '<0.314, 0.784, 0.471>' },
  { label: 'Jade',          value: '<0.000, 0.659, 0.420>' },
  { label: 'Olive',         value: '<0.239, 0.600, 0.439>' },
  { label: 'Mint',          value: '<0.675, 0.965, 0.784>' },
  { label: 'Lime',          value: '<0.004, 1.000, 0.439>' },
  // ── Cyans / Teals ──
  { label: 'Aquamarine',    value: '<0.373, 0.843, 0.686>' },
  { label: 'Dark Cyan',     value: '<0.000, 0.686, 0.529>' },
  { label: 'Turquoise',     value: '<0.633, 0.990, 0.957>' },
  { label: 'Light Teal',    value: '<0.224, 0.800, 0.800>' },
  { label: 'Teal',          value: '<0.000, 0.502, 0.502>' },
  { label: 'Cyan',          value: '<0.000, 1.000, 1.000>' },
  { label: 'Electric',      value: '<0.000, 1.000, 1.000>' },
  { label: 'Light Cyan',    value: '<0.843, 1.000, 1.000>' },
  // ── Blues ──
  { label: 'Dark Slate',    value: '<0.184, 0.310, 0.310>' },
  { label: 'Deepsky',       value: '<0.000, 0.373, 0.529>' },
  { label: 'Sky',           value: '<0.529, 0.808, 0.922>' },
  { label: 'Sky Blue',      value: '<0.529, 0.808, 0.980>' },
  { label: 'Powder Blue',   value: '<0.690, 0.878, 0.902>' },
  { label: 'Light Blue',    value: '<0.678, 0.847, 0.902>' },
  { label: 'Winter',        value: '<0.690, 0.878, 0.902>' },
  { label: 'Opal',          value: '<0.663, 0.847, 0.918>' },
  { label: 'Steel Blue',    value: '<0.275, 0.510, 0.706>' },
  { label: 'Ocean',         value: '<0.000, 0.447, 0.741>' },
  { label: 'Royal Blue',    value: '<0.255, 0.412, 0.882>' },
  { label: 'Sapphire',      value: '<0.059, 0.322, 0.729>' },
  { label: 'Blue',          value: '<0.000, 0.000, 1.000>' },
  { label: 'Neon Blue',     value: '<0.169, 0.169, 1.000>' },
  { label: 'Laser Blue',    value: '<0.100, 0.100, 1.000>' },
  { label: 'Flash Blue',    value: '<0.050, 0.050, 1.000>' },
  { label: 'Medium Blue',   value: '<0.000, 0.000, 0.804>' },
  { label: 'Dark Blue',     value: '<0.000, 0.000, 0.529>' },
  { label: 'Navy',          value: '<0.000, 0.122, 0.247>' },
  { label: 'Navy Blue',     value: '<0.000, 0.000, 0.373>' },
  { label: 'Midnight',      value: '<0.098, 0.098, 0.439>' },
  // ── Purples ──
  { label: 'Slate Blue',    value: '<0.416, 0.353, 0.804>' },
  { label: 'Indigo',        value: '<0.294, 0.000, 0.510>' },
  { label: 'Deep Purple',   value: '<0.373, 0.000, 0.529>' },
  { label: 'Purple',        value: '<0.529, 0.000, 1.000>' },
  { label: 'Dark Violet',   value: '<0.580, 0.000, 0.827>' },
  { label: 'Lavender',      value: '<0.902, 0.902, 0.980>' },
  { label: 'Plum',          value: '<0.843, 0.686, 1.000>' },
  { label: 'Violet',        value: '<0.933, 0.510, 0.933>' },
  { label: 'Orchid',        value: '<0.855, 0.439, 0.839>' },
  { label: 'Plum Dark',     value: '<0.545, 0.000, 0.545>' },
  { label: 'Thistle',       value: '<0.847, 0.749, 0.847>' },
  // ── Magentas / Pinks ──
  { label: 'Magenta',       value: '<1.000, 0.000, 1.000>' },
  { label: 'Light Pink',    value: '<1.000, 0.714, 0.757>' },
  { label: 'Fuchsia',       value: '<0.941, 0.071, 0.745>' },
  { label: 'Medium',        value: '<0.780, 0.082, 0.522>' },
  { label: 'Neon Pink',     value: '<1.000, 0.110, 0.682>' },
  { label: 'Hot Pink',      value: '<1.000, 0.373, 0.686>' },
  { label: 'Pink',          value: '<1.000, 0.720, 0.900>' },
  { label: 'Rose',          value: '<0.988, 0.580, 0.686>' },
  { label: 'Lavender Blush',value: '<1.000, 0.941, 0.961>' },
  { label: 'Misty Rose',    value: '<1.000, 0.894, 0.882>' },
  // ── Browns / Earth ──
  { label: 'Clay',          value: '<0.635, 0.322, 0.176>' },
  { label: 'Earth',         value: '<0.392, 0.263, 0.129>' },
  { label: 'Coffee',        value: '<0.435, 0.306, 0.216>' },
  { label: 'Chocolate',     value: '<0.824, 0.412, 0.118>' },
  { label: 'Cinnamon',      value: '<0.824, 0.412, 0.118>' },
  { label: 'Bronze',        value: '<0.804, 0.498, 0.196>' },
  { label: 'Brown',         value: '<0.502, 0.251, 0.000>' },
  { label: 'Caramel',       value: '<0.761, 0.573, 0.322>' },
  { label: 'Sand',          value: '<0.761, 0.698, 0.502>' },
  { label: 'Tan',           value: '<0.843, 0.686, 0.529>' },
  { label: 'Brass',         value: '<0.714, 0.655, 0.259>' },
  // ── Warm Pastels ──
  { label: 'Honey',         value: '<1.000, 0.815, 0.576>' },
  { label: 'Peach',         value: '<1.000, 0.855, 0.725>' },
  { label: 'Papaya',        value: '<1.000, 0.937, 0.835>' },
  { label: 'Seashell',      value: '<1.000, 0.961, 0.933>' },
  { label: 'Bisque',        value: '<1.000, 0.894, 0.769>' },
  { label: 'Blanched',      value: '<1.000, 0.922, 0.804>' },
  { label: 'Linen',         value: '<0.980, 0.941, 0.902>' },
  { label: 'Old Lace',      value: '<0.992, 0.961, 0.902>' },
  { label: 'Antique',       value: '<0.980, 0.922, 0.843>' },
  { label: 'Wheat',         value: '<0.961, 0.871, 0.702>' },
  { label: 'Sunrise',       value: '<1.000, 0.894, 0.710>' },
  { label: 'Pearl',         value: '<0.918, 0.898, 0.835>' },
  { label: 'Beige',         value: '<0.961, 0.961, 0.863>' },
  { label: 'Vanilla',       value: '<0.925, 0.918, 0.839>' },
  { label: 'Ivory',         value: '<1.000, 1.000, 0.941>' },
  // ── Cool Whites ──
  { label: 'Snow',          value: '<1.000, 0.980, 0.980>' },
  { label: 'Ghost White',   value: '<0.973, 0.973, 1.000>' },
  { label: 'Alice Blue',    value: '<0.941, 0.973, 1.000>' },
  { label: 'Azure',         value: '<0.941, 1.000, 1.000>' },
  { label: 'Mint Cream',    value: '<0.961, 1.000, 0.980>' },
  { label: 'Honeydew',      value: '<0.941, 1.000, 0.941>' },
  { label: 'White',         value: '<1.000, 1.000, 1.000>' },
  // ── Grays → Black ──
  { label: 'Platinum',      value: '<0.898, 0.894, 0.882>' },
  { label: 'Gainsboro',     value: '<0.863, 0.863, 0.863>' },
  { label: 'Silver',        value: '<0.867, 0.867, 0.867>' },
  { label: 'Chrome',        value: '<0.745, 0.745, 0.745>' },
  { label: 'Light Gray',    value: '<0.827, 0.827, 0.827>' },
  { label: 'Grey',          value: '<0.667, 0.667, 0.667>' },
  { label: 'Dark Gray',     value: '<0.663, 0.663, 0.663>' },
  { label: 'Dim Gray',      value: '<0.412, 0.412, 0.412>' },
  { label: 'Obsidian',      value: '<0.133, 0.133, 0.133>' },
  { label: 'Black',         value: '<0.000, 0.000, 0.000>' },
  // ── Extended palette (added 2026-12) ──
  { label: 'Burgundy', value: '<0.502, 0.000, 0.251>' },
  { label: 'Wine', value: '<0.447, 0.000, 0.157>' },
  { label: 'Oxblood', value: '<0.345, 0.000, 0.071>' },
  { label: 'Cherry', value: '<0.871, 0.000, 0.157>' },
  { label: 'Cranberry', value: '<0.690, 0.000, 0.251>' },
  { label: 'Raspberry', value: '<0.890, 0.043, 0.369>' },
  { label: 'Watermelon', value: '<0.992, 0.290, 0.427>' },
  { label: 'Pomegranate', value: '<0.765, 0.027, 0.173>' },
  { label: 'Mulberry', value: '<0.494, 0.000, 0.373>' },
  { label: 'Boysenberry', value: '<0.424, 0.196, 0.341>' },
  { label: 'Mauve', value: '<0.878, 0.690, 0.776>' },
  { label: 'Dusty Rose', value: '<0.792, 0.600, 0.627>' },
  { label: 'Blush', value: '<1.000, 0.800, 0.863>' },
  { label: 'Bubblegum', value: '<1.000, 0.435, 0.710>' },
  { label: 'Carnation', value: '<1.000, 0.651, 0.792>' },
  { label: 'French Rose', value: '<0.965, 0.290, 0.541>' },
  { label: 'Cerise', value: '<0.871, 0.043, 0.373>' },
  { label: 'Raspberry Pink', value: '<0.886, 0.118, 0.518>' },
  { label: 'Cherry Blossom', value: '<1.000, 0.718, 0.776>' },
  { label: 'Periwinkle', value: '<0.800, 0.800, 1.000>' },
  { label: 'Cornflower', value: '<0.392, 0.584, 0.929>' },
  { label: 'Cobalt', value: '<0.000, 0.278, 0.671>' },
  { label: 'Ultramarine', value: '<0.071, 0.039, 0.561>' },
  { label: 'Cerulean', value: '<0.000, 0.482, 0.655>' },
  { label: 'Azure Blue', value: '<0.000, 0.498, 1.000>' },
  { label: 'Prussian Blue', value: '<0.000, 0.192, 0.325>' },
  { label: 'Lapis', value: '<0.090, 0.161, 0.533>' },
  { label: 'Denim', value: '<0.082, 0.376, 0.741>' },
  { label: 'Admiral', value: '<0.000, 0.247, 0.529>' },
  { label: 'Arctic Blue', value: '<0.702, 0.898, 0.992>' },
  { label: 'Glacier', value: '<0.498, 0.733, 0.843>' },
  { label: 'Ice Blue', value: '<0.855, 0.961, 1.000>' },
  { label: 'Robin Egg', value: '<0.000, 0.800, 0.800>' },
  { label: 'Lagoon', value: '<0.000, 0.600, 0.600>' },
  { label: 'Petrol', value: '<0.000, 0.373, 0.439>' },
  { label: 'Peacock', value: '<0.200, 0.600, 0.600>' },
  { label: 'Ceramic', value: '<0.000, 0.478, 0.651>' },
  { label: 'Seafoam', value: '<0.620, 0.875, 0.745>' },
  { label: 'Celadon', value: '<0.675, 0.875, 0.686>' },
  { label: 'Sage', value: '<0.737, 0.804, 0.667>' },
  { label: 'Fern', value: '<0.310, 0.475, 0.259>' },
  { label: 'Moss', value: '<0.467, 0.533, 0.337>' },
  { label: 'Hunter Green', value: '<0.208, 0.369, 0.231>' },
  { label: 'Pine', value: '<0.008, 0.380, 0.247>' },
  { label: 'Basil', value: '<0.329, 0.482, 0.282>' },
  { label: 'Cactus', value: '<0.353, 0.529, 0.333>' },
  { label: 'Shamrock', value: '<0.000, 0.620, 0.376>' },
  { label: 'Malachite', value: '<0.043, 0.855, 0.318>' },
  { label: 'Chlorophyll', value: '<0.290, 0.580, 0.000>' },
  { label: 'Pistachio', value: '<0.576, 0.773, 0.447>' },
  { label: 'Avocado', value: '<0.337, 0.510, 0.012>' },
  { label: 'Pear', value: '<0.820, 0.886, 0.192>' },
  { label: 'Wasabi', value: '<0.788, 0.831, 0.176>' },
  { label: 'Cucumber', value: '<0.000, 0.478, 0.247>' },
  { label: 'Lemon', value: '<1.000, 0.969, 0.000>' },
  { label: 'Canary', value: '<1.000, 0.937, 0.000>' },
  { label: 'Mustard', value: '<1.000, 0.859, 0.345>' },
  { label: 'Saffron', value: '<0.957, 0.769, 0.188>' },
  { label: 'Flax', value: '<0.933, 0.863, 0.510>' },
  { label: 'Butter', value: '<1.000, 0.898, 0.518>' },
  { label: 'Maize', value: '<0.984, 0.925, 0.365>' },
  { label: 'Dandelion', value: '<0.941, 0.882, 0.188>' },
  { label: 'Honey Gold', value: '<0.910, 0.647, 0.125>' },
  { label: 'Ochre', value: '<0.800, 0.467, 0.133>' },
  { label: 'Terracotta', value: '<0.886, 0.447, 0.357>' },
  { label: 'Sienna', value: '<0.627, 0.322, 0.176>' },
  { label: 'Umber', value: '<0.388, 0.220, 0.118>' },
  { label: 'Mahogany', value: '<0.294, 0.000, 0.000>' },
  { label: 'Walnut', value: '<0.400, 0.267, 0.133>' },
  { label: 'Chestnut', value: '<0.584, 0.271, 0.212>' },
  { label: 'Cedar', value: '<0.627, 0.322, 0.176>' },
  { label: 'Ginger', value: '<0.690, 0.396, 0.000>' },
  { label: 'Pumpkin', value: '<1.000, 0.459, 0.090>' },
  { label: 'Apricot', value: '<0.984, 0.808, 0.694>' },
  { label: 'Mango', value: '<1.000, 0.678, 0.000>' },
  { label: 'Papaya Orange', value: '<1.000, 0.494, 0.278>' },
  { label: 'Tangerine', value: '<0.949, 0.522, 0.000>' },
  { label: 'Persimmon', value: '<0.925, 0.345, 0.000>' },
  { label: 'Cantaloupe', value: '<1.000, 0.682, 0.478>' },
  { label: 'Nectarine', value: '<1.000, 0.580, 0.290>' },
  { label: 'Amethyst', value: '<0.600, 0.400, 0.800>' },
  { label: 'Lilac', value: '<0.784, 0.635, 0.784>' },
  { label: 'Wisteria', value: '<0.788, 0.627, 0.859>' },
  { label: 'Iris', value: '<0.353, 0.310, 0.812>' },
  { label: 'Heliotrope', value: '<0.875, 0.451, 1.000>' },
  { label: 'Periwinkle Purple', value: '<0.800, 0.600, 1.000>' },
  { label: 'Grape', value: '<0.443, 0.184, 0.443>' },
  { label: 'Eggplant', value: '<0.380, 0.251, 0.318>' },
  { label: 'Tyrian', value: '<0.400, 0.008, 0.235>' },
  { label: 'Royal Purple', value: '<0.471, 0.318, 0.663>' },
  { label: 'Alabaster', value: '<0.941, 0.922, 0.875>' },
  { label: 'Chalk', value: '<0.933, 0.933, 0.933>' },
  { label: 'Porcelain', value: '<0.925, 0.925, 0.894>' },
  { label: 'Bone', value: '<0.894, 0.855, 0.788>' },
  { label: 'Parchment', value: '<0.871, 0.816, 0.686>' },
  { label: 'Oyster', value: '<0.851, 0.820, 0.745>' },
  { label: 'Cream', value: '<1.000, 0.992, 0.816>' },
  { label: 'Eggshell', value: '<0.941, 0.918, 0.843>' },
  { label: 'Smoke', value: '<0.455, 0.463, 0.478>' },
  { label: 'Ash', value: '<0.690, 0.690, 0.690>' },
  { label: 'Graphite', value: '<0.251, 0.251, 0.251>' },
  { label: 'Charcoal', value: '<0.212, 0.212, 0.212>' },
  { label: 'Slate', value: '<0.439, 0.502, 0.565>' },
  { label: 'Pewter', value: '<0.580, 0.600, 0.608>' },
  { label: 'Iron', value: '<0.412, 0.443, 0.463>' },
  { label: 'Nickel', value: '<0.451, 0.451, 0.451>' },
  { label: 'Titanium', value: '<0.439, 0.478, 0.510>' },
  { label: 'Gunmetal', value: '<0.165, 0.204, 0.224>' },
  { label: 'Pure Red', value: '<1.000, 0.000, 0.000>' },
  { label: 'Bright Red', value: '<1.000, 0.100, 0.000>' },
  { label: 'Vivid Red', value: '<1.000, 0.000, 0.200>' },
  { label: 'Neon Red', value: '<1.000, 0.000, 0.100>' },
  { label: 'Ruby Red', value: '<1.000, 0.000, 0.350>' },
  { label: 'Laser Red', value: '<1.000, 0.100, 0.100>' },
  { label: 'Crimson Red', value: '<1.000, 0.000, 0.300>' },
  { label: 'Flame Red', value: '<1.000, 0.200, 0.000>' },
  { label: 'Scarlet Red', value: '<1.000, 0.050, 0.050>' },
  { label: 'Fire Red', value: '<1.000, 0.150, 0.000>' },
  { label: 'Bright Orange', value: '<1.000, 0.350, 0.000>' },
  { label: 'Neon Orange', value: '<1.000, 0.400, 0.000>' },
  { label: 'Vivid Orange', value: '<1.000, 0.500, 0.000>' },
  { label: 'Laser Orange', value: '<1.000, 0.450, 0.000>' },
  { label: 'Flame Orange', value: '<1.000, 0.250, 0.000>' },
  { label: 'Tangerine Orange', value: '<1.000, 0.600, 0.000>' },
  { label: 'Bright Amber', value: '<1.000, 0.700, 0.000>' },
  { label: 'Golden Orange', value: '<1.000, 0.650, 0.000>' },
  { label: 'Neon Amber', value: '<1.000, 0.750, 0.000>' },
  { label: 'Vivid Gold', value: '<1.000, 0.850, 0.000>' },
  { label: 'Pure Yellow', value: '<1.000, 1.000, 0.000>' },
  { label: 'Bright Yellow', value: '<1.000, 1.000, 0.100>' },
  { label: 'Laser Yellow', value: '<1.000, 1.000, 0.200>' },
  { label: 'Lemon Yellow', value: '<1.000, 0.950, 0.000>' },
  { label: 'Neon Lemon', value: '<0.900, 1.000, 0.000>' },
  { label: 'Acid Yellow', value: '<0.850, 1.000, 0.000>' },
  { label: 'Vivid Lime', value: '<0.700, 1.000, 0.000>' },
  { label: 'Neon Chartreuse', value: '<0.600, 1.000, 0.000>' },
  { label: 'Pure Green', value: '<0.000, 1.000, 0.000>' },
  { label: 'Bright Green', value: '<0.000, 1.000, 0.150>' },
  { label: 'Vivid Green', value: '<0.000, 0.950, 0.200>' },
  { label: 'Laser Green', value: '<0.100, 1.000, 0.100>' },
  { label: 'Neon Lime', value: '<0.300, 1.000, 0.000>' },
  { label: 'Acid Green', value: '<0.400, 1.000, 0.000>' },
  { label: 'Radioactive Green', value: '<0.200, 1.000, 0.000>' },
  { label: 'Toxic Lime', value: '<0.500, 1.000, 0.000>' },
  { label: 'Electric Green', value: '<0.000, 1.000, 0.400>' },
  { label: 'Neon Emerald', value: '<0.000, 1.000, 0.500>' },
  { label: 'Bright Jade', value: '<0.000, 0.900, 0.400>' },
  { label: 'Vivid Mint', value: '<0.000, 1.000, 0.650>' },
  { label: 'Bright Turquoise', value: '<0.000, 1.000, 0.750>' },
  { label: 'Neon Turquoise', value: '<0.000, 1.000, 0.800>' },
  { label: 'Laser Turquoise', value: '<0.000, 0.950, 0.850>' },
  { label: 'Vivid Teal', value: '<0.000, 0.900, 0.700>' },
  { label: 'Electric Aqua', value: '<0.000, 1.000, 0.900>' },
  { label: 'Bright Aqua', value: '<0.000, 1.000, 0.950>' },
  { label: 'Pure Cyan', value: '<0.000, 1.000, 1.000>' },
  { label: 'Bright Cyan', value: '<0.100, 1.000, 1.000>' },
  { label: 'Neon Cyan', value: '<0.000, 0.900, 1.000>' },
  { label: 'Laser Cyan', value: '<0.100, 0.900, 1.000>' },
  { label: 'Electric Cyan', value: '<0.200, 1.000, 1.000>' },
  { label: 'Glow Aqua', value: '<0.300, 1.000, 1.000>' },
  { label: 'Pure Blue', value: '<0.000, 0.000, 1.000>' },
  { label: 'Bright Blue', value: '<0.100, 0.100, 1.000>' },
  { label: 'Vivid Blue', value: '<0.000, 0.200, 1.000>' },
  { label: 'Electric Blue', value: '<0.000, 0.400, 1.000>' },
  { label: 'Ultra Blue', value: '<0.000, 0.100, 1.000>' },
  { label: 'Hyper Blue', value: '<0.200, 0.000, 1.000>' },
  { label: 'Royal Electric', value: '<0.300, 0.200, 1.000>' },
  { label: 'Glow Blue', value: '<0.300, 0.500, 1.000>' },
  { label: 'Bright Azure', value: '<0.000, 0.500, 1.000>' },
  { label: 'Vivid Azure', value: '<0.000, 0.400, 1.000>' },
  { label: 'Pure Violet', value: '<0.600, 0.000, 1.000>' },
  { label: 'Bright Violet', value: '<0.700, 0.000, 1.000>' },
  { label: 'Neon Violet', value: '<0.800, 0.000, 1.000>' },
  { label: 'Electric Violet', value: '<0.500, 0.000, 1.000>' },
  { label: 'Laser Violet', value: '<0.650, 0.000, 1.000>' },
  { label: 'Ultra Violet', value: '<0.450, 0.000, 1.000>' },
  { label: 'Bright Purple', value: '<0.700, 0.100, 1.000>' },
  { label: 'Neon Purple', value: '<0.800, 0.100, 1.000>' },
  { label: 'Electric Purple', value: '<0.600, 0.200, 1.000>' },
  { label: 'Vivid Purple', value: '<0.700, 0.000, 0.900>' },
  { label: 'Bright Indigo', value: '<0.400, 0.000, 1.000>' },
  { label: 'Laser Magenta', value: '<1.000, 0.000, 0.900>' },
  { label: 'Pure Magenta', value: '<1.000, 0.000, 1.000>' },
  { label: 'Bright Magenta', value: '<1.000, 0.100, 1.000>' },
  { label: 'Neon Magenta', value: '<1.000, 0.000, 0.800>' },
  { label: 'Electric Magenta', value: '<1.000, 0.000, 0.700>' },
  { label: 'Vivid Fuchsia', value: '<1.000, 0.000, 0.750>' },
  { label: 'Bright Fuchsia', value: '<1.000, 0.100, 0.800>' },
  { label: 'Laser Pink', value: '<1.000, 0.000, 0.600>' },
  { label: 'Neon Rose', value: '<1.000, 0.100, 0.500>' },
  { label: 'Electric Pink', value: '<1.000, 0.000, 0.500>' },
  { label: 'Hot Magenta', value: '<1.000, 0.000, 0.650>' },
  { label: 'Vivid Pink', value: '<1.000, 0.200, 0.600>' },
  { label: 'Bright Pink', value: '<1.000, 0.300, 0.700>' },
  { label: 'Neon Bubblegum', value: '<1.000, 0.300, 0.800>' },
  { label: 'Glow Pink', value: '<1.000, 0.400, 0.800>' },
  { label: 'Fluorescent Pink', value: '<1.000, 0.200, 0.700>' },
  { label: 'Gray', value: '<0.667, 0.667, 0.667>' },
  { label: 'Light Grey', value: '<0.827, 0.827, 0.827>' },
  { label: 'Dark Grey', value: '<0.663, 0.663, 0.663>' },
  { label: 'Dim Grey', value: '<0.412, 0.412, 0.412>' },
  { label: 'Aqua', value: '<0.000, 1.000, 1.000>' },
  { label: 'Turquois', value: '<0.633, 0.990, 0.957>' },
  { label: 'Aluminium', value: '<0.745, 0.745, 0.745>' },
  { label: 'Aluminum', value: '<0.745, 0.745, 0.745>' },
  { label: 'Lila', value: '<0.784, 0.635, 0.784>' },
  { label: 'Claret', value: '<0.502, 0.000, 0.251>' },
  { label: 'Golden', value: '<1.000, 0.843, 0.000>' },
  { label: 'Yellow-Green', value: '<0.604, 0.804, 0.196>' },
  { label: 'Blue-Green', value: '<0.000, 0.502, 0.502>' },
  { label: 'Red-Purple', value: '<0.502, 0.000, 0.251>' },
  { label: 'Off-White', value: '<0.961, 0.961, 0.863>' },
];

// RGB cycle speed steps - n is the raw value stored as "RGB:n" (encodeColorForOutput multiplies by 12 on export)
// Ordered slowest → fastest: slider fully filled = fastest = lowest exported number.
const RGB_SPEEDS = [
  { label: 'x0.005', n: 2000 },
  { label: 'x0.05',  n: 200  },
  { label: 'x0.1',   n: 100  },
  { label: 'x0.25',  n: 40   },
  { label: 'x0.5',   n: 20   },
  { label: 'x0.67',  n: 15   },
  { label: 'x1',     n: 10   },
  { label: 'x1.5',   n: 7    },
  { label: 'x2',     n: 5    },
  { label: 'x4',     n: 3    },
  { label: 'x10',    n: 1    },
];

// One extra particle layer (Sub 1-4). Same option set as the Principal layer.
// Nothing here is exported except, for Sub 1 only, enabled/texture/color which the
// editor mirrors into subparticles_* at save time. The rest is WIP scaffold.
const DEFAULT_SUBLAYER = () => ({
  enabled: null,
  texture: '',
  color_start_enabled: false, color_start: '<1.0, 1.0, 1.0>',
  color_end_enabled: false,   color_end: '<1.0, 1.0, 1.0>',
  duration: null,
  size_start: null, size_end: null,
  alpha_start: null, alpha_end: null,
  glow_start: null, glow_end: null,
  radius: null,
  pattern: '', accel: '',
  speed_min: null, speed_max: null,
  emissive: null, follow: null,
  count: null, rate: null, life: null,
});

const DEFAULT_OUTFIT = () => ({
  gender: 'Auto',
  animations_enabled: null,
  anim_priority: ANIM_PRIORITY_DEFAULT,
  replace_anim_enabled: null, replace_anim: REPLACE_ANIM_DEFAULT, replace_anim_duration: null,
  cover_enabled: null,
  cover_top: true, cover_top_size: COVER_SIZE_DEFAULT,
  cover_bottom: true, cover_bottom_size: COVER_SIZE_DEFAULT,
  skelfix_change: null,
  skelfix_reload: null,
  nudity_permission: null,
  hairstyle_permission: null,
  clothes_permission: null,
  accessories_permission: null,
  lock_ankles: null,
  pg_safe_mode: '',
  hover_enabled: false,
  hover: 1.0,
  bodyparts: Object.fromEntries(BODY_PARTS.map(p => [p, {
    enabled: false,
    normal: '', underwear: '',
    wear_anim: '', wear_time: '',
    remove_anim: '', remove_time: ''
  }])),
  particles_enabled: null,
  particles_texture: '',
  particles_duration: null,
  particles_color_start_enabled: false,
  particles_color_end_enabled: false,
  particles_color_start: '<1.0, 1.0, 1.0>',
  particles_color_end: '<1.0, 1.0, 1.0>',
  particles_radius: null,
  particles_alpha_start: null,
  particles_alpha_end: null,
  particles_glow_start: null,
  particles_glow_end: null,
  particles_size_start: null,
  particles_size_end: null,
  // Principal layer, "not yet working" params (WIP scaffold, not exported yet)
  particles_pattern: '',
  particles_accel: '',
  particles_speed_min: null,
  particles_speed_max: null,
  particles_emissive: null,
  particles_follow: null,
  particles_count: null,
  particles_rate: null,
  particles_life: null,
  subparticles_enabled: null,
  subparticles_texture: '',
  subparticles_color_enabled: false,
  subparticles_color: '<1.0, 1.0, 1.0>',
  // Extra particle layers (Sub 1-2). Only Sub 1's enabled/texture/color reach the HUD
  // today (via subparticles_* above); everything else here is WIP scaffold, local only.
  subLayers: [DEFAULT_SUBLAYER(), DEFAULT_SUBLAYER()],
  title_enabled: null,
  title_text: '',
  title_mode: null,
  title_scroll_size: 5,
  title_scroll_length: 5,    // visible characters (the HUD uses 20 when omitted)
  title_seq_duration: 2,     // seconds per message (the HUD uses 3 when omitted)
  title_auto_split: false,
  title_color_enabled: false,
  title_color: '<1.0, 1.0, 1.0>',
  biography: '',
  commands: '',
  tags: ''
});
