/*
 * Souldatov: fills the page from data/site.json (written nightly by scripts/fetch-data.mjs).
 * While that file is missing it asks the Discogs and Mixcloud APIs directly from the browser.
 */
const CONFIG = { discogs: 'souldatov', mixcloud: 'souldatov', maxTags: 40, shopItems: 9 };
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const el = (tag, props = {}, kids = []) => {
  const n = Object.assign(document.createElement(tag), props);
  for (const k of [].concat(kids)) n.append(k);
  return n;
};
const getJSON = url => fetch(url).then(r => { if (!r.ok) throw new Error(`${r.status} ${url}`); return r.json(); });
const fmt = n => n.toLocaleString('en-GB');

/* ------------------------------------------------------------ data: the nightly file, else the APIs */
const live = {
  async collection(user) {
    const counts = {}, byStyle = {}, recent = [];
    let page = 1, pages = 1, total = 0;
    do {
      const d = await getJSON(`https://api.discogs.com/users/${encodeURIComponent(user)}/collection/folders/0/releases?per_page=100&page=${page}&sort=added&sort_order=desc`);
      pages = Math.min(d.pagination.pages, 20); total = d.pagination.items;
      for (const rel of d.releases) {
        const b = rel.basic_information || {};
        const rec = { artist: (b.artists || []).map(a => a.name.replace(/ \(\d+\)$/, '')).join(', '), title: b.title,
                      year: b.year || null, cover: b.cover_image || b.thumb, url: `https://www.discogs.com/release/${b.id}` };
        if (recent.length < 48 && rec.cover) recent.push(rec);
        for (const s of b.styles || []) {
          counts[s] = (counts[s] || 0) + 1;
          (byStyle[s] ||= []).length < 6 && rec.cover && byStyle[s].push(rec);
        }
      }
    } while (++page <= pages);
    const styles = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, CONFIG.maxTags).map(([name, count]) => ({ name, count }));
    return { user, total, styles, records: byStyle, recent };
  },
  async shop(user) {
    const d = await getJSON(`https://api.discogs.com/users/${encodeURIComponent(user)}/inventory?status=For%20Sale&per_page=${CONFIG.shopItems}&sort=listed&sort_order=desc`);
    return {
      user, total: d.pagination.items, url: `https://www.discogs.com/seller/${encodeURIComponent(user)}/profile`,
      items: d.listings.map(l => ({ artist: l.release?.artist || '', title: l.release?.title || '', format: l.release?.format || '',
        year: l.release?.year || null, media: l.condition, sleeve: l.sleeve_condition, price: l.price?.value, currency: l.price?.currency,
        url: l.uri, cover: l.release?.thumbnail || '' })),
    };
  },
  async mixes(user, keys) {
    const own = await getJSON(`https://api.mixcloud.com/${encodeURIComponent(user)}/cloudcasts/?limit=100`).then(d => d.data).catch(() => []);
    const list = [...own];
    for (const key of keys) if (!list.some(m => m.key === key)) list.push(await getJSON(`https://api.mixcloud.com${key}`).catch(() => null));
    return {
      user, url: `https://www.mixcloud.com/${user}/`,
      items: list.filter(Boolean).sort((a, b) => new Date(b.created_time) - new Date(a.created_time)).map(m => ({
        key: m.key, name: m.name, url: m.url, created: m.created_time, seconds: m.audio_length,
        tags: (m.tags || []).map(t => t.name), cover: m.pictures?.extra_large || m.pictures?.large || '' })),
    };
  },
};

async function loadData() {
  const site = await getJSON('data/site.json').catch(() => ({}));
  const mixKeys = $$('[data-mix]').map(n => n.dataset.mix);
  const jobs = [
    ['collection', () => live.collection(CONFIG.discogs)],
    ['shop', () => live.shop(CONFIG.discogs)],
    ['mixes', () => live.mixes(CONFIG.mixcloud, mixKeys)],
  ];
  await Promise.all(jobs.map(async ([k, run]) => {
    if (!site[k]) site[k] = await run().catch(e => (console.warn(k, e), null));
  }));
  site.posters = await getJSON('data/posters.json').catch(() => []);
  return site;
}

