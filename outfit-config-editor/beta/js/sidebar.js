let dragSrcId = null;
let searchByTag = false;
let favoritesOnly = false;
let collapsedGroups = new Set();

function toggleGroup(id) {
  if (collapsedGroups.has(id)) collapsedGroups.delete(id);
  else collapsedGroups.add(id);
  renderSidebar();
}

function getFiltered() {
  const q = (document.getElementById('searchInput')?.value || '').toLowerCase().trim();
  const pool = favoritesOnly ? outfits.filter(o => o.favorite) : outfits;
  if (!q) return pool;
  if (searchByTag) {
    const queryTags = q.split(/\s+/).filter(Boolean);
    return pool.filter(o => {
      const outfitTags = (o.data.tags || '').toLowerCase().split(/\s+/).filter(Boolean);
      return queryTags.every(qt => outfitTags.some(ot => ot.includes(qt)));
    });
  }
  return pool.filter(o => o.name.toLowerCase().includes(q) || groupName(o).toLowerCase().includes(q));
}

function toggleSearchMode() {
  searchByTag = !searchByTag;
  document.getElementById('searchTagToggle').classList.toggle('active', searchByTag);
  document.getElementById('searchInput').placeholder = searchByTag ? 'Search tags…' : 'Search name…';
  renderSidebar();
}

// Star in the search box: narrows the list to favorites. Combines with the text search.
function toggleFavoritesOnly() {
  favoritesOnly = !favoritesOnly;
  document.getElementById('searchFavToggle').classList.toggle('active', favoritesOnly);
  renderSidebar();
}

/* ── RESIZABLE SIDEBAR ──
   The sidebar is resized by hand via the right-edge handle, replacing the old
   collapse "<" button. Drag it narrower than SIDEBAR_COLLAPSE_AT and it folds
   into a vertical "OUTFITS" label (content hidden). Width is persisted. The
   compact-names view stays a separate manual toggle (btnCompact). */
const SIDEBAR_WIDTH_KEY = 'subbi_sidebar_width_v1';
// Floor matches the mobile auto-collapsed rail width (app.css, ≤640px) - manual
// drag shouldn't be able to go narrower than what the responsive layout itself
// already considers "fully collapsed".
const SIDEBAR_MIN = 56;
const SIDEBAR_MAX = 460;
const SIDEBAR_COLLAPSE_AT = 130;
const SIDEBAR_NARROW_AT = 215;
const SIDEBAR_DEFAULT = 260;

// On a genuinely wide/large screen, a flat 260px default looks stuck/undersized
// next to all the unused space. Scale the "no saved preference" default with
// the viewport instead - only used when the user hasn't dragged/expanded the
// sidebar themselves (see initSidebarResize/onresize below), so it never
// fights a width the user actually picked.
function computeResponsiveSidebarDefault() {
  const w = window.innerWidth;
  if (w >= 1800) return 340;
  if (w > 1000) return 300;
  return SIDEBAR_DEFAULT;
}

// Just above the 1000px breakpoint (where app.css pins the sidebar at 210px)
// the sidebar can only be a little wider than that, and the cap grows with the
// window. Without it, crossing 1000px made the editor jump to MORE room as the
// window got smaller (sidebar back to 210px, right inset gone), so tables
// flipped to cards, back to a table, and to cards again while resizing.
const SIDEBAR_CAP_BASE = 210;
function sidebarCap() {
  return SIDEBAR_CAP_BASE + Math.max(0, window.innerWidth - 1000) * 0.3;
}

function applySidebarWidth(w) {
  w = Math.max(SIDEBAR_MIN, Math.min(SIDEBAR_MAX, sidebarCap(), Math.round(w)));
  const sb = document.querySelector('.sidebar');
  sb.style.width = w + 'px';
  sb.style.minWidth = w + 'px';
  const collapsed = w <= SIDEBAR_COLLAPSE_AT;
  sb.classList.toggle('sidebar-collapsed', collapsed);
  sb.classList.toggle('sidebar-narrow', !collapsed && w <= SIDEBAR_NARROW_AT);
  return w;
}

// Quick expand from the collapsed rail - restores a default sized for the
// current window, not a flat constant.
function expandSidebar() {
  const w = computeResponsiveSidebarDefault();
  applySidebarWidth(w);
  // The uncapped default, so a narrow window doesn't shrink it for good.
  try { localStorage.setItem(SIDEBAR_WIDTH_KEY, String(w)); } catch (e) {}
}

