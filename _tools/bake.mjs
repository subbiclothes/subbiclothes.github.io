// Bakes JS-generated content into the static HTML so crawlers that don't run
// JavaScript (most AI/LLM crawlers) see it, then refreshes sitemap <lastmod>.
//
//   node _tools/bake.mjs          (run from anywhere, before committing)
//
// 1. Shell nav/footer: js/shell.js is executed in a sandbox for every page that
//    loads it, and its output is written between <!-- shell:nav --> / <!-- shell:footer -->
//    markers. shell.js skips its own injection when the baked markup is present,
//    so js/shell.js stays the single source of truth: edit it, then re-run this.
// 2. Changelog: the page's own renderer (inline script in changelog/index.html)
//    is executed against changelog/data.json and the default "Releases" view is
//    written between <!-- changelog:static --> markers. The page still re-renders
//    on load, so filters keep working.
// 3. sitemap.xml: <lastmod> per URL = today if the page has uncommitted changes,
//    otherwise its last commit date.
//
// The script is idempotent: running it twice produces no diff.

import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SKIP_DIRS = new Set(['.git', '.claude', 'node_modules', '_tools', 'outfit-config-editor']);
const SHELL_TAG = /<script src="\/js\/shell\.js"><\/script>/;

const rel = p => path.relative(ROOT, p).split(path.sep).join('/');
const read = p => fs.readFileSync(p, 'utf8');
const eolOf = s => (s.includes('\r\n') ? '\r\n' : '\n');
const withEol = (s, eol) => s.replace(/\r?\n/g, eol);

function writeIfChanged(file, content) {
  if (read(file) === content) return false;
  fs.writeFileSync(file, content, 'utf8');
  return true;
}

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.isDirectory()) { if (!SKIP_DIRS.has(e.name)) walk(path.join(dir, e.name), out); }
    else if (e.name.endsWith('.html')) out.push(path.join(dir, e.name));
  }
  return out;
}

/* Replaces the block between <!-- name --> and <!-- /name -->, or inserts a new one with insertFn. */
function upsertBlock(src, name, html, insertFn) {
  const eol = eolOf(src);
  const block = `<!-- ${name} -->${eol}${withEol(html, eol)}${eol}<!-- /${name} -->`;
  const re = new RegExp(`<!-- ${name} -->[\\s\\S]*?<!-- /${name} -->`);
  if (re.test(src)) return src.replace(re, () => block);
  return insertFn(src, block, eol);
}

/* ── 1. Shell ── */
const SHELL_JS = read(path.join(ROOT, 'js/shell.js'));

function renderShell(metas) {
  const out = {};
  const document = {
    querySelector(sel) {
      const m = /meta\[name="([^"]+)"\]/.exec(sel);
      return m && metas[m[1]] !== undefined ? { content: metas[m[1]] } : null;
    },
    querySelectorAll: () => [],
    getElementById: () => null,
    addEventListener() {},
    documentElement: {},
    body: { insertAdjacentHTML(pos, html) { out[pos] = html.trim(); } },
  };
  vm.runInNewContext(SHELL_JS, { document, window: {}, localStorage: { getItem: () => null, setItem() {} } });
  if (!out.afterbegin || !out.beforeend) throw new Error('shell.js did not produce nav/footer');
  return { nav: out.afterbegin, footer: out.beforeend };
}

function bakeShell(file) {
  let src = read(file);
  if (!SHELL_TAG.test(src)) return false;
  const metas = {};
  for (const m of src.matchAll(/<meta\s+name="(shell-[^"]+)"\s+content="([^"]*)"/g)) metas[m[1]] = m[2];
  const { nav, footer } = renderShell(metas);

  src = upsertBlock(src, 'shell:nav', nav, (s, block, eol) => {
    const body = /<body[^>]*>/.exec(s);
    if (!body) throw new Error(`${rel(file)}: no <body>`);
    const at = body.index + body[0].length;
    return s.slice(0, at) + eol + block + s.slice(at);
  });
  src = upsertBlock(src, 'shell:footer', footer, (s, block, eol) =>
    s.replace(SHELL_TAG, m => block + eol + '  ' + m));
  return writeIfChanged(file, src);
}

