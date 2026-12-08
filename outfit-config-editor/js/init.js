// Prevent scroll from changing number input values
document.addEventListener('wheel', () => {
  if (document.activeElement.type === 'number') document.activeElement.blur();
}, { passive: true });

// Auto-save on input (debounced)
document.getElementById('mainPanel').addEventListener('input', () => {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => { saveActiveEditor(); saveToStorage(); }, 400);
});

// Channel banner (beta / test). Stable shows nothing.
if (typeof OCE_CHANNEL !== 'undefined' && OCE_CHANNEL !== 'stable') {
  const label = OCE_CHANNEL.toUpperCase();
  document.title = '[' + label + '] ' + document.title;
  const wordmark = document.querySelector('.logo-wordmark');
  if (wordmark) {
    const badge = document.createElement('span');
    badge.className = 'test-env-badge env-' + OCE_CHANNEL;
    badge.textContent = label;
    badge.title = OCE_CHANNEL === 'test'
      ? 'Sandbox environment — data saved separately from your normal config'
      : 'Beta channel — preview features not yet in the public release';
    wordmark.appendChild(badge);
  }
}

// Bootstrap: restore from localStorage, or start empty
const restored = loadFromStorage();
loadTagColors();
if (typeof loadTextureLibrary === 'function' && featureOn('texturePicker')) loadTextureLibrary();
if (restored && outfits.length) {
  renderSidebar();
  selectOutfit(outfits[0].id);
} else {
  renderSidebar();
}
applyTranslations();
if (!featureOn('groupChain')) { const _ch = document.querySelector('.chain-hint'); if (_ch) _ch.style.display = 'none'; }
initSidebarResize();

document.addEventListener('click', () => closeApplyMenu());

// Help tooltips (? icons) — hover for mouse, click/focus for touch & keyboard
document.addEventListener('mouseover', e => {
  const icon = e.target.closest('.help-icon');
  if (icon) showHelpTip(icon);
});
document.addEventListener('mouseout', e => {
  if (e.target.closest('.help-icon')) hideHelpTip();
});
document.addEventListener('focusin', e => {
  const icon = e.target.closest('.help-icon');
  if (icon) showHelpTip(icon);
});
document.addEventListener('focusout', e => {
  if (e.target.closest('.help-icon')) hideHelpTip();
});
document.addEventListener('click', e => {
  const icon = e.target.closest('.help-icon');
  if (icon) { e.stopPropagation(); showHelpTip(icon); return; }
  hideHelpTip();
});
