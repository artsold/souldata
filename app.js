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
          (byStyle[s] ||= []).length < 14 && rec.cover && byStyle[s].push(rec);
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


/* ------------------------------------------------------------ without the collection (a private one needs
   DISCOGS_TOKEN): styles from the mixes' Mixcloud tags, the wall from the shop's and the mixes' covers */
const NOT_STYLES = /neringa ?fm|vinyl|radio|records|recordings|dj food|satta outside|genn bo|crate|female vocals|dubartis|club tropicana|oldies|retro|eclectic|groove|deep|lithuanian/i;
const STYLE_NAME = { 'trip hop': 'Trip Hop', 'trip-hop': 'Trip Hop', 'hip hop': 'Hip Hop', 'hiphop': 'Hip Hop', 'world music': 'World', 'latino': 'Latin', 'afro': 'Afrobeat', 'breakbeat': 'Breaks' };
function styleNames(tag) {
  return tag.split(/\s+-\s+|,/).map(t => t.trim()).filter(Boolean).filter(t => !NOT_STYLES.test(t) && t.split(/\s+/).length <= 2)
    .map(t => STYLE_NAME[t.toLowerCase()] || t.replace(/\b\w/g, c => c.toUpperCase()));
}
function fromMixes(mixes, shop) {
  const counts = {}, byStyle = {};
  for (const m of mixes?.items || []) {
    const seen = new Set();
    for (const tag of m.tags) for (const s of styleNames(tag)) {
      if (seen.has(s)) continue; seen.add(s);
      counts[s] = (counts[s] || 0) + 1;
      if (m.cover) (byStyle[s] ||= []).push({ artist: 'Mix', title: m.name, cover: m.cover, url: m.url });
    }
  }
  const styles = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, CONFIG.maxTags).map(([name, count]) => ({ name, count }));
  const covers = [...(shop?.items || []), ...(mixes?.items || [])].filter(x => x.cover)
    .map(x => ({ artist: x.artist || 'Mix', title: x.title || x.name, cover: x.cover, url: x.url }));
  return { fromMixes: true, total: mixes?.items.length || 0, styles, records: byStyle, recent: covers };
}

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
  if (!site.collection?.styles?.length) site.collection = fromMixes(site.mixes, site.shop);
  return site;
}

/* ------------------------------------------------------------ the deck: one Mixcloud player at the foot */
const deck = $('[data-player]');
let playingKey = '';
function play(key) {
  if (!key) return;
  playingKey = key;
  $('[data-player-frame]').src = `https://player-widget.mixcloud.com/widget/iframe/?hide_cover=1&mini=1&light=1&autoplay=1&feed=${encodeURIComponent(key)}`;
  deck.hidden = false;
  document.documentElement.classList.add('has-player');
  $$('.track').forEach(t => t.classList.toggle('is-playing', t.dataset.key === key));
}
$('[data-player-close]').addEventListener('click', () => {
  $('[data-player-frame]').src = 'about:blank';
  deck.hidden = true; playingKey = '';
  document.documentElement.classList.remove('has-player');
  $$('.track.is-playing').forEach(t => t.classList.remove('is-playing'));
});
document.addEventListener('click', e => {
  const b = e.target.closest('[data-play]');
  if (b) { e.preventDefault(); play(b.dataset.play); }
});

/* ------------------------------------------------------------ the crate */
// divider colours: card stock, one per style; light stock carries ink, dark stock carries paper
const STOCK = [
  ['var(--tab-tomato)', 'var(--sleeve)'], ['var(--tab-marigold)', 'var(--ink)'], ['var(--tab-moss)', 'var(--sleeve)'],
  ['var(--tab-pink)', 'var(--ink)'], ['var(--tab-cobalt)', 'var(--sleeve)'], ['var(--tab-lime)', 'var(--ink)'],
  ['var(--tab-teal)', 'var(--sleeve)'], ['var(--tab-sky)', 'var(--ink)'],
];
const noun = (col, n) => col.fromMixes ? (n === 1 ? 'mix' : 'mixes') : (n === 1 ? 'record' : 'records');
const label = r => r.artist === 'Mix' ? `Mix: ${r.title}` : `${r.artist} – ${r.title}`;
const SHOWN = 5;   // the front sleeve and four edges behind it