/* ── 2. Changelog ── */
async function bakeChangelog() {
  const file = path.join(ROOT, 'changelog/index.html');
  const src = read(file);
  const script = /<script src="\/js\/shell\.js"><\/script>\s*<script>([\s\S]*?)<\/script>/.exec(src);
  if (!script) throw new Error('changelog: renderer script not found');
  const data = JSON.parse(read(path.join(ROOT, 'changelog/data.json')));

  let html = null;
  const els = {
    timeline: { set innerHTML(v) { html = v; }, get innerHTML() { return html; } },
    clEmpty: { style: {} },
  };
  vm.runInNewContext(script[1], {
    document: { getElementById: id => els[id], querySelectorAll: () => [] },
    location: { search: '' },
    history: { replaceState() {} },
    URL, URLSearchParams, console,
    fetch: () => Promise.resolve({ json: () => Promise.resolve(data) }),
  });
  await new Promise(r => setTimeout(r, 0));
  if (!html) throw new Error('changelog: renderer produced nothing');

  const out = html.split('\n').map(l => l.trimEnd()).filter(l => l.trim() !== '').join('\n');
  if (!/<!-- changelog:static -->/.test(src)) throw new Error('changelog: <!-- changelog:static --> markers missing');
  return writeIfChanged(file, upsertBlock(src, 'changelog:static', out));
}

/* ── 3. Sitemap ── */
function gitDate(files) {
  const today = new Date().toISOString().slice(0, 10);
  let best = '';
  for (const f of files) {
    const dirty = execFileSync('git', ['status', '--porcelain', '--', f], { cwd: ROOT, encoding: 'utf8' }).trim();
    const d = dirty ? today : execFileSync('git', ['log', '-1', '--format=%cs', '--', f], { cwd: ROOT, encoding: 'utf8' }).trim();
    if (d > best) best = d;
  }
  return best || today;
}

function bakeSitemap() {
  const file = path.join(ROOT, 'sitemap.xml');
  const src = read(file);
  const eol = eolOf(src);
  const out = src.replace(/(<url>[\s\S]*?<loc>https:\/\/subbiclothes\.com\/([^<]*)<\/loc>)(\s*<lastmod>[^<]*<\/lastmod>)?/g,
    (m, head, urlPath) => {
      const page = (urlPath === '' ? '' : urlPath) + 'index.html';
      const deps = [page];
      if (urlPath === 'changelog/') deps.push('changelog/data.json');
      if (!fs.existsSync(path.join(ROOT, page))) throw new Error(`sitemap: ${page} not found`);
      return `${head}${eol}    <lastmod>${gitDate(deps)}</lastmod>`;
    });
  return writeIfChanged(file, out);
}

