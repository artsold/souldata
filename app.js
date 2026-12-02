/*
 * Souldatov: fills the page from data/site.json (written nightly by scripts/fetch-data.mjs), then asks
 * Discogs for the shop as it is now, so a record listed, sold or repriced shows on the next visit.
 * While that file is missing it asks the Discogs and Mixcloud APIs for everything.
 */
// shopApi: the Worker in worker/discogs.js, which holds the Discogs key (Discogs no longer shows a shop without one)
const CONFIG = { discogs: 'souldatov', mixcloud: 'souldatov', maxTags: 16, shopApi: 'https://souldatov-discogs.artiom-soldatov.workers.dev' };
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
  // the shop as it is now: one inventory request per 100 listings. Styles and saved covers come from the
  // nightly snapshot (matched by listing) and data/releases.json (by release); only a release neither knows
  // is asked about, a few at most, and the Worker keeps answers for two minutes.
  async shop(user, snap) {
    const known = new Map((snap?.items || []).map(it => [it.url, it]));
    const cache = await getJSON('data/releases.json').catch(() => ({}));
    const listings = [];
    let page = 1, pages = 1, total = 0;
    do {
      const d = await getJSON(`${CONFIG.shopApi}/inventory?page=${page}`);
      pages = d.pagination.pages; total = d.pagination.items; listings.push(...d.listings);
    } while (++page <= Math.min(pages, 5));
    let asks = 0;
    const items = [];
    for (const l of listings) {
      const rel = l.release || {}, old = known.get(l.uri);
      let info = cache[rel.id];
      if (!old && !info && asks < 6) {
        asks++;
        info = await getJSON(`${CONFIG.shopApi}/releases/${rel.id}`)
          .then(r => ({ styles: r.styles || [], genres: r.genres || [], cover: r.images?.[0]?.uri || '' })).catch(() => null);
      }
      items.push({
        artist: (rel.artist || '').replace(/ \(\d+\)$/, ''), title: rel.title || '', format: rel.format || '', year: rel.year || null,
        styles: old?.styles || info?.styles || [], genres: old?.genres || info?.genres || [],
        media: l.condition || '', sleeve: l.sleeve_condition || '', price: l.price?.value ?? null, currency: l.price?.currency || '',
        url: l.uri, cover: old?.cover || info?.cover || rel.thumbnail || '',
      });
    }
    return { user, total, url: `https://www.discogs.com/seller/${encodeURIComponent(user)}/profile`, items };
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
  site.fromFile = { shop: !!site.shop };
  const mixKeys = $$('[data-mix]').map(n => n.dataset.mix);
  const jobs = [
    ['shop', () => live.shop(CONFIG.discogs)],
    ['mixes', () => live.mixes(CONFIG.mixcloud, mixKeys)],
  ];
  await Promise.all(jobs.map(async ([k, run]) => {
    if (!site[k]) site[k] = await run().catch(e => (console.warn(k, e), null));
  }));
  site.posters = await getJSON('data/posters.json').catch(() => []);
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

/* ------------------------------------------------------------ the crate: the records for sale, by style */
// divider colours: card stock, one per style; light stock carries ink, dark stock carries paper
const STOCK = [
  ['var(--tab-tomato)', 'var(--sleeve)'], ['var(--tab-marigold)', 'var(--ink)'], ['var(--tab-moss)', 'var(--sleeve)'],
  ['var(--tab-pink)', 'var(--ink)'], ['var(--tab-cobalt)', 'var(--sleeve)'], ['var(--tab-lime)', 'var(--ink)'],
  ['var(--tab-teal)', 'var(--sleeve)'], ['var(--tab-sky)', 'var(--ink)'],
];
const price = it => it.price == null ? '' : new Intl.NumberFormat('en-GB', { style: 'currency', currency: it.currency || 'EUR', maximumFractionDigits: it.price % 1 ? 2 : 0 }).format(it.price);
const grade = s => (s || '').match(/\(([^)]+)\)/)?.[1] || s || '';
const records = n => `${fmt(n)} ${n === 1 ? 'record' : 'records'}`;
const label = r => `${r.artist} – ${r.title}`;
const SHOWN = 5;   // the front sleeve and four edges behind it

