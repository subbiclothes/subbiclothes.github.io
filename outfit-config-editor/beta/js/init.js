// Prevent scroll from changing number input values
document.addEventListener('wheel', () => {
  if (document.activeElement.type === 'number') document.activeElement.blur();
}, { passive: true });

// Auto-save on input (debounced)
document.getElementById('mainPanel').addEventListener('input', () => {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => { saveActiveEditor(); saveToStorage(); }, 400);
});

// Hide "not yet working" options unless the URL opted in with ?wip (see WIP_ON).
if (typeof WIP_ON !== 'undefined' && !WIP_ON) document.body.classList.add('no-wip');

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
      ? 'Sandbox environment - data saved separately from your normal config'
      : 'Beta channel - preview features not yet in the public release';
    wordmark.appendChild(badge);
  }
}

// Bootstrap: restore from localStorage, or start empty
const restored = loadFromStorage();
loadTagColors();
if (typeof loadFavColors === 'function') loadFavColors();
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

// Click outside an open colour-preset dropdown closes it, keeping the current colour.
document.addEventListener('click', e => {
  if (e.target.closest('.color-field')) return;
  document.querySelectorAll('.color-preset-list').forEach(list => {
    if (list.style.display !== 'none' && typeof closeColorPresetMenu === 'function') {
      const field = list.closest('.color-field');
      if (field) closeColorPresetMenu(field);
    }
  });
});

// Close the body-part name combobox on an outside click, panel scroll, or Escape.
document.addEventListener('click', e => {
  if (!e.target.closest('.bp-combo') && !e.target.closest('#bpComboMenu')) {
    if (typeof closeBpCombo === 'function') closeBpCombo();
  }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && typeof closeBpCombo === 'function') closeBpCombo();
});
(function () {
  const mp = document.getElementById('mainPanel');
  if (mp) mp.addEventListener('scroll', () => { if (typeof closeBpCombo === 'function') closeBpCombo(); });
})();

// Help tooltips (? icons) - hover for mouse, click/focus for touch & keyboard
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

// Header hamburger menu (Load / Export), shown only at the mobile breakpoint.
function toggleHeaderMenu() {
  document.getElementById('headerMobileMenu')?.classList.toggle('open');
}
function closeHeaderMenu() {
  document.getElementById('headerMobileMenu')?.classList.remove('open');
}
document.addEventListener('click', e => {
  if (e.target.closest('#headerMobileMenu') || e.target.closest('#headerHamburgerBtn')) return;
  closeHeaderMenu();
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeHeaderMenu(); });

// Keeps the editor panel's right edge lined up with the Load button's right
// edge (not Export's, which sits further out) on wide screens - see the
// --main-right-inset consumer in app.css. Measured instead of a fixed guess
// because the Load/Export button widths shift with language (EN vs ES) and
// font metrics. No-ops once Load collapses into the mobile hamburger menu -
// there both header and panel just share the plain 28px padding again.
function syncMainRightInset() {
  const loadBtn = document.getElementById('headerLoadBtn');
  if (!loadBtn || getComputedStyle(loadBtn).display === 'none') {
    document.documentElement.style.removeProperty('--main-right-inset');
    return;
  }
  const inset = Math.max(28, Math.round(window.innerWidth - loadBtn.getBoundingClientRect().right));
  document.documentElement.style.setProperty('--main-right-inset', inset + 'px');
}
window.addEventListener('resize', syncMainRightInset);
window.addEventListener('load', syncMainRightInset);
document.fonts?.ready?.then(syncMainRightInset);
syncMainRightInset();
