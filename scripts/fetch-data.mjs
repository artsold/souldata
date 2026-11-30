#!/usr/bin/env node
/*
 * Pulls the site's data into data/site.json and the cover pictures into data/img/.
 *   - Discogs collection: style counts for the tag cloud, a few records per style, the newest covers
 *   - Discogs shop: records for sale (marketplace inventory)
 *   - Mixcloud: the mixes on the account, plus the extra mixes listed in data/config.json
 *
 * Run: node scripts/fetch-data.mjs            (Node 18+; no packages)
 * Optional env: DISCOGS_TOKEN (a personal token from discogs.com/settings/developers: higher rate limit,
 * and it reads a private collection of the token's owner).
 * The GitHub Action in .github/workflows/data.yml runs it every night and commits the result.
 */
import { mkdir, readFile, writeFile, readdir, unlink } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const DATA = path.join(ROOT, 'data');
const IMG = path.join(DATA, 'img');
const config = JSON.parse(await readFile(path.join(DATA, 'config.json'), 'utf8'));
const UA = 'SouldatovSite/1.0 +https://github.com/artsold/souldata';
const TOKEN = process.env.DISCOGS_TOKEN || '';

const sleep = ms => new Promise(r => setTimeout(r, ms));

async function getJSON(url, headers = {}) {
  for (let attempt = 0; attempt < 5; attempt++) {
    const r = await fetch(url, { headers: { 'User-Agent': UA, ...headers } });
    if (r.status === 429) { await sleep(5000 * (attempt + 1)); continue; }
    if (!r.ok) throw new Error(`${r.status} ${url}`);
    return r.json();
  }
  throw new Error(`rate limited: ${url}`);
}

function discogs(pathAndQuery) {
  const headers = TOKEN ? { Authorization: `Discogs token=${TOKEN}` } : {};
  // 25 requests a minute without a token, 60 with one
  return sleep(TOKEN ? 1100 : 2500).then(() => getJSON(`https://api.discogs.com${pathAndQuery}`, headers));
}

const keep = new Set();
async function saveImage(url) {
  if (!url || /spacer\.gif/.test(url)) return '';
  const name = createHash('sha1').update(url).digest('hex').slice(0, 16) + '.jpg';
  keep.add(name);
  const file = path.join(IMG, name);
  try { await readFile(file); return `data/img/${name}`; } catch {}
  try {
    const r = await fetch(url, { headers: { 'User-Agent': UA } });
    if (!r.ok) return url;
    await writeFile(file, Buffer.from(await r.arrayBuffer()));
    return `data/img/${name}`;
  } catch { return url; }
}

const artistName = a => (a || []).map(x => x.name.replace(/ \(\d+\)$/, '')).join(', ');

async function collection(user) {
  const counts = {}, byStyle = {}, recent = [];
  let page = 1, pages = 1, total = 0;
  do {
    const d = await discogs(`/users/${encodeURIComponent(user)}/collection/folders/0/releases?per_page=100&page=${page}&sort=added&sort_order=desc`);
    pages = d.pagination.pages; total = d.pagination.items;
    for (const rel of d.releases) {
      const b = rel.basic_information || {};
      const rec = { id: b.id, artist: artistName(b.artists), title: b.title, year: b.year || null,
                    cover: b.cover_image || b.thumb || '', url: `https://www.discogs.com/release/${b.id}` };
      if (recent.length < 48 && rec.cover) recent.push(rec);
      for (const s of b.styles || []) {
        counts[s] = (counts[s] || 0) + 1;
        (byStyle[s] ||= []).length < 14 && rec.cover && byStyle[s].push(rec);
      }
    }
    console.log(`collection page ${page}/${pages}`);
  } while (++page <= pages);

  const styles = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, config.maxTags || 40)
    .map(([name, count]) => ({ name, count }));
  for (const r of recent) r.cover = await saveImage(r.cover);
  const records = {};
  for (const s of styles) {
    records[s.name] = [];
    for (const r of byStyle[s.name] || []) records[s.name].push({ ...r, cover: await saveImage(r.cover) });
  }
  return { user, total, styles, records, recent };
}

async function shop(user) {
  const d = await discogs(`/users/${encodeURIComponent(user)}/inventory?status=For%20Sale&per_page=${config.shopItems || 9}&sort=listed&sort_order=desc`);
  const items = [];
  for (const l of d.listings) {
    const rel = l.release || {};
    let cover = rel.thumbnail || '';
    try {   // the inventory only carries a 150px thumbnail; the release has the full cover
      const full = await discogs(`/releases/${rel.id}`);
      cover = full.images?.[0]?.uri || cover;
    } catch {}
    items.push({
      artist: rel.artist || '', title: rel.title || '', format: rel.format || '', year: rel.year || null,
      media: l.condition || '', sleeve: l.sleeve_condition || '',
      price: l.price?.value ?? null, currency: l.price?.currency || '',
      url: l.uri, cover: await saveImage(cover),
    });
  }
  return { user, total: d.pagination.items, url: `https://www.discogs.com/seller/${encodeURIComponent(user)}/profile`, items };
}

async function mixes(user, extraKeys) {
  const own = await getJSON(`https://api.mixcloud.com/${encodeURIComponent(user)}/cloudcasts/?limit=100`);
  const list = [...own.data];
  for (const key of extraKeys || []) {
    if (list.some(m => m.key === key)) continue;
    try { list.push(await getJSON(`https://api.mixcloud.com${key}`)); } catch (e) { console.warn('mixcloud', key, e.message); }
  }
  list.sort((a, b) => new Date(b.created_time) - new Date(a.created_time));
  const out = [];
  for (const m of list) {
    out.push({
      key: m.key, name: m.name, url: m.url, created: m.created_time, seconds: m.audio_length || null,
      tags: (m.tags || []).map(t => t.name), cover: await saveImage(m.pictures?.extra_large || m.pictures?.large || ''),
    });
  }
  return { user, url: `https://www.mixcloud.com/${encodeURIComponent(user)}/`, items: out };
}

await mkdir(IMG, { recursive: true });
const prev = await readFile(path.join(DATA, 'site.json'), 'utf8').then(JSON.parse).catch(() => ({}));
const site = { updated: new Date().toISOString() };
for (const [key, run] of [
  ['collection', () => collection(config.discogs)],
  ['shop', () => shop(config.discogs)],
  ['mixes', () => mixes(config.mixcloud, config.extraMixes)],
]) {
  try { site[key] = await run(); }
  catch (e) {
    console.warn(`${key}: ${e.message}; keeping the previous data`);
    site[key] = prev[key] || null;
    for (const v of JSON.stringify(prev[key] || {}).matchAll(/data\/img\/([0-9a-f]{16}\.jpg)/g)) keep.add(v[1]);
  }
}
await writeFile(path.join(DATA, 'site.json'), JSON.stringify(site, null, 1));
for (const f of await readdir(IMG)) if (!keep.has(f)) await unlink(path.join(IMG, f));
console.log('data/site.json written');