/* ------------------------------------------------------------ the player: one Mixcloud widget at the foot */
const player = $('[data-player]');
function play(key) {
  if (!key) return;
  const src = `https://player-widget.mixcloud.com/widget/iframe/?hide_cover=1&mini=1&light=1&autoplay=1&feed=${encodeURIComponent(key)}`;
  $('[data-player-frame]').src = src;
  player.hidden = false;
  document.documentElement.classList.add('has-player');
}
$('[data-player-close]').addEventListener('click', () => {
  $('[data-player-frame]').src = 'about:blank';
  player.hidden = true;
  document.documentElement.classList.remove('has-player');
});
document.addEventListener('click', e => {
  const b = e.target.closest('[data-play]');
  if (b) { e.preventDefault(); play(b.dataset.play); }
});

/* ------------------------------------------------------------ hero: the wall of covers and its parallax */
function coverWall(recs) {
  const wall = $('[data-cover-wall]');
  if (!wall || !recs.length) return;
  const cols = 8, per = 6;
  wall.replaceChildren();
  for (let c = 0; c < cols; c++) {
    const col = el('div', { className: 'cover-wall__col' });
    col.dataset.speed = String([0.12, -0.08, 0.2, -0.04, 0.16, -0.1, 0.06, -0.14][c]);
    for (let i = 0; i < per; i++) {
      const r = recs[(c * per + i) % recs.length];
      col.append(el('img', { src: r.cover, alt: '', decoding: 'async' }));
    }
    wall.append(col);
  }
  if (REDUCED) return;
  const colsEls = $$('.cover-wall__col', wall);
  let ticking = false;
  const update = () => {
    ticking = false;
    const y = Math.min(scrollY, innerHeight * 1.2);
    for (const col of colsEls) col.style.transform = `translate3d(0, ${(-y * Number(col.dataset.speed)).toFixed(1)}px, 0)`;
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  update();
}

/* ------------------------------------------------------------ records: the tag cloud and the covers */
function coverItem(r) {
  return el('li', {}, el('a', { href: r.url, className: 'cover', title: `${r.artist} – ${r.title}` }, [
    el('img', { src: r.cover, alt: `${r.artist}, ${r.title}`, loading: 'lazy' }),
  ]));
}

function showStyle(col, name) {
  const list = $('[data-style-records]');
  const recs = name ? (col.records[name] || []) : col.recent.slice(0, 6);
  $('[data-style-name]').textContent = name
    ? `${name}: ${fmt(col.styles.find(s => s.name === name)?.count || recs.length)} records`
    : 'Newest in the collection';
  list.replaceChildren(...recs.slice(0, 6).map(coverItem));
  $$('.tagcloud--item').forEach(t => t.classList.toggle('is-on', t.textContent === name));
}

let cloud;
function drawCloud(col) {
  const host = $('[data-cloud]');
  const styles = col.styles.slice(0, innerWidth < 640 ? 24 : col.styles.length);
  if (!host || !styles.length || !window.TagCloud) return;
  const max = Math.log(styles[0].count), min = Math.log(styles[styles.length - 1].count);
  const size = s => 0.85 + (max === min ? 0.5 : (Math.log(s.count) - min) / (max - min)) * 1.65;
  const build = () => {
    const box = host.getBoundingClientRect();
    const radius = Math.max(120, Math.min(box.width, box.height) / 2 - 70);
    if (cloud) cloud.destroy();
    host.replaceChildren();
    cloud = TagCloud(host, styles.map(s => s.name), {
      radius, maxSpeed: REDUCED ? 'slow' : 'normal', initSpeed: REDUCED ? 'slow' : 'normal', direction: 135, keep: true,
      useContainerInlineStyles: true,
    });
    if (REDUCED) cloud.pause();
    $$('.tagcloud--item', host).forEach((n, i) => {
      const s = styles[i];
      n.style.fontSize = `${size(s).toFixed(2)}em`;
      n.title = `${fmt(s.count)} records`;
      n.tabIndex = 0;
      n.setAttribute('role', 'button');
    });
  };
  build();
  let w = host.clientWidth;
  new ResizeObserver(() => { if (Math.abs(host.clientWidth - w) > 40) { w = host.clientWidth; build(); } }).observe(host);
  const pick = n => showStyle(col, n.classList.contains('is-on') ? null : n.textContent);
  host.addEventListener('click', e => { const n = e.target.closest('.tagcloud--item'); if (n) pick(n); });
  host.addEventListener('keydown', e => {
    const n = e.target.closest('.tagcloud--item');
    if (n && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); pick(n); }
  });
}

function records(col) {
  if (!col) return;
  $('[data-total]').textContent = `${fmt(col.total)} records`;
  $('[data-collection-link]').href = `https://www.discogs.com/user/${encodeURIComponent(col.user)}/collection`;
  coverWall(col.recent);
  drawCloud(col);
  showStyle(col, null);
}

