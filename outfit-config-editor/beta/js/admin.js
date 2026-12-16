/* ══════════════════════════════════════════════════════════════════════
   TEST / ADMIN TOOLS  -  only injected in test mode (?test or ?env=test)
   ──────────────────────────────────────────────────────────────────────
   A dev-only floating panel for seeding and stress-testing the editor. It
   operates on the SAME in-memory model + localStorage as the app, but in test
   mode that's the isolated "_test" namespace (see storage.js), so nothing here
   touches a real config. Does nothing at all outside test mode.
   ══════════════════════════════════════════════════════════════════════ */
(function () {
  if (typeof OCE_TEST_MODE === 'undefined' || !OCE_TEST_MODE) return;

  /* ── Random helpers ── */
  const _ar = a => a[Math.floor(Math.random() * a.length)];
  const _ai = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
  const _af = (min, max, dec) => +(Math.random() * (max - min) + min).toFixed(dec);
  const _ac = p => Math.random() < p;                 // "a chance" of p
  const _tri = () => { const r = Math.random(); return r < 0.4 ? true : r < 0.7 ? false : null; };
  const _color = () => `<${_af(0,1,3)}, ${_af(0,1,3)}, ${_af(0,1,3)}>`;
  const _uid = () => 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16);
  });

  const GROUP_NAMES  = ['Anime','Cyberpunk','Gothic','Casual','Fantasy','Neko','Mecha','Vampire','Fairy','Punk','Kawaii','Retro','Steampunk','Demon','Angel','Pirate','Witch','Royal','Street','Beach','#Hidden','Himeko','Pony','Legacy'];
  const OUTFIT_NAMES = ['Casual','Formal','Swimsuit','Winter','Summer','Gym','Maid','Nurse','School','Party','Night','Dragon','Shark','Bunny','Star','Moon','Sweet','Dark','Neon','Classic','Elegant','Sporty','Cozy','Wild','Royal','Secret','Lucky','Frost','Ember','Shadow','Simple (Cat)','Bad Girl','#WIP'];
  const TAGS   = ['cute','dark','formal','casual','seasonal','rp','public','private','wip','fav','summer','winter','spooky','festive','daily'];
  const LAYERS = ['hat','shirt','jacket','pants','skirt','shoes','gloves','belt','socks','dress','top','bottom','boots','scarf'];
  const TITLES = ['♥ {outfit} ♥','{avatar}','RP mode','Do not disturb','✨ Shiny ✨','{outfit} - {range}m','Hello|World|Foo','Catgirl mode on'];
  const BIOS   = ['A mysterious wanderer.','Loves long walks on the grid.','RP only - please ask first.','Just vibing.','Here for a good time, not a long time.',''];

  const EXAMPLE_CHAIN = '#Dog!/{dog?}, #Feral Cat/{Cat}, Pony/{Deer,Pony}, Anime/{Witch,Bunnysuit,RockNRoll,Nya!,Shark,White,Skully,#Taco,Catfish,Gothic,Summer Dress very longer name,Commonie,School,Cute Dress,Military,Swimsuit,Dragon,Casual-Black,Bad Girl,Xmas,Uni,Elegant,Space Nun,#Sou,Egyptian,Simple (Cat),Demon,Casual-Pastel,Maid,Nightgown,Sweet,FunNight,School Gym,Swag,Gura,#BASIC BUILD}, #Legacy/{WIP,Default}, #Bunny/{Test_purposes,Just Bunny}, #Tests/{3-BOM-loadorder,4-BOM-loadorder,5-BOM-loadorder,#Undeform Outfit,#All-Fols,2-BOM-loadorder (good one)}, Himeko/{Casual,Gym,Maid,Swimsuit,BunnySuit}';

  let _seq = 0;
  const _id = () => 'o_' + Date.now() + '_' + (_seq++) + '_' + Math.random().toString(36).slice(2, 6);

  function _texture() {
    if (typeof TEXTURE_LIBRARY !== 'undefined' && TEXTURE_LIBRARY.length && _ac(0.6)) return _ar(TEXTURE_LIBRARY).uuid;
    return _ac(0.5) ? _uid() : _ar(['water_splash','sparkle','hearts','smoke','stars']);
  }
  function _randTags() {
    if (!_ac(0.6)) return '';
    const set = new Set();
    for (let i = _ai(1, 4); i > 0; i--) set.add(_ar(TAGS));
    return [...set].join(' ');
  }

  /* ── Random data for one outfit/group (covers every exported field) ── */
  function randomData() {
    const d = DEFAULT_OUTFIT();
    d.gender = _ar(['Auto','Neutral','Female','Male']);
    d.animations_enabled = _tri();
    d.skelfix_change = _tri();
    d.skelfix_reload = _tri();
    d.nudity_permission = _tri();
    d.hairstyle_permission = _tri();
    d.clothes_permission = _tri();
    d.accessories_permission = _tri();
    d.lock_ankles = _tri();
    d.pg_safe_mode = _ar(['','Dress me','Replace Avatar','Back Home','Block Nudity']);
    if (_ac(0.5)) { d.hover_enabled = true; d.hover = _af(-3, 3, 3); }

    BODY_PARTS.forEach(p => {
      if (!_ac(0.45)) return;
      d.bodyparts[p] = {
        enabled: true,
        normal: _ar(LAYERS),
        underwear: _ac(0.5) ? _ar(LAYERS) : '',
        wear_anim: _ac(0.4) ? 'wear_' + p : '',
        wear_time: _ac(0.4) ? _af(0.5, 3, 1) : '',
        remove_anim: _ac(0.4) ? 'rem_' + p : '',
        remove_time: _ac(0.4) ? _af(0.5, 3, 1) : ''
      };
    });

    if (_ac(0.55)) {
      d.particles_enabled = _tri();
      d.particles_texture = _ac(0.7) ? _texture() : '';
      d.particles_duration = _ac(0.5) ? _ai(1, 10) : null;
      if (_ac(0.6)) {
        d.particles_color_start_enabled = true; d.particles_color_start = _color();
        if (_ac(0.5)) { d.particles_color_end_enabled = true; d.particles_color_end = _color(); }
      }
      if (_ac(0.4)) {
        d.particles_radius = _af(0.1, 1, 2);
        d.particles_alpha_start = _af(0, 1, 2); d.particles_alpha_end = _af(0, 1, 2);
        d.particles_glow_start = _af(0, 1, 2);  d.particles_glow_end = _af(0, 1, 2);
        d.particles_size_start = _af(0.1, 2, 2); d.particles_size_end = _af(0.1, 2, 2);
      }
    }

    if (_ac(0.4)) {
      d.subparticles_enabled = _tri();
      d.subparticles_texture = _ac(0.7) ? _texture() : '';
      if (_ac(0.6)) { d.subparticles_color_enabled = true; d.subparticles_color = _color(); }
    }

    if (_ac(0.5)) {
      d.title_enabled = _tri();
      d.title_text = _ar(TITLES);
      if (_ac(0.4)) { d.title_color_enabled = true; d.title_color = _ac(0.5) ? 'RGB:' + _ai(1, 20) : _color(); }
      if (_ac(0.3)) d.title_mode = _ar(['sequential', 'scroll']);
    }

    if (_ac(0.4)) d.biography = _ar(BIOS);

    if (_ac(0.4)) {
      const segs = [];
      for (let i = _ai(1, 3); i > 0; i--) segs.push('/' + _ai(1, 999) + ' ' + _ar(['on','off','state 1','reset','hello there','mode 2']));
      d.commands = segs.join(';;');
    }

    d.tags = _randTags();
    return d;
  }

  /* ── Mutations ── */
  function uniqueOutfitName(groupId, base) {
    let name = base, i = 2;
    while (outfits.some(o => o.groupId === groupId && o.name === name)) name = base + ' ' + (i++);
    return name;
  }
  function uniqueGroupName(base) {
    let name = base, i = 2;
    while (groups.some(g => g.name === name)) name = base + ' ' + (i++);
    return name;
  }

  function generateStructure() {
    const ng = Math.max(1, Math.min(50,  parseInt(document.getElementById('adminNG').value) || 3));
    const no = Math.max(0, Math.min(100, parseInt(document.getElementById('adminNO').value) || 5));
    for (let i = 0; i < ng; i++) {
      const g = findOrCreateGroupByName(uniqueGroupName(_ar(GROUP_NAMES)));
      if (_ac(0.5)) { g.data = randomData(); g.groupTags = _randTags(); }
      for (let j = 0; j < no; j++) {
        outfits.push({ id: _id(), groupId: g.id, name: uniqueOutfitName(g.id, _ar(OUTFIT_NAMES)), favorite: _ac(0.15), data: randomData() });
      }
    }
    afterChange();
    notify(`Generated ${ng} group(s) × ${no} outfit(s)`);
  }

  function addRandomOutfit() {
    let gid = null;
    if (activeId) {
      if (activeMode === 'group' && groups.find(g => g.id === activeId)) gid = activeId;
      else { const o = outfits.find(x => x.id === activeId); if (o) gid = o.groupId; }
    }
    if (!gid) { if (!groups.length) findOrCreateGroupByName(_ar(GROUP_NAMES)); gid = groups[0].id; }
    const id = _id();
    outfits.push({ id, groupId: gid, name: uniqueOutfitName(gid, _ar(OUTFIT_NAMES)), favorite: false, data: randomData() });
    afterChange();
    selectOutfit(id);
  }

  function addRandomGroup() {
    const g = findOrCreateGroupByName(uniqueGroupName(_ar(GROUP_NAMES)));
    g.data = randomData(); g.groupTags = _randTags();
    afterChange();
    notify('Added group "' + g.name + '"');
  }

  function randomizeActive() {
    if (!activeId) { notify('No active editor', 'warning'); return; }
    if (activeMode === 'group') {
      const g = groups.find(x => x.id === activeId); if (!g) return;
      g.data = randomData(); g.groupTags = _randTags();
    } else {
      const o = outfits.find(x => x.id === activeId); if (!o) return;
      o.data = randomData();
    }
    saveToStorage();
    (activeMode === 'group' ? renderGroupEditor : renderEditor)(activeId);
    renderSidebar();
    updateStats();
    notify('Randomized current');
  }

  function randomizeAll() {
    outfits.forEach(o => { o.data = randomData(); });
    groups.forEach(g => { g.data = randomData(); g.groupTags = _randTags(); });
    afterChange(true);
    notify('Randomized ' + (outfits.length + groups.length) + ' entities');
  }

  function wipeAll() {
    if (!confirm('Delete ALL groups and outfits? (test namespace only)')) return;
    outfits = []; groups = []; activeId = null;
    const ec = document.getElementById('editorContainer'); if (ec) ec.style.display = 'none';
    const es = document.getElementById('emptyState');      if (es) es.style.display = '';
    saveToStorage();
    renderSidebar();
    updateStats();
    notify('Wiped all');
  }

  function goChannel(ch) {
    const base = location.origin + location.pathname;
    location.href = ch === 'stable' ? base : base + '?' + ch;
  }

  function copyState() {
    const dump = JSON.stringify({ outfits, groups, tagColors }, null, 2);
    navigator.clipboard.writeText(dump)
      .then(() => notify('State copied (' + outfits.length + ' outfits, ' + groups.length + ' groups)'))
      .catch(() => notify('Copy failed', 'warning'));
  }

  function restoreState() {
    const txt = prompt('Paste a state JSON dump ({outfits,groups,tagColors}):');
    if (!txt) return;
    try {
      const obj = JSON.parse(txt);
      if (Array.isArray(obj.outfits)) outfits = obj.outfits;
      if (Array.isArray(obj.groups))  groups  = obj.groups;
      if (obj.tagColors) { Object.assign(tagColors, obj.tagColors); saveTagColors(); }
      activeId = null;
      afterChange();
      notify('State restored');
    } catch (e) { notify('Invalid JSON', 'warning'); }
  }

  function seedExampleChain() { importGroupChain(EXAMPLE_CHAIN); updateStats(); }

  function seedExampleConfig() {
    fetch('data/example.config', { cache: 'no-store' })
      .then(r => r.ok ? r.text() : null)
      .then(txt => { if (txt) { parseConfig(txt); updateStats(); } else notify('example.config not found', 'warning'); })
      .catch(() => notify('Could not load example.config', 'warning'));
  }

  // After a structural change: persist, re-render sidebar + active editor, and
  // keep something selected so the editor isn't left dangling.
  function afterChange() {
    saveToStorage();
    renderSidebar();
    if (activeId) {
      if (activeMode === 'group' && groups.find(g => g.id === activeId)) renderGroupEditor(activeId);
      else if (outfits.find(o => o.id === activeId)) renderEditor(activeId);
      else activeId = null;
    }
    if (!activeId && outfits.length) selectOutfit(outfits[0].id);
    updateStats();
  }

  function updateStats() {
    const el = document.getElementById('adminStats');
    if (el) el.textContent = `${groups.length} groups · ${outfits.length} outfits`;
  }

  /* ── Panel UI ── */
  function toggle() {
    const p = document.getElementById('adminPanel');
    if (!p) return;
    p.classList.toggle('open');
    if (p.classList.contains('open')) updateStats();
  }

  function init() {
    const btn = (label, fn, cls) => {
      const b = document.createElement('button');
      b.className = 'admin-btn' + (cls ? ' ' + cls : '');
      b.textContent = label;
      b.addEventListener('click', fn);
      return b;
    };
    const groupBox = (title, nodes) => {
      const box = document.createElement('div'); box.className = 'admin-group';
      const h = document.createElement('div'); h.className = 'admin-group-title'; h.textContent = title;
      box.appendChild(h); nodes.forEach(n => box.appendChild(n));
      return box;
    };

    const panel = document.createElement('div');
    panel.id = 'adminPanel';
    panel.className = 'admin-panel';

    const head = document.createElement('div');
    head.className = 'admin-head';
    head.innerHTML = '<span><i class="fa-solid fa-flask"></i> TEST TOOLS</span>';
    const close = document.createElement('button');
    close.className = 'admin-close'; close.innerHTML = '&times;';
    close.addEventListener('click', toggle);
    head.appendChild(close);
    panel.appendChild(head);

    const body = document.createElement('div');
    body.className = 'admin-body';

    // Generate
    const row = document.createElement('div');
    row.className = 'admin-row';
    row.innerHTML = '<label>Groups</label><input type="number" id="adminNG" value="3" min="1" max="50"><label>× Outfits</label><input type="number" id="adminNO" value="5" min="0" max="100">';
    body.appendChild(groupBox('Generate', [
      row,
      btn('Generate random groups + outfits', generateStructure),
      btn('+ Random outfit (active group)', addRandomOutfit),
      btn('+ Random group', addRandomGroup),
    ]));

    // Randomize
    body.appendChild(groupBox('Randomize fields', [
      btn('Randomize current editor', randomizeActive),
      btn('Randomize ALL entities', randomizeAll),
    ]));

    // Seed
    body.appendChild(groupBox('Seed', [
      btn('Load example group chain', seedExampleChain),
      btn('Load example.config', seedExampleConfig),
    ]));

    // Debug
    body.appendChild(groupBox('Debug', [
      btn('Copy state JSON', copyState),
      btn('Restore state (paste)', restoreState),
    ]));

    // Channel
    const chanRow = document.createElement('div');
    chanRow.className = 'admin-chan-row';
    ['stable', 'beta', 'test'].forEach(ch => {
      const b = document.createElement('button');
      b.className = 'admin-btn' + (ch === OCE_CHANNEL ? ' admin-chan-active' : '');
      b.textContent = ch === OCE_CHANNEL ? ch + ' ✓' : ch;
      b.addEventListener('click', () => goChannel(ch));
      chanRow.appendChild(b);
    });
    body.appendChild(groupBox('Channel', [chanRow]));

    // Danger
    body.appendChild(groupBox('Danger', [
      btn('Wipe ALL outfits & groups', wipeAll, 'admin-danger'),
    ]));

    const stats = document.createElement('div');
    stats.className = 'admin-stats'; stats.id = 'adminStats';
    body.appendChild(stats);

    panel.appendChild(body);

    const fab = document.createElement('button');
    fab.id = 'adminFab';
    fab.className = 'admin-fab';
    fab.title = 'Test tools';
    fab.innerHTML = '<i class="fa-solid fa-flask"></i>';
    fab.addEventListener('click', toggle);

    document.body.appendChild(panel);
    document.body.appendChild(fab);
    updateStats();
  }

  // Scripts load at the end of <body>, so the DOM is already parsed.
  init();
})();
