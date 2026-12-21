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

/* ── Run ── */
const changed = [];
for (const f of walk(ROOT)) if (bakeShell(f)) changed.push(rel(f));
if (await bakeChangelog()) changed.push('changelog/index.html');
if (bakeSitemap()) changed.push('sitemap.xml');
console.log(changed.length ? 'Baked:\n  ' + [...new Set(changed)].join('\n  ') : 'Nothing to bake (already up to date).');
