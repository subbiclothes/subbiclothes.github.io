/* ══════════════════════════════════════════════════════════════════════
   FEATURE GATES  (per release channel - see OCE_CHANNEL in storage.js)
   ──────────────────────────────────────────────────────────────────────
   Each key lists the channels where that feature is VISIBLE. New work ships to
   'beta' + 'test' first; the public 'stable' page only shows a feature once it's
   added here. To release a feature to everyone when the matching HUD version is
   out, just add 'stable' to its list - e.g. hover: ['stable','beta','test'].
   A feature not listed here is treated as always-on.
   ══════════════════════════════════════════════════════════════════════ */
const FEATURE_CHANNELS = {
  hover:         ['beta', 'test'],   // avatar hover-height override
  subparticles:  ['stable', 'beta', 'test'],   // secondary particle layer - HUD reads it (no longer WIP)
  commands:      ['beta', 'test'],   // per-outfit/group chat commands
  texturePicker: ['beta', 'test'],   // image browser for texture fields
  groupChain:    ['beta', 'test'],   // quick "Group/{A,B}, …" scaffold import
};

function featureOn(name) {
  const chans = FEATURE_CHANNELS[name];
  if (!chans) return true;                     // unlisted → always available
  return chans.indexOf(OCE_CHANNEL) !== -1;
}