/* ------------------------------------------------------------ mixes */
const length = s => s ? `${Math.round(s / 60)} min` : '';
const month = d => d ? new Date(d).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }) : '';
function mixes(data) {
  const items = data?.items || [];
  const norm = k => { try { return decodeURIComponent(k || ''); } catch { return k || ''; } };
  const byKey = Object.fromEntries(items.flatMap(m => [[m.key, m], [norm(m.key), m]]));
  for (const step of $$('[data-mix]')) {
    const m = byKey[step.dataset.mix] || byKey[norm(step.dataset.mix)];
    const fig = document.querySelector(`img[data-mix-cover="${CSS.escape(step.dataset.mix)}"]`);
    if (fig && m.cover) fig.src = m.cover;
    const meta = [month(m.created), length(m.seconds)].filter(Boolean).join(', ');
    if (meta && !$('.mix-meta', step)) $('p', step).prepend(el('span', { className: 'mix-meta' }, `${meta}. `));
  }
  const latest = items[0];
  const btn = $('[data-play-latest]');
  if (latest) { $('[data-latest-name]').textContent = latest.name; btn.dataset.play = latest.key; btn.href = latest.url; }
  return byKey;
}

/* ------------------------------------------------------------ shop */
const price = it => it.price == null ? '' : new Intl.NumberFormat('en-GB', { style: 'currency', currency: it.currency || 'EUR' }).format(it.price);
const cond = it => [it.media && `Record ${it.media.replace(/ \(.+\)/, '')}`, it.sleeve && `sleeve ${it.sleeve.replace(/ \(.+\)/, '')}`].filter(Boolean).join(', ');
function shop(data) {
  if (!data) return;
  $('[data-shop-total]').textContent = `${fmt(data.total)} records`;
  $('[data-shop-link]').href = data.url;
  const [first, ...rest] = data.items;
  if (first) {
    const a = $('[data-shop-feature]');
    a.href = first.url;
    const img = $('[data-feature-img]');
    img.src = first.cover; img.alt = `${first.artist}, ${first.title}`;
    $('[data-feature-title]').textContent = `${first.artist} – ${first.title}`;
    $('[data-feature-meta]').textContent = [first.format, first.year, cond(first)].filter(Boolean).join(' · ');
    $('[data-feature-price]').textContent = price(first);
  }
  $('[data-shop-rows]').replaceChildren(...rest.slice(0, 5).map(it => el('li', {}, el('a', { href: it.url, className: 'shop-row' }, [
    el('img', { src: it.cover, alt: '', loading: 'lazy' }),
    el('span', { className: 'rows__name' }, [`${it.artist} – ${it.title}`, el('small', {}, [it.format, cond(it)].filter(Boolean).join(' · '))]),
    el('span', { className: 'rows__value' }, price(it)),
  ]))));
}

/* ------------------------------------------------------------ gigs and posters */
function gigs(list, mixByKey) {
  const ol = $('[data-gigs]'), img = $('[data-poster-img]');
  const mixOf = g => mixByKey[g.mix] || mixByKey[decodeURIComponent(g.mix || '')];
  const picture = g => g.poster || mixOf(g)?.cover || '';
  const show = g => {
    const src = picture(g);
    if (!src) return;
    img.src = src; img.alt = g.poster ? `Poster: ${g.title}` : `Cover of the mix from ${g.title}`;
    img.classList.toggle('is-poster', !!g.poster);
  };
  ol.replaceChildren(...list.map((g, i) => {
    const href = g.link || mixOf(g)?.url || (g.mix ? `https://www.mixcloud.com${g.mix}` : '');
    const body = [el('span', { className: 'gig__year' }, g.year ? String(g.year) : '–'),
                  el('span', { className: 'gig__name' }, [g.title, g.place ? el('small', {}, g.place) : ''])];
    const row = href ? el('a', { href, className: 'gig' }, body) : el('div', { className: 'gig' }, body);
    row.addEventListener('mouseenter', () => show(g));
    row.addEventListener('focus', () => show(g));
    return el('li', {}, row);
  }));
  const firstWithPicture = list.find(picture);
  if (firstWithPicture) show(firstWithPicture);
  else $('.poster-frame').hidden = true;
}

/* ------------------------------------------------------------ go */
const site = await loadData();
records(site.collection);
const mixByKey = mixes(site.mixes);
shop(site.shop);
gigs(site.posters || [], mixByKey);
document.documentElement.dataset.siteReady = '1';