/* ── 4. Guide chapters (official-guide-rev/chapters.json) ──
   Every page under the guide folder carries <!-- guide:topnav|sidebar|mobilenav|pager|footer -->
   markers; their content is rendered here from chapters.json so the chapter list, numbering and
   prev/next links live in one place. */
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function bakeGuide() {
  const cfgFile = path.join(ROOT, 'official-guide-rev/chapters.json');
  if (!fs.existsSync(cfgFile)) return [];
  const cfg = JSON.parse(read(cfgFile));
  const ch = cfg.chapters;
  const url = c => cfg.base + (c.slug ? c.slug + '/' : '');
  const num = c => ch.filter(x => x.slug).indexOf(c) + 1;

  const chapterLinks = cur => {
    let out = '', group = null;
    for (const c of ch) {
      const here = c === cur ? ' class="active" aria-current="page"' : '';
      if (!c.slug) { out += `<a href="${url(c)}"${here}><i class="fa-solid ${c.icon}" aria-hidden="true"></i> ${esc(c.title)}</a>\n`; continue; }
      if (c.group !== group) { group = c.group; out += `<div class="sidebar-label">${esc(group)}</div>\n`; }
      out += `<a href="${url(c)}"${here}><span class="ch-num">${num(c)}</span> ${esc(c.title)}</a>\n`;
    }
    return out + `<div class="sidebar-divider"></div>\n<a href="/commands-guide/">Full commands reference <i class="fa-solid fa-arrow-right" aria-hidden="true"></i></a>`;
  };

  const topnav = `<a class="skip-link" href="#main">Skip to content</a>
<nav class="site-nav" id="site-nav">
  <div class="nav-inner">
    <a href="/" class="site-logo">
      <div class="logo-icon"><img src="/img/subbiclothes_logo.png" width="34" height="34" alt="" aria-hidden="true"></div>
      <div class="logo-wordmark"><b>SUBBI</b><span class="logo-pink">CLOTHES</span><span class="logo-sub">${esc(cfg.guideTitle)}</span></div>
    </a>
    <div class="nav-links">
      <a href="/">Home</a>
      <a href="${cfg.base}">Guide</a>
      <a href="/faq/">FAQ</a>
      <a href="/outfit-config-editor/">Config Editor</a>
      <a href="/r/mp" class="nav-cta">Marketplace <i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i></a>
    </div>
    <button class="nav-hamburger" id="nav-hamburger" onclick="toggleMobileNav()" aria-label="Menu" aria-expanded="false" aria-controls="nav-mobile">
      <i class="fa-solid fa-bars" id="nav-hamburger-icon" aria-hidden="true"></i>
    </button>
  </div>
  <div class="nav-mobile" id="nav-mobile" aria-hidden="true">
    <a href="/">Home</a>
    <a href="${cfg.base}">Guide</a>
    <a href="/faq/">FAQ</a>
    <a href="/outfit-config-editor/">Config Editor</a>
    <a href="/r/mp" class="nav-cta">Marketplace <i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i></a>
  </div>
</nav>`;

  const footer = `<footer class="site-footer">
  <div class="footer-inner">
    <div class="footer-brand">SUBBI<span>CLOTHES</span></div>
    <p>Questions? Message <strong>Souwind</strong> or <strong>Aratx</strong> in Second Life (English or Spanish), or join the <a href="/r/discord">Discord</a>.</p>
    <p>Guide for <strong>${esc(cfg.version)}</strong> &nbsp;·&nbsp; Last revised: ${esc(cfg.revised)}</p>
  </div>
</footer>
<script src="${cfg.base}rev.js"></script>`;

  const changed = [];
  const dir = path.join(ROOT, 'official-guide-rev');
  for (const c of ch) {
    const file = path.join(dir, c.slug, 'index.html');
    if (!fs.existsSync(file)) continue;
    let src = read(file);
    if (!/<!-- guide:sidebar -->/.test(src)) continue;
    const i = ch.indexOf(c), prev = ch[i - 1], next = ch[i + 1];
    const mobile = `<details class="guide-mobilenav">
  <summary><i class="fa-solid fa-list" aria-hidden="true"></i> Chapters${c.slug ? ' · ' + esc(c.title) : ''}</summary>
  <nav class="sidebar-nav" aria-label="Guide chapters">
${chapterLinks(c)}
  </nav>
</details>`;
    const pager = `<nav class="pager" aria-label="Previous and next chapter">
${prev ? `  <a class="pager-prev" href="${url(prev)}"><span>Previous</span>${esc(prev.title)}</a>` : '  <span></span>'}
${next ? `  <a class="pager-next" href="${url(next)}"><span>Next</span>${esc(next.title)}</a>` : '  <span></span>'}
</nav>`;
    const blocks = {
      'guide:topnav': topnav,
      'guide:sidebar': `<nav class="sidebar-nav" aria-label="Guide chapters">\n${chapterLinks(c)}\n</nav>`,
      'guide:mobilenav': mobile,
      'guide:notice': cfg.notice ? `<div class="version-note" role="note"><i class="fa-solid fa-code-branch" aria-hidden="true"></i><p>${cfg.notice}</p></div>` : '',
      'guide:pager': pager,
      'guide:footer': footer,
    };
    for (const [name, html] of Object.entries(blocks)) {
      if (!new RegExp(`<!-- ${name} -->`).test(src)) throw new Error(`${rel(file)}: missing <!-- ${name} --> markers`);
      src = upsertBlock(src, name, html);
    }
    if (writeIfChanged(file, src)) changed.push(rel(file));
  }
  return changed;
}

/* ── Run ── */
const changed = [];
for (const f of walk(ROOT)) if (bakeShell(f)) changed.push(rel(f));
changed.push(...bakeGuide());
if (await bakeChangelog()) changed.push('changelog/index.html');
if (bakeSitemap()) changed.push('sitemap.xml');
console.log(changed.length ? 'Baked:\n  ' + [...new Set(changed)].join('\n  ') : 'Nothing to bake (already up to date).');
