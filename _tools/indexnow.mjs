// Tells IndexNow search engines (Bing, Yandex, Seznam...) that pages changed, so they recrawl
// them now instead of waiting. Run it AFTER the push has gone live on GitHub Pages:
//
//   node _tools/indexnow.mjs              (every URL in sitemap.xml)
//   node _tools/indexnow.mjs /faq/ /      (only these paths)
//
// The key file 67aa111414e1bdb597a9e98228b8fb90.txt at the repo root proves the site is ours - don't delete or rename it.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const HOST = 'subbiclothes.com';
const KEY = '67aa111414e1bdb597a9e98228b8fb90';

const args = process.argv.slice(2);
const urls = args.length
  ? args.map(p => 'https://' + HOST + (p.startsWith('/') ? p : '/' + p))
  : [...fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);

const res = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host: HOST, key: KEY, keyLocation: 'https://' + HOST + '/' + KEY + '.txt', urlList: urls }),
});
console.log('IndexNow: HTTP ' + res.status + ' for ' + urls.length + ' URL(s)' + (res.status === 200 || res.status === 202 ? ' - accepted.' : ' - ' + (await res.text())));