// Mobile-only "browse outfits" overlay: the sidebar is squeezed down to a bare
// icon rail below the 640px breakpoint (see app.css), so this opens the real
// sidebar - same list, same search/sort/compact controls - full-screen on top
// of everything. selectOutfit()/selectGroup() call closeMobileSidebar() once
// a pick is made; harmless to call it anywhere else, it's a no-op without the
// class present.
function openMobileSidebar() {
  document.querySelector('.sidebar')?.classList.add('sidebar-mobile-open');
}
function closeMobileSidebar() {
  document.querySelector('.sidebar')?.classList.remove('sidebar-mobile-open');
}

function initSidebarResize() {
  const sb = document.querySelector('.sidebar');
  const handle = document.getElementById('sidebarResizer');
  if (!sb || !handle) return;

  // The width the user picked (saved), else a default sized to the window.
  // Re-applied on every resize so the cap (sidebarCap) follows the window, and
  // the default keeps tracking it (e.g. maximizing the browser) until the user
  // picks a width.
  const preferred = () => {
    const saved = parseInt(localStorage.getItem(SIDEBAR_WIDTH_KEY), 10);
    return isNaN(saved) ? computeResponsiveSidebarDefault() : saved;
  };
  applySidebarWidth(preferred());
  window.addEventListener('resize', () => { if (!sb.classList.contains('resizing')) applySidebarWidth(preferred()); });

  let dragging = false, curW = null;
  const onMove = e => {
    if (!dragging) return;
    curW = applySidebarWidth(e.clientX - sb.getBoundingClientRect().left);
  };
  const onUp = () => {
    if (!dragging) return;
    dragging = false;
    sb.classList.remove('resizing');
    document.body.style.cursor = '';
    document.body.style.userSelect = '';
    if (curW != null) { try { localStorage.setItem(SIDEBAR_WIDTH_KEY, String(curW)); } catch (e) {} }
  };
  handle.addEventListener('mousedown', e => {
    e.preventDefault();
    dragging = true;
    sb.classList.add('resizing');
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
  });
  window.addEventListener('mousemove', onMove);
  window.addEventListener('mouseup', onUp);
}

function outfitItemHTML(o) {
  const g = o.data.gender || 'Neutral';
  const gc = g === 'Female' ? 'gb-female' : g === 'Male' ? 'gb-male' : 'gb-neutral';
  const tags = (o.data.tags || '').trim().split(/\s+/).filter(Boolean).slice(0, 10);
  const tagsHTML = tags.map(tag => {
    const col = tagColors[tag] || '';
    const s = col ? ` style="border-color:${col};color:${col}"` : '';
    return `<span class="outfit-tag-mini"${s}>${tag}</span>`;
  }).join('');
  return `<div class="outfit-item ${activeMode === 'outfit' && o.id === activeId ? 'active' : ''}"
    data-id="${o.id}"
    data-group-id="${o.groupId}"
    draggable="true"
    onclick="selectOutfit('${o.id}')"
    ondragstart="dragStart(event,'${o.id}')"
    ondragover="dragOver(event)"
    ondragleave="dragLeave(event)"
    ondrop="dragDrop(event,'${o.id}')"
    ondragend="dragEnd(event)">
    <i class="fa-solid fa-grip-vertical outfit-drag-handle"></i>
    <div class="outfit-item-info">
      <div class="outfit-item-name">${o.favorite ? '<i class="fa-solid fa-star outfit-favorite-mark"></i> ' : ''}${o.name}</div>
      <div class="outfit-item-meta">${esc(groupName(o))} · <span class="gender-badge ${gc}">${g}</span>${searchByTag && tagsHTML ? `<span class="outfit-tags-row">${tagsHTML}</span>` : ''}</div>
    </div>
  </div>`;
}

function groupHeaderHTML(g, itemsHTML, count) {
  const collapsed = collapsedGroups.has(g.id);
  const chevron = collapsed ? 'fa-chevron-right' : 'fa-chevron-down';
  const active = activeMode === 'group' && activeId === g.id ? 'group-header-active' : '';
  return `<div class="group-header ${active}" onclick="selectGroup('${g.id}')">` +
    `<i class="fa-solid ${chevron} group-chevron" onclick="event.stopPropagation();toggleGroup('${g.id}')"></i>` +
    `<i class="fa-solid fa-users" style="margin-right:5px;opacity:.6;"></i>${esc(g.name)}` +
    `<span class="group-count">${count}</span></div>` +
    (collapsed ? '' : itemsHTML);
}

