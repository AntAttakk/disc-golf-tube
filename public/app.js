{
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`);
const { year, events, updated } = window.SEASON;
const thumb = v => window.CONFIG.thumbs.replace('{id}', v.id);
const total = events.reduce((n, e) => n + e.videos.length, 0);
const KINDS = ['Full round', 'Rewatch', 'Front 9', 'Back 9', 'Nine holes', 'Highlights', 'Best shots'];
const DIV = { MPO: 'Open (MPO)', FPO: 'Women (FPO)' };
const TIERS = ['Big', 'All', 'Major', 'Playoffs', 'Pro Tour', 'JomezPro Series', 'Other'];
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
  return [+h && `${h} h`, +m && `${m} min`].filter(Boolean).join(' ');
};
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
// A first-round picture, so the cover doesn't hint at who was in contention at the end.
const cover = e => [...e.videos].sort((a, b) => (a.round === 1 ? 0 : 1) - (b.round === 1 ? 0 : 1) || KINDS.indexOf(a.kind) - KINDS.indexOf(b.kind))[0];
const rank = d => ['MPO', 'FPO'].indexOf(d) + 1 || 9;
const roundName = r => r === 'Final' ? 'Final round' : r ? `Round ${r}` : '';

const card = (v, e) => `<a class="v" href="https://www.youtube.com/watch?v=${encodeURIComponent(v.id)}" target="_blank" rel="noopener" data-id="${esc(v.id)}">
 <img loading="lazy" src="${esc(thumb(v))}" alt=""><span><strong>${e ? esc(e.name) + ': ' + esc([DIV[v.division] ?? v.division, roundName(v.round), v.kind.toLowerCase()].filter(Boolean).join(', ')) : esc(v.kind)}</strong>
 <p>${esc([v.channel, length(v.duration)].filter(Boolean).join(', '))}</p>${v.players?.length ? `<p>${esc(v.players.join(', '))}</p>` : ''}</span></a>`;
const chips = (names, on, label) => `<div class="chips" role="group">${names.map(n => `<button type="button" data-chip="${esc(n)}" aria-pressed="${n === on}">${esc(label[n] ?? n)}</button>`).join('')}</div>`;

function season() {
  $('title').textContent = `Watch the ${year} season, round by round`;
  $('lede').textContent = `${events.length} tournaments and ${total} videos from YouTube, sorted by event. Pick a tournament, then a round.`;
  const shown = events.filter(e => tier === 'All' || e.tier === tier || (tier === 'Big' && e.tier !== 'Other'));
  const months = new Map();
  for (const e of shown) {
    const d = e.start ?? e.seen, m = d ? day(d, { month: 'long', year: 'numeric' }) : 'Date not known';
    months.set(m, [...(months.get(m) ?? []), e]);
  }
  $('main').innerHTML = chips(TIERS.filter(t => t === 'All' || t === 'Big' || events.some(e => e.tier === t)), tier, TIER_LABEL) +
    [...months].map(([m, list]) => `<h2>${m}</h2><div class="events">${list.map(e => `<a class="${esc(e.tier.split(' ')[0])}" href="#${esc(e.slug)}">
     <img loading="lazy" src="${esc(thumb(cover(e)))}" alt=""><h3>${esc(e.name)}</h3><p>${esc([when(e), e.place].filter(Boolean).join(', '))}</p>
     <p><span class="tier">${esc(e.tier === 'Other' ? 'Smaller event' : e.tier)}</span> ${plural(e.videos.length, 'video')}</p></a>`).join('')}</div>`).join('');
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
  const q = $('find').value.trim();
  if (q) { document.body.className = 'event'; return search(q); }
  const e = events.find(e => '#' + e.slug === location.hash);
  e ? tournament(e) : season();
  document.body.className = e ? 'event' : '';
  document.title = e ? `${e.name} – Disc Golf Tournaments` : 'Disc Golf Tournaments';
}
addEventListener('hashchange', () => { $('find').value = ''; draw(); scrollTo(0, 0); });
$('find').addEventListener('input', draw);
document.addEventListener('click', ev => {
  if (ev.target.closest('a[href="#season"]') && $('find').value) { $('find').value = ''; draw(); }
  const chip = ev.target.closest('[data-chip]');
  if (chip) {
    if (events.some(e => '#' + e.slug === location.hash)) division = chip.dataset.chip; else tier = chip.dataset.chip;
    draw();
    document.querySelector(`[data-chip="${chip.dataset.chip}"]`)?.focus();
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
});
$('pclose').addEventListener('click', () => $('player').close());
$('player').addEventListener('close', () => $('frame').replaceChildren());
$('updated').textContent = `Video list updated ${new Date(updated).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}.`;

// The basket: yellow-band target, hanging chains, a cage, and a disc on its way in.
const chain = (x1, y1, x2, y2, sag, c) => `<path d="M${x1} ${y1}Q${(x1 + x2) / 2 + sag} ${(y1 + y2) / 2 + 26} ${x2} ${y2}" fill="none" stroke="${c}" stroke-width="5" stroke-dasharray="9 4" stroke-linecap="round"/>`;
let s = `<circle cx="215" cy="180" r="140" fill="#ffda63"/><rect x="206" y="20" width="18" height="320" fill="#5d626e"/><rect x="206" y="20" width="6" height="320" fill="#9aa0ad"/>`;
for (let i = 0; i <= 10; i++) s += chain(125 + i * 18, 62, 190 + i * 5, 206, (i - 5) * 5, i % 2 ? '#6b707c' : '#3c404a');
s += `<path d="M110 34h210l-6 34H116z" fill="#1737c9"/><path d="M110 34h210l-2 9H112z" fill="#4c68ec"/>`;
for (let i = 0; i <= 12; i++) s += `<path d="M${105 + i * 18.4} 228L${122 + i * 15.6} 290" stroke="#15161c" stroke-width="4"/>`;
s += `<path d="M98 222h234v10H98zM116 284h198v10H116z" fill="#15161c"/>
<g transform="rotate(-14 62 130)"><ellipse cx="62" cy="136" rx="56" ry="15" fill="#a81f12"/><ellipse cx="62" cy="129" rx="56" ry="15" fill="#e8442f"/><ellipse cx="60" cy="126" rx="38" ry="8" fill="#ff7a62"/></g>`;
$('basket').innerHTML = s;
draw();
}