function bay(col, name, count, recs, stock) {
  const [c, on] = stock;
  const b = el('div', { className: 'bay' });
  b.setAttribute('role', 'listitem');
  b.style.setProperty('--c', c); b.style.setProperty('--on', on);
  const tab = el('button', { className: 'tab', type: 'button' }, [name, el('small', { textContent: fmt(count) })]);
  tab.setAttribute('aria-label', `${name}: ${fmt(count)} ${noun(col, count)}. Flip to the next one`);
  const inner = el('div', { className: 'stack__in' });
  b.append(tab, el('div', { className: 'stack' }, inner));
  let order = recs.slice();
  const draw = () => {
    inner.replaceChildren(...order.slice(0, SHOWN).map((r, k) => {
      const d = el('div', { className: 'rec' });
      d.dataset.k = k; d.style.setProperty('--k', k);
      const img = el('img', { src: r.cover, alt: k ? '' : (r.artist === 'Mix' ? `Cover of the mix ${r.title}` : `${r.artist}, ${r.title}`), loading: 'lazy', decoding: 'async' });
      if (k === 0) { const a = el('a', { href: r.url, title: label(r) }, img); d.append(a); }
      else { const s = el('span', {}, img); s.setAttribute('aria-hidden', 'true'); d.append(s); }
      return d;
    }));
  };
  const caption = () => $('[data-bin-caption]').textContent = `${name}, ${fmt(count)} ${noun(col, count)}. In front: ${label(order[0])}.`;
  tab.addEventListener('click', () => {
    if (order.length < 2) { caption(); return; }
    const front = inner.querySelector('.rec[data-k="0"]');
    const next = () => { order.push(order.shift()); draw(); caption(); };
    if (REDUCED || !front) return next();
    front.classList.add('is-flipping');
    setTimeout(next, 320);
  });
  b.addEventListener('mouseenter', caption);
  b.addEventListener('focusin', caption);
  draw();
  return b;
}

