function t(key) { return (I18N[lang] && I18N[lang][key]) || I18N.en[key] || key; }

function setLang(l) {
  lang = l;
  document.getElementById('btn-en').classList.toggle('active', l === 'en');
  document.getElementById('btn-es').classList.toggle('active', l === 'es');
  applyTranslations();
  if (activeId) {
    saveActiveEditor();
    if (activeMode === 'group') renderGroupEditor(activeId);
    else renderEditor(activeId);
  }
  renderSidebar();
  // Load/Export button widths shift between languages, which moves Load's
  // right edge - re-measure the panel alignment (see init.js).
  if (typeof syncMainRightInset === 'function') syncMainRightInset();
}

function applyTranslations() {
  document.querySelectorAll('[data-t]').forEach(el => {
    el.textContent = t(el.getAttribute('data-t'));
  });
  document.querySelectorAll('[data-t-ph]').forEach(el => {
    el.placeholder = t(el.getAttribute('data-t-ph'));
  });
  document.querySelectorAll('[data-t-html]').forEach(el => {
    el.innerHTML = t(el.getAttribute('data-t-html'));
  });
  document.querySelectorAll('[data-t-title]').forEach(el => {
    el.title = t(el.getAttribute('data-t-title'));
  });
  const instrList = document.getElementById('instrList');
  if (instrList) {
    instrList.innerHTML = (INSTR[lang] || INSTR.en).map(fn => `<li>${fn()}</li>`).join('');
  }
}