function bay(name, recs, stock) {
  const [c, on] = stock;
  const b = el('div', { className: 'bay' });
  b.setAttribute('role', 'listitem');
  b.style.setProperty('--c', c); b.style.setProperty('--on', on);
  const tab = el('button', { className: 'tab', type: 'button' }, [name, el('small', { textContent: fmt(recs.length) })]);
  tab.setAttribute('aria-label', `${name}: ${records(recs.length)} for sale. Flip to the next one`);
  const inner = el('div', { className: 'stack__in' });
  b.append(tab, el('div', { className: 'stack' }, inner));
  let order = recs.slice();
  const draw = () => {
    inner.replaceChildren(...order.slice(0, SHOWN).map((r, k) => {
      const d = el('div', { className: 'rec' });
      d.dataset.k = k; d.style.setProperty('--k', k);
      const img = el('img', { src: r.cover, alt: k ? '' : `${r.artist}, ${r.title}`, loading: 'lazy', decoding: 'async' });
      if (k === 0) {
        d.append(el('a', { href: r.url, title: `${label(r)}, ${price(r)} on Discogs` }, img));
        if (r.price != null) d.append(el('span', { className: 'rec__sticker', textContent: price(r) }));
      } else { const s = el('span', {}, img); s.setAttribute('aria-hidden', 'true'); d.append(s); }
      return d;
    }));
  };
  const caption = () => {
    const r = order[0];
    $('[data-bin-caption]').textContent = `${name}, ${records(recs.length)} for sale. In front: ${label(r)}, ${[r.format, r.media && `record ${grade(r.media)}`].filter(Boolean).join(', ')}, ${price(r)}.`;
  };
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

function crate(shop) {
  const items = (shop?.items || []).filter(it => it.cover);
  if (!items.length) return;
  $('[data-shop-link]').href = shop.url;
  $('[data-shop-link]').textContent = `All ${records(shop.total)} on Discogs`;
  // each record files under every style of its release; a release without styles files under its genre
  const byStyle = {};
  for (const it of items) for (const s of (it.styles?.length ? it.styles : it.genres || [])) (byStyle[s] ||= []).push(it);
  const styles = Object.entries(byStyle).sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0])).slice(0, CONFIG.maxTags);
  const counts = styles.map(([, l]) => l.length);
  const max = Math.log(Math.max(1, ...counts)), min = Math.log(Math.max(1, Math.min(...counts, 1e9)));
  const k = n => max === min ? .5 : (Math.log(n) - min) / (max - min);
  const bays = [bay('New in', items.slice(0, 14), ['var(--ink)', 'var(--sleeve)'])];
  styles.forEach(([name, list], i) => {
    const b = bay(name, list, STOCK[i % STOCK.length]);
    const tab = b.querySelector('.tab');
    tab.style.setProperty('--h', `${Math.round(44 + k(list.length) * 30)}px`);
    tab.style.setProperty('--fs', `${(16 + k(list.length) * 6).toFixed(1)}px`);
    bays.push(b);
  });
  $('[data-bays]').replaceChildren(...bays);

  // the dig: scrolling into the crate fans the records in every compartment, as a hand riffles through them
  if (REDUCED || crate.fanning) return;
  crate.fanning = true;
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
        el('img', { className: 'track__art', src: m.cover || '', alt: '', loading: 'lazy' }),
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

/* ------------------------------------------------------------ events: the card file */
function events(list, byKey) {
  const mixOf = g => byKey[g.mix] || byKey[decodeURIComponent(g.mix || '')];
  $('[data-events]').replaceChildren(...list.map((g, i) => {
    const m = mixOf(g);
    const href = g.link || m?.url || (g.mix ? `https://www.mixcloud.com${g.mix}` : '');
    const pic = g.poster || m?.cover;
    const kids = [
      el('span', { className: 'card__art' }, pic ? el('img', { src: pic, alt: g.poster ? `Poster: ${g.title}` : '', loading: 'lazy' }) : []),
      el('span', { className: 'card__year', textContent: g.year ? String(g.year) : '' }),
      el('span', { className: 'card__name', textContent: g.title }),
      el('span', { className: 'card__place', textContent: g.place || '' }),
    ];
    const card = href ? el('a', { className: 'card', href }, kids) : el('div', { className: 'card' }, kids);
    const [c, on] = STOCK[i % STOCK.length];
    card.style.setProperty('--c', c); card.style.setProperty('--on', on);
    return el('li', {}, card);
  }));
}

/* ------------------------------------------------------------ go */
const site = await loadData();
crate(site.shop);
// then the shop as it is now; redrawn only when a listing or a price changed, and kept as it is if Discogs doesn't answer
const sig = shop => (shop?.items || []).map(it => `${it.url} ${it.price}`).join('|');
if (site.fromFile?.shop) live.shop(CONFIG.discogs, site.shop)
  .then(now => { if (now.items.length && sig(now) !== sig(site.shop)) { site.shop = now; crate(now); } })
  .catch(e => console.warn('shop', e));
const byKey = mixes(site.mixes);
events(site.posters || [], byKey);
document.documentElement.dataset.siteReady = '1';