function crate(col) {
  if (!col) return;
  const styles = col.styles.filter(s => (col.records[s.name] || []).length).slice(0, 16);
  const max = Math.log(styles[0]?.count || 1), min = Math.log(styles[styles.length - 1]?.count || 1);
  const k = s => max === min ? .5 : (Math.log(s.count) - min) / (max - min);
  const bays = [];
  // the first compartment holds what came in last: the newest records in the collection, or the shop and the mixes
  bays.push(bay(col, 'New in', col.recent.length, col.recent.slice(0, 14), ['var(--ink)', 'var(--sleeve)']));
  styles.forEach((s, i) => {
    const b = bay(col, s.name, s.count, col.records[s.name], STOCK[i % STOCK.length]);
    const tab = b.querySelector('.tab');
    tab.style.setProperty('--h', `${Math.round(44 + k(s) * 30)}px`);
    tab.style.setProperty('--fs', `${(16 + k(s) * 6).toFixed(1)}px`);
    bays.push(b);
  });
  $('[data-bays]').replaceChildren(...bays);

  // the dig: scrolling into the crate fans the records in every compartment, as a hand riffles through them
  if (REDUCED) return;
  const row = $('[data-bays]');
  let ticking = false;
  const update = () => {
    ticking = false;
    const p = Math.min(1, Math.max(0, scrollY / (innerHeight * 0.6)));
    row.style.setProperty('--fan', `${(-12 - p * 16).toFixed(1)}px`);
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  update();
}

/* ------------------------------------------------------------ mixes: side A the newest, side B the radio archive */
const minutes = s => s ? `${Math.round(s / 60)} min` : '';
const year = d => d ? new Date(d).getFullYear() : '';
function cleanName(n) { return n.replace(/^Souldatov\s*[-–]\s*/i, '').replace(/:\s*SOULDATOV$/i, ''); }
function mixes(data) {
  const items = data?.items || [];
  const byKey = {};
  for (const m of items) { byKey[m.key] = m; try { byKey[decodeURIComponent(m.key)] = m; } catch {} }
  $('[data-mix-count]').textContent = `${items.length} mixes`;
  const isRadio = m => /bright-n-raw|neringa ?fm #|valandos/i.test(m.name);
  const sideA = items.filter(m => !isRadio(m)), sideB = items.filter(isRadio);
  const art = $('[data-mix-art]'), sleeve = $('.mixes__sleeve');
  const show = m => { if (m?.cover && art.getAttribute('src') !== m.cover) { art.src = m.cover; art.alt = ''; } };
  const side = (title, list, letter, more) => {
    const ol = el('ol', { className: 'tracks' }, list.map((m, i) => {
      const li = el('li', { className: 'track' });
      li.dataset.key = m.key;
      li.append(
        el('span', { className: 'track__pos', textContent: `${letter}${i + 1}` }),
        el('span', { className: 'track__name' }, [cleanName(m.name), el('small', { textContent: [year(m.created), m.tags.filter(t => !/neringa/i.test(t)).slice(0, 3).join(', ')].filter(Boolean).join(' · ') })]),
        el('span', { className: 'track__len', textContent: minutes(m.seconds) }),
      );
      const b = el('button', { className: 'track__play', type: 'button', innerHTML: '<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M2 1v12l10-6z"/></svg>' });
      b.dataset.play = m.key; b.setAttribute('aria-label', `Play ${cleanName(m.name)}`);
      li.append(b);
      li.addEventListener('mouseenter', () => { show(m); sleeve.classList.add('is-out'); });
      li.addEventListener('focusin', () => { show(m); sleeve.classList.add('is-out'); });
      return li;
    }));
    const wrap = el('div', { className: `side${more ? ' side--more' : ''}` }, [el('h3', { textContent: title }), ol]);
    if (more && list.length > 6) {
      const btn = el('button', { className: 'more', type: 'button', textContent: `Show all ${list.length} radio shows` });
      btn.setAttribute('aria-expanded', 'false');
      btn.addEventListener('click', () => {
        const open = wrap.classList.toggle('is-open');
        btn.setAttribute('aria-expanded', String(open));
        btn.textContent = open ? 'Show fewer' : `Show all ${list.length} radio shows`;
      });
      wrap.append(btn);
    }
    return wrap;
  };
  $('[data-sides]').replaceChildren(
    side('Side A: club nights, festivals and specials', sideA, 'A', false),
    side('Side B: radio on Neringa FM, 2009 to 2012', sideB, 'B', true),
  );
  $('[data-sides]').addEventListener('mouseleave', () => sleeve.classList.remove('is-out'));
  show(items[0]);
  const latest = items[0], btn = $('[data-play-latest]');
  if (latest) { $('[data-latest-name]').textContent = latest.name; btn.dataset.play = latest.key; btn.href = latest.url; }
  return byKey;
}

/* ------------------------------------------------------------ shop */
const price = it => it.price == null ? '' : new Intl.NumberFormat('en-GB', { style: 'currency', currency: it.currency || 'EUR', maximumFractionDigits: it.price % 1 ? 2 : 0 }).format(it.price);
const grade = s => (s || '').match(/\(([^)]+)\)/)?.[1] || s || '';
function shop(data) {
  if (!data) return;
  $('[data-shop-total]').textContent = `${fmt(data.total)} records`;
  $('[data-shop-link]').textContent = `See all ${fmt(data.total)} on Discogs`;
  $('[data-shop-link]').href = data.url;
  $('[data-shelf]').replaceChildren(...data.items.slice(0, 8).map(it => el('li', {}, el('a', { className: 'lp', href: it.url }, [
    el('span', { className: 'lp__art' }, el('img', { src: it.cover, alt: `${it.artist}, ${it.title}`, loading: 'lazy' })),
    el('span', { className: 'lp__sticker', textContent: price(it) }),
    el('span', { className: 'lp__name' }, [`${it.artist} – ${it.title}`, el('small', { textContent: [it.format, it.media && `record ${grade(it.media)}`, it.sleeve && `sleeve ${grade(it.sleeve)}`].filter(Boolean).join(' · ') })]),
  ]))));
}

/* ------------------------------------------------------------ events: the card file */
function events(list, byKey) {
  const mixOf = g => byKey[g.mix] || byKey[decodeURIComponent(g.mix || '')];
  $('[data-events]').replaceChildren(...list.map((g, i) => {
    const m = mixOf(g);
    const href = g.link || m?.url || (g.mix ? `https://www.mixcloud.com${g.mix}` : '');
    const kids = [
      el('span', { className: 'card__year', textContent: g.year ? String(g.year) : '' }),
      el('span', { className: 'card__name', textContent: g.title }),
      el('span', { className: 'card__place' }, [g.place || '', (g.poster || m?.cover) ? el('img', { src: g.poster || m.cover, alt: '', loading: 'lazy' }) : '']),
    ];
    const card = href ? el('a', { className: 'card', href }, kids) : el('div', { className: 'card' }, kids);
    card.style.setProperty('--c', STOCK[i % STOCK.length][0]);
    return el('li', {}, card);
  }));
}

/* ------------------------------------------------------------ go */
const site = await loadData();
crate(site.collection);
const byKey = mixes(site.mixes);
shop(site.shop);
events(site.posters || [], byKey);
document.documentElement.dataset.siteReady = '1';