function renderSidebar() {
  const list = document.getElementById('outfitList');
  list.classList.toggle('compact', compactSidebar);
  const filtered = getFiltered();

  if (!outfits.length && !groups.length) {
    list.innerHTML = `<div style="padding:20px;text-align:center;color:var(--text-dim);font-size:12px;letter-spacing:1px;">${t('empty_hint')}</div>`;
    return;
  }

  if (favoritesOnly && !filtered.length) {
    list.innerHTML = `<div style="padding:20px;text-align:center;color:var(--text-dim);font-size:13px;">${t('no_favorites')}</div>`;
    return;
  }

  if (groupByGroup) {
    const byGroup = {};
    filtered.forEach(o => { (byGroup[o.groupId] = byGroup[o.groupId] || []).push(o); });
    const sortedGroups = [...groups]
      .filter(g => !favoritesOnly || byGroup[g.id])   // groups without favorites would only add noise
      .sort((a, b) => a.name.localeCompare(b.name));
    if (!sortedGroups.length) {
      list.innerHTML = `<div style="padding:20px;text-align:center;color:var(--text-dim);font-size:12px;">No results</div>`;
      return;
    }
    list.innerHTML = sortedGroups.map(g => {
      const items = byGroup[g.id] || [];
      return groupHeaderHTML(g, items.map(outfitItemHTML).join(''), items.length);
    }).join('');
  } else {
    if (!filtered.length) {
      list.innerHTML = `<div style="padding:20px;text-align:center;color:var(--text-dim);font-size:12px;">No results</div>`;
      return;
    }
    list.innerHTML = filtered.map(outfitItemHTML).join('');
  }
}

function toggleCompact() {
  compactSidebar = !compactSidebar;
  document.getElementById('btnCompact').classList.toggle('btn-group-active', compactSidebar);
  renderSidebar();
}

let preSortOrder = null;

function sortOutfits() {
  saveActiveEditor();
  const btn = document.querySelector('[onclick="sortOutfits()"]');
  if (preSortOrder) {
    // Restore original order
    const map = Object.fromEntries(outfits.map(o => [o.id, o]));
    outfits = preSortOrder.map(id => map[id]).filter(Boolean);
    preSortOrder = null;
    btn && btn.classList.remove('btn-group-active');
  } else {
    // Save current order then sort
    preSortOrder = outfits.map(o => o.id);
    outfits.sort((a, b) =>
      (groupName(a) + '/' + a.name).toLowerCase().localeCompare((groupName(b) + '/' + b.name).toLowerCase())
    );
    btn && btn.classList.add('btn-group-active');
  }
  renderSidebar();
  saveToStorage();
}

/* ── DRAG TO REORDER ── */

function dragStart(e, id) {
  dragSrcId = id;
  e.dataTransfer.effectAllowed = 'move';
  // slight delay so the item doesn't instantly look dragged in the thumbnail
  setTimeout(() => {
    const el = document.querySelector(`.outfit-item[data-id="${id}"]`);
    if (el) el.classList.add('dragging');
  }, 0);
}

function dragOver(e) {
  e.preventDefault();
  e.dataTransfer.dropEffect = 'move';
  const item = e.currentTarget;
  if (item.dataset.id !== dragSrcId) item.classList.add('drag-over');
}

function dragLeave(e) {
  e.currentTarget.classList.remove('drag-over');
}

function dragDrop(e, targetId) {
  e.preventDefault();
  e.stopPropagation();
  e.currentTarget.classList.remove('drag-over');
  if (!dragSrcId || dragSrcId === targetId) return;

  const srcIdx = outfits.findIndex(o => o.id === dragSrcId);
  const tgtIdx = outfits.findIndex(o => o.id === targetId);
  if (srcIdx === -1 || tgtIdx === -1) return;

  // In grouped mode: only allow reorder within the same group
  if (groupByGroup && outfits[srcIdx].groupId !== outfits[tgtIdx].groupId) return;

  saveActiveEditor();
  const [item] = outfits.splice(srcIdx, 1);
  outfits.splice(tgtIdx, 0, item);
  // Manual reorder invalidates the saved pre-sort snapshot
  preSortOrder = null;
  const btn = document.querySelector('[onclick="sortOutfits()"]');
  btn && btn.classList.remove('btn-group-active');
  renderSidebar();
  saveToStorage();
}

function dragEnd(e) {
  e.currentTarget.classList.remove('dragging');
  // clean up any leftover drag-over highlights in case dragLeave misfired
  document.querySelectorAll('.outfit-item.drag-over').forEach(el => el.classList.remove('drag-over'));
  dragSrcId = null;
}
