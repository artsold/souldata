/*
 * souldatov-discogs: the Discogs shop for dj.souldatov.com.
 * Discogs answers inventory requests only with a key, and a key can't sit in a public page,
 * so this Worker keeps it (secret DISCOGS_TOKEN) and passes on the public part of the shop.
 *   GET /inventory?page=1   records for sale, newest first, 100 a page (cached 2 minutes)
 *   GET /releases/12345     a release's styles, genres and cover (cached a day)
 * Only the souldatov shop, only GET, only the fields a buyer can see on Discogs.
 */
const USER = 'souldatov';
const UA = 'SouldatovSite/1.0 +https://dj.souldatov.com';
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET, OPTIONS' };
const json = (body, status = 200, maxAge = 0) => new Response(JSON.stringify(body), {
  status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': `public, max-age=${maxAge}`, ...CORS } });

async function discogs(path, env) {
  const r = await fetch(`https://api.discogs.com${path}`, { headers: { 'User-Agent': UA, Authorization: `Discogs token=${token(env)}` } });
  if (!r.ok) {
    const h = ['retry-after', 'x-discogs-ratelimit', 'x-discogs-ratelimit-remaining'].map(k => r.headers.get(k) && `${k}: ${r.headers.get(k)}`).filter(Boolean);
    throw Object.assign(new Error(`Discogs ${r.status}${h.length ? ` (${h.join(', ')})` : ''}: ${(await r.text()).slice(0, 120)}`), { status: r.status });
  }
  return r.json();
}

// the key: secret DISCOGS_TOKEN (also read under the name it was first saved with)
const token = env => env.DISCOGS_TOKEN || env['Discogs-token'] || '';

const memo = new Map();

const routes = [
  [/^\/inventory$/, 120, async (m, url, env) => {
    const page = Math.min(50, Math.max(1, parseInt(url.searchParams.get('page') || '1', 10) || 1));
    const d = await discogs(`/users/${USER}/inventory?status=For%20Sale&per_page=100&page=${page}&sort=listed&sort_order=desc`, env);
    return {
      pagination: { page: d.pagination.page, pages: d.pagination.pages, items: d.pagination.items },
      listings: d.listings.filter(l => l.status === 'For Sale').map(l => ({
        uri: l.uri, condition: l.condition, sleeve_condition: l.sleeve_condition, posted: l.posted,
        price: l.price && { value: l.price.value, currency: l.price.currency },
        release: l.release && { id: l.release.id, artist: l.release.artist, title: l.release.title, format: l.release.format,
          year: l.release.year, thumbnail: l.release.thumbnail },
      })),
    };
  }],
  [/^\/releases\/(\d{1,12})$/, 86400, async (m, url, env) => {
    const r = await discogs(`/releases/${m[1]}`, env);
    return { styles: r.styles || [], genres: r.genres || [], images: (r.images || []).slice(0, 1).map(i => ({ uri: i.uri })) };
  }],
];

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') return new Response(null, { headers: CORS });
    if (request.method !== 'GET') return json({ message: 'GET only' }, 405);
    const url = new URL(request.url);
    for (const [re, maxAge, run] of routes) {
      const m = url.pathname.match(re);
      if (!m) continue;
      if (!token(env)) return json({ message: 'DISCOGS_TOKEN is not set on this Worker' }, 503);
      // kept in this Worker's memory (the Cache API does nothing on workers.dev), so a busy minute costs Discogs one request
      const key = `${url.pathname}?${url.searchParams.get('page') || ''}`, hit = memo.get(key);
      if (hit && Date.now() - hit.at < maxAge * 1000) return json(hit.body, 200, maxAge);
      try {
        const body = await run(m, url, env);
        if (memo.size > 500) memo.clear();
        memo.set(key, { at: Date.now(), body });
        return json(body, 200, maxAge);
      } catch (e) {
        return json({ message: e.message }, e.status === 404 ? 404 : 502);
      }
    }
    return json({ message: 'Not found. Try /inventory or /releases/<id>.' }, 404);
  },
};
