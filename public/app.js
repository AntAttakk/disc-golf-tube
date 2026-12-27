{
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`);
const { year, events, updated } = window.SEASON;
const thumb = v => window.CONFIG.thumbs.replace('{id}', v.id);
const KINDS = ['Full round', 'Rewatch', 'Front 9', 'Back 9', 'Nine holes', 'Highlights', 'Best shots'];
const DIV = { MPO: 'Open (MPO)', FPO: 'Women (FPO)' };
const TIERS = ['All', 'Big', 'Major', 'Pro Tour', 'JomezPro Series', 'Other'];
const TIER_LABEL = { Big: 'Tour and majors', All: 'Everything', Major: 'Majors', Other: 'Smaller events' };
let tier = 'Big', division = 'All';

const day = (s, o) => new Date(s + 'T12:00').toLocaleDateString('en-GB', o);
const when = e => {
  if (!e.start) return e.seen ? `Coverage from ${day(e.seen, { day: 'numeric', month: 'long' })}` : '';
  const same = e.start.slice(0, 7) === e.end.slice(0, 7);
  return `${day(e.start, same ? { day: 'numeric' } : { day: 'numeric', month: 'long' })}–${day(e.end, { day: 'numeric', month: 'long' })}`;
};
const length = d => {
  const [, h = 0, m = 0] = /^PT(?:(\d+)H)?(?:(\d+)M)?/.exec(d ?? '') ?? [];
  return [+h && `${h}\u00a0h`, +m && `${m}\u00a0min`].filter(Boolean).join('\u00a0');
};
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
// A first-round picture, so the cover doesn't hint at who was in contention at the end.
const cover = e => [...e.videos].sort((a, b) => (a.round === 1 ? 0 : 1) - (b.round === 1 ? 0 : 1) || KINDS.indexOf(a.kind) - KINDS.indexOf(b.kind))[0];
const rank = d => ['MPO', 'FPO'].indexOf(d) + 1 || 9;
const roundName = r => r === 'Final' ? 'Final round' : r ? `Round ${r}` : '';

const card = (v, e) => `<a class="v" href="https://www.youtube.com/watch?v=${encodeURIComponent(v.id)}" target="_blank" rel="noopener" data-id="${esc(v.id)}">
 <img loading="lazy" src="${esc(thumb(v))}" alt=""><span><strong>${e ? esc(e.name) + ': ' + esc([DIV[v.division] ?? v.division, roundName(v.round), v.kind.toLowerCase()].filter(Boolean).join(', ')) : esc(v.kind)}</strong>
 <p>${esc([v.channel, length(v.duration)].filter(Boolean).join(', '))}</p>${v.players?.length ? `<p>${esc(v.players.join(', '))}</p>` : ''}</span></a>`;

const buttons = (names, on, label) => names.map(n => `<button type="button" data-chip="${esc(n)}" aria-pressed="${n === on}">${esc(label[n] ?? n)}</button>`).join('');
const chips = (names, on, label) => `<div class="chips" role="group">${buttons(names, on, label)}</div>`;
const filters = on => { $('filters').innerHTML = buttons(TIERS.filter(t => t === 'All' || t === 'Big' || events.some(e => e.tier === t)), on, TIER_LABEL); };

function season() {
  $('title').textContent = `${year} season`;
  $('lede').textContent = '';
  const shown = events.filter(e => tier === 'All' || e.tier === tier || (tier === 'Big' && e.tier !== 'Other'));
  const months = new Map();
  for (const e of shown) {
    const d = e.start ?? e.seen, m = d ? day(d, { month: 'long' }) : 'Date not known';
    months.set(m, [...(months.get(m) ?? []), e]);
  }
  $('main').innerHTML = [...months].map(([m, list]) => `<section class="month"><h2>${m}</h2><div class="events">${list.map(e => `<a href="#${esc(e.slug)}">
     <img loading="lazy" src="${esc(thumb(cover(e)))}" alt=""><div><h3>${esc(e.name)}</h3><p>${[when(e), e.place].filter(Boolean).map(esc).join('<br>')}</p></div></a>`).join('')}</div></section>`).join('');
}

function tournament(e) {
  $('title').textContent = e.name;
  $('lede').textContent = [when(e), e.place, plural(e.videos.length, 'video')].filter(Boolean).join(', ');
  // Smaller channels often leave out the division; then the event is shown as one list.
  const split = e.videos.filter(v => v.division).length > e.videos.length * .7, of = v => split && v.division || 'All players';
  const divs = [...new Set(e.videos.map(of))].sort((a, b) => rank(a) - rank(b));
  if (!divs.includes(division)) division = 'All';
  const cols = division === 'All' ? divs : [division];
  const vids = e.videos.filter(v => cols.includes(of(v))).sort((a, b) => KINDS.indexOf(a.kind) - KINDS.indexOf(b.kind));
  const rounds = [...new Set(vids.map(v => v.round))].sort((a, b) => (a === null ? 99 : a === 'Final' ? 98 : a) - (b === null ? 99 : b === 'Final' ? 98 : b));
  $('main').innerHTML = `<p><a href="#season">All tournaments</a></p>` + (divs.length > 1 ? chips(['All', ...divs], division, { All: 'Both divisions', ...DIV }) : '') +
    rounds.map(r => {
      const has = cols.filter(d => vids.some(v => v.round === r && of(v) === d));
      return `<section class="round"><h2>${roundName(r) || 'Best shots'}</h2><div class="divs ${has.length === 1 ? 'one' : ''}">${has.map(d =>
        `<div>${divs.length > 1 ? `<h3>${esc(DIV[d] ?? d)}</h3>` : ''}<div class="list">${vids.filter(v => v.round === r && of(v) === d).map(v => card(v)).join('')}</div></div>`).join('')}</div></section>`;
    }).join('');
}

const LIMIT = 60;
const fold = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
function search(q) {
  const words = fold(q).split(/\s+/).filter(Boolean);
  const hits = events.flatMap(e => e.videos.map(v => [v, e])).filter(([v, e]) => {
    const text = fold(`${v.title} ${v.channel} ${e.name} ${e.place} ${roundName(v.round)}`);
    return words.every(w => text.includes(w));
  });
  $('title').textContent = 'Search';
  $('lede').textContent = `${plural(hits.length, 'video')} found${hits.length > LIMIT ? `, showing the first ${LIMIT}. Add a word to narrow it down` : ''}`;
  $('main').innerHTML = hits.length ? `<div class="list wide">${hits.slice(0, LIMIT).map(([v, e]) => card(v, e)).join('')}</div>`
    : `<p class="none">Nothing matches that. Player names are only known where the channel puts them in the video title.</p>`;
}

function draw() {
  const q = $('find').value.trim(), e = events.find(e => '#' + e.slug === location.hash);
  // Searching keeps the layout of the page it started from, so the search box stays put.
  document.body.className = e ? 'event' : 'season';
  filters(q ? null : tier);
  if (q) search(q); else if (e) tournament(e); else season();
  document.title = e && !q ? `${e.name} – DiscGolfTube` : 'DiscGolfTube';
}
addEventListener('hashchange', () => { $('find').value = ''; draw(); scrollTo(0, 0); });
$('find').addEventListener('input', draw);
document.addEventListener('click', ev => {
  if (ev.target.closest('a[href="#season"]') && $('find').value) { $('find').value = ''; draw(); }
  const chip = ev.target.closest('[data-chip]');
  if (chip) {
    const group = chip.closest('#filters') ? '#filters' : '#main';
    if (group === '#filters') { tier = chip.dataset.chip; $('find').value = ''; } else division = chip.dataset.chip;
    draw();
    document.querySelector(`${group} [data-chip="${chip.dataset.chip}"]`)?.focus();
  }
  const a = ev.target.closest('.v');
  if (!a || window.CONFIG.player !== 'embed' || ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
  const v = events.flatMap(e => e.videos).find(v => v.id === a.dataset.id);
  if (v.embeddable === false) return;
  ev.preventDefault();
  const f = document.createElement('iframe');
  f.src = `https://www.youtube.com/embed/${encodeURIComponent(v.id)}?autoplay=1`;
  f.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture'; f.allowFullscreen = true; f.title = v.title;
  f.referrerPolicy = 'strict-origin-when-cross-origin';
  $('frame').replaceChildren(f); $('ptitle').textContent = v.title; $('pout').href = a.href; $('player').showModal();
  // Browsers allow fullscreen only straight from the click. iPhones don't offer it for a page element:
  // there the player fills the window, and iOS shows the video fullscreen once it plays.
  $('frame').requestFullscreen?.().then(() => { if (!$('player').open) document.exitFullscreen(); }, () => {});
});
const closePlayer = () => {
  $('player').close();
  $('frame').replaceChildren();
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
};
$('pclose').addEventListener('click', closePlayer);
$('player').addEventListener('close', closePlayer);
// Leaving fullscreen goes back to the list. The fullscreen button inside YouTube's player can't know that
// the page is already fullscreen, so pressing it makes the iframe the fullscreen element: that means leave too.
let full = false;
document.addEventListener('fullscreenchange', () => {
  const was = full;
  full = document.fullscreenElement === $('frame');
  if (was && !full) closePlayer();
});
$('updated').textContent = `Video list updated ${new Date(updated).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}.`;

draw();
}
