function openModal(id)  { document.getElementById(id).classList.add('open'); }
function closeModal(id) { document.getElementById(id).classList.remove('open'); }
function openUpload()   { buildLoadCatList(); openModal('uploadModal'); }

// Help: the section that is open right now first, then the general guide, then the
// remaining sections folded. From the All tab (or with nothing open) there is no
// "current" section, so the general guide leads.
function openHelp() {
  const topics = HELP[lang] || HELP.en;
  const current = activeId && topics[activeMainTab] ? activeMainTab : null;
  const topicHTML = (key, open) => `<details class="help-topic"${open ? ' open' : ''}>
      <summary><i class="fa-solid ${topics[key].icon}"></i><span>${topics[key].title}</span>${key === current ? `<em>${t('help_here')}</em>` : ''}</summary>
      <div class="help-topic-body">${topics[key].html}</div>
    </details>`;
  const others = Object.keys(topics).filter(k => k !== 'general' && k !== current);
  const body = document.getElementById('helpBody');
  body.innerHTML = (current ? topicHTML(current, true) : '') + topicHTML('general', true)
    + `<div class="help-other">${t('help_other')}</div>` + others.map(k => topicHTML(k, false)).join('');
  openModal('helpModal');
  body.scrollTop = 0;
}

// Category checkboxes for the Load modal's "Advanced options" (import only these
// categories). Same category set and gating as the paste-config modal.
function buildLoadCatList() {
  const host = document.getElementById('loadCatList');
  if (!host) return;
  const cats = [
    { key: 'settings',     label: t('sec_settings')  },
    { key: 'tags',         label: t('sec_tags')      },
    { key: 'bodyparts',    label: t('sec_bodyparts') },
    { key: 'particles',    label: t('sec_particles') },
    { key: 'subparticles', label: t('sec_subparticles') },
    { key: 'title',        label: t('sec_title')     },
    { key: 'biography',    label: t('sec_biography') },
    { key: 'commands',     label: t('sec_commands')  },
  ].filter(c => !(c.key === 'subparticles' && !featureOn('subparticles')))
   .filter(c => !(c.key === 'commands' && !featureOn('commands')));
  host.innerHTML = cats.map(c =>
    `<label class="paste-cat"><input type="checkbox" class="load-cat-chk" value="${c.key}" checked><span>${esc(c.label)}</span></label>`
  ).join('');
}

document.querySelectorAll('.modal-overlay').forEach(m => {
  m.addEventListener('click', e => { if (e.target === m) m.classList.remove('open'); });
});

document.addEventListener('click', e => {
  if (!e.target.closest('#emojiPickerPopup') && !e.target.closest('.emoji-open-btn'))
    if (typeof closeEmojiPicker === 'function') closeEmojiPicker();
});

document.addEventListener('keydown', e => {
  if (e.key === 'Escape')
    document.querySelectorAll('.modal-overlay.open').forEach(m => m.classList.remove('open'));
  if (e.key === 'Enter') {
    if (document.getElementById('addModal').classList.contains('open'))         confirmAdd();
    if (document.getElementById('renameModal').classList.contains('open'))      confirmRename();
    if (document.getElementById('addGroupModal').classList.contains('open'))    confirmAddGroup();
    if (document.getElementById('renameGroupModal').classList.contains('open')) confirmRenameGroup();
  }
});
