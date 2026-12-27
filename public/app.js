{
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`);
const { year, events, updated } = window.SEASON;
const { players, creators } = window.PEOPLE;
const topics = window.TUTORIALS.flatMap(g => g.topics);
const TABS = { season: 'Tournaments', players: 'Players', creators: 'Creators', tutorials: 'Tutorials' };
const FIND = { season: 'Find a tournament, player or channel', players: 'Find a player', creators: 'Find a creator', tutorials: 'Find a tutorial', person: 'Find a video on this channel' };
const thumb = v => window.CONFIG.thumbs.replace('{id}', v.id);
const KINDS = ['Full round', 'Rewatch', 'Front 9', 'Back 9', 'Nine holes', 'Highlights', 'Best shots'];
const DIV = { MPO: 'Open (MPO)', FPO: 'Women (FPO)' };
const TIERS = ['All', 'Big', 'Major', 'Pro Tour', 'JomezPro Series', 'Other'];
const TIER_LABEL = { Big: 'Tour and majors', All: 'Everything', Major: 'Majors', Other: 'Smaller events' };
let tier = 'All', division = 'All', field = 'All', kind = 'All';
const PAGE = 60;
let shownVideos = PAGE;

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

const onYouTube = v => `href="https://www.youtube.com/watch?v=${encodeURIComponent(v.id)}" target="_blank" rel="noopener"`;
const playable = v => window.CONFIG.player === 'embed' && v.embeddable !== false;
const card = (v, e, named) => `<a class="v" ${playable(v) ? `href="#${esc(e.slug)}/${esc(v.id)}" data-play` : onYouTube(v)}>
 <img loading="lazy" src="${esc(thumb(v))}" alt=""><span><strong>${named ? esc(e.name) + ': ' + esc([DIV[v.division] ?? v.division, roundName(v.round), v.kind.toLowerCase()].filter(Boolean).join(', ')) : esc(v.kind)}</strong>
 <p>${esc([v.channel, length(v.duration)].filter(Boolean).join(', '))}</p>${v.players?.length ? `<p>${esc(v.players.join(', '))}</p>` : ''}</span></a>`;

const buttons = (names, on, label) => names.map(n => `<button type="button" data-chip="${esc(n)}" aria-pressed="${n === on}">${esc(label[n] ?? n)}</button>`).join('');
const chips = (names, on, label) => `<div class="chips" role="group">${buttons(names, on, label)}</div>`;
const filters = (tab, off) => {
  $('filters').innerHTML = tab === 'season' ? buttons(TIERS.filter(t => t === 'All' || t === 'Big' || events.some(e => e.tier === t)), off ? null : tier, TIER_LABEL)
    : tab === 'players' ? buttons(['All', 'MPO', 'FPO'], off ? null : field, { All: 'Everyone', ...DIV }) : '';
};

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
        `<div>${divs.length > 1 ? `<h3>${esc(DIV[d] ?? d)}</h3>` : ''}<div class="list">${vids.filter(v => v.round === r && of(v) === d).map(v => card(v, e)).join('')}</div></div>`).join('')}</div></section>`;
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
  $('main').innerHTML = hits.length ? `<div class="list wide">${hits.slice(0, LIMIT).map(([v, e]) => card(v, e, true)).join('')}</div>`
    : `<p class="none">Nothing matches that. Player names are only known where the channel puts them in the video title.</p>`;
}

const matches = q => {
  const words = fold(q).split(/\s+/).filter(Boolean);
  return text => { const t = fold(text); return words.every(w => t.includes(w)); };
};
const count = n => n.toLocaleString('en-GB');
const date = s => day(s, { day: 'numeric', month: 'long', year: 'numeric' });

// Players or creators, most subscribers first. That order comes from the build.
function people(tab, q) {
  const has = matches(q);
  const shown = (tab === 'players' ? players : creators).filter(p => q ? has(`${p.name} ${p.channel}`) : tab !== 'players' || field === 'All' || p.division === field);
  $('title').textContent = TABS[tab];
  $('lede').textContent = 'Most YouTube subscribers first';
  $('main').innerHTML = shown.length ? `<div class="people">${shown.map(p => `<a href="#${tab}/${esc(p.slug)}">
   <span class="face" aria-hidden="true">${esc([...p.name][0])}<img loading="lazy" src="${esc(p.picture)}" alt=""></span><div><h2>${esc(p.name)}</h2><p>${[p.division, p.subscribers && `${count(p.subscribers)} subscribers`].filter(Boolean).join(', ')}</p><p>Latest video ${date(p.latest)}</p></div></a>`).join('')}</div>`
    : '<p class="none">Nobody here by that name.</p>';
}

// A channel's videos are only fetched when someone opens it. Until then this returns nothing.
const lists = new Map();
function videosOf(p) {
  if (!lists.has(p.id)) {
    lists.set(p.id, null);
    fetch(`channels/${p.id}.json`).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(l => l.map(([id, title, published, seconds, away]) => ({ id, title, published, seconds, embeddable: !away })))
      .catch(() => { setTimeout(() => lists.delete(p.id)); return false; })
      .then(l => { lists.set(p.id, l); if (where().p !== p) return; draw(); if (!scrollY) scrollTo(0, history.state?.y ?? 0); });
  }
  return lists.get(p.id);
}
// YouTube doesn't say which videos are Shorts, but they are never longer than three minutes.
const KINDS_OF = { All: () => true, Videos: v => v.seconds > 180, Clips: v => v.seconds <= 180 };
const time = s => s >= 3600 ? `${Math.floor(s / 3600)}\u00a0h\u00a0${Math.floor(s % 3600 / 60)}\u00a0min` : s >= 60 ? `${Math.floor(s / 60)}\u00a0min` : `${s}\u00a0s`;
const row = (v, path, ...about) => `<a class="v" ${playable(v) ? `href="#${esc(path)}/${esc(v.id)}" data-play` : onYouTube(v)}>
 <img loading="lazy" src="${esc(thumb(v))}" alt=""><span><strong>${esc(v.title)}</strong><p>${esc(about.filter(Boolean).join(', '))}</p></span></a>`;

function person(tab, p, q) {
  const all = videosOf(p);
  $('title').textContent = p.name;
  $('lede').innerHTML = `${[p.division, p.subscribers && `${count(p.subscribers)} subscribers`, plural(p.count, 'video').replace(/^\d+/, n => count(+n))].filter(Boolean).join(', ')}. <a href="https://www.youtube.com/channel/${esc(p.id)}" target="_blank" rel="noopener">${esc(p.channel)} on YouTube</a>`;
  const top = `<p><a href="#${tab}">All ${tab}</a></p>`;
  if (!all) { $('main').innerHTML = `${top}<p class="none">${all === false ? "The videos couldn't be loaded. Check your connection and open the page again." : 'Loading videos…'}</p>`; return; }
  const kinds = ['All', 'Videos', 'Clips'].filter(k => all.some(KINDS_OF[k]));
  // With only one kind of video there is nothing to choose between.
  const on = kinds.length < 3 ? 'All' : kind, has = matches(q);
  const found = all.filter(v => KINDS_OF[on](v) && (!q || has(v.title))), years = new Map();
  for (const v of found.slice(0, shownVideos)) { const y = v.published.slice(0, 4); years.set(y, [...(years.get(y) ?? []), v]); }
  $('main').innerHTML = top + (kinds.length < 3 ? '' : chips(kinds, on, { All: 'All videos', Videos: 'Longer than 3 minutes', Clips: 'Short clips' })) +
    ([...years].map(([y, l]) => `<section class="round"><h2>${y}</h2><div class="list wide">${l.map(v => row(v, `${tab}/${p.slug}`, day(v.published, { day: 'numeric', month: 'long' }), time(v.seconds))).join('')}</div></section>`).join('') || '<p class="none">No videos match that.</p>') +
    (found.length > shownVideos ? `<p class="more"><button type="button" id="more">Show more videos</button></p>` : '');
}

function tutorials(q) {
  const has = matches(q);
  $('title').textContent = 'Tutorials';
  $('lede').textContent = q ? '' : 'A few good videos for each throw and each problem';
  const hits = q && topics.flatMap(t => t.videos.filter(v => has(`${v.title} ${v.channel} ${t.name}`)).map(v => [v, t]));
  $('main').innerHTML = !q ? window.TUTORIALS.map(g => `<section class="month"><h2>${esc(g.name)}</h2><div class="topics">${g.topics.map(t => `<a href="#tutorials/${esc(t.slug)}"><h3>${esc(t.name)}</h3><p>${esc(t.about)}</p></a>`).join('')}</div></section>`).join('')
    : hits.length ? `<div class="list wide">${hits.map(([v, t]) => row(v, `tutorials/${t.slug}`, v.channel, length(v.duration))).join('')}</div>` : '<p class="none">No tutorial matches that.</p>';
}
function topic(t) {
  $('title').textContent = t.name;
  $('lede').textContent = t.about;
  $('main').innerHTML = `<p><a href="#tutorials">All tutorials</a></p><div class="list wide">${t.videos.map(v => row(v, `tutorials/${t.slug}`, v.channel, length(v.duration), v.published.slice(0, 4))).join('')}</div>`;
}

// Only the player. YouTube's rules want the privacy policy within reach on every page.
function video() {
  $('main').innerHTML = '<a href="#season">DiscGolfTube</a> <a href="privacy.html">Privacy</a>';
}

// iPhones can't show a page element in fullscreen, and don't let a player start by itself if it was created
// after the tap. So there a player is made ready beforehand, and the tap tells it which video to play.
// playsinline=0 asks iOS to show the video fullscreen as soon as it plays.
let api, ready;
function prepare(v) {
  if (document.fullscreenEnabled || $('frame').firstChild) return;
  const spot = document.createElement('div');
  $('frame').append(spot);
  api ??= new Promise(done => {
    window.onYouTubeIframeAPIReady = done;
    const s = document.createElement('script');
    s.src = 'https://www.youtube.com/iframe_api';
    document.head.append(s);
  });
  api.then(() => {
    if (!spot.isConnected) return;
    const p = new YT.Player(spot, { videoId: v.id, playerVars: { playsinline: 0 }, events: { onReady: () => { if (p.getIframe().isConnected) ready = p; } } });
  });
}
function load(v, start) {
  if (ready) return start ? ready.loadVideoById(v.id) : ready.cueVideoById(v.id);
  const f = document.createElement('iframe');
  f.src = `https://www.youtube.com/embed/${encodeURIComponent(v.id)}?playsinline=0${start ? '&autoplay=1' : ''}`;
  f.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture'; f.allowFullscreen = true; f.title = v.title;
  f.referrerPolicy = 'strict-origin-when-cross-origin';
  $('frame').replaceChildren(f);
}
function unload() {
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  if (ready) ready.stopVideo(); else if (document.body.classList.contains('video')) $('frame').replaceChildren();
}

// The address says which page to show: #tab, #tab/person or #tab/topic, #tournament, and each with /video at the end.
function where() {
  const [a, b, c] = location.hash.slice(1).split('/');
  if (a === 'players' || a === 'creators') {
    const p = (a === 'players' ? players : creators).find(p => p.slug === b);
    return { tab: a, p, id: c, videos: p && c ? videosOf(p) : null };
  }
  if (a === 'tutorials') { const t = topics.find(t => t.slug === b); return { tab: a, t, id: c, videos: t?.videos }; }
  const e = events.find(e => e.slug === a);
  return { tab: 'season', e, id: b, videos: e?.videos };
}
function draw(start = false) {
  const q = $('find').value.trim(), { tab, e, p, t, id, videos } = where();
  const v = !q && id && videos ? videos.find(v => v.id === id && playable(v)) : null, one = e ?? p ?? t;
  unload();
  // Searching keeps the layout of the page it started from, so the search box stays put.
  document.body.className = v ? 'video' : one ? 'event' : 'season';
  $('tabs').innerHTML = Object.entries(TABS).map(([k, n]) => `<a href="#${k}"${k === tab ? ' aria-current="page"' : ''}>${n}</a>`).join('');
  $('findlabel').textContent = p ? FIND.person : FIND[tab];
  filters(tab, !!q);
  if (v) { video(); load(v, start); }
  else if (p) person(tab, p, q);
  else if (tab === 'tutorials') { if (t && !q) topic(t); else tutorials(q); }
  else if (tab !== 'season') people(tab, q);
  else if (q) search(q); else if (e) tournament(e); else season();
  document.title = v ? `${v.title} – DiscGolfTube` : one && (!q || p) ? `${one.name} – DiscGolfTube` : tab === 'season' ? 'DiscGolfTube' : `${TABS[tab]} – DiscGolfTube`;
  const first = !v && document.querySelector('[data-play]');
  if (first) prepare({ id: first.hash.split('/').pop() });
}

// Each step in the history remembers its search and how far down the page it was, so Back returns to the same place.
history.scrollRestoration = 'manual';
const remember = () => history.replaceState({ q: $('find').value, y: scrollY, n: shownVideos }, '');
const arrive = () => { $('find').value = history.state?.q ?? ''; shownVideos = history.state?.n ?? PAGE; draw(); scrollTo(0, history.state?.y ?? 0); };
addEventListener('hashchange', arrive);
addEventListener('pagehide', remember);
$('find').addEventListener('input', () => { shownVideos = PAGE; draw(); });
document.addEventListener('click', ev => {
  const a = ev.target.closest('a[href^="#"]');
  if (a && !ev.ctrlKey && !ev.metaKey && !ev.shiftKey) {
    remember();
    if (a.matches('[data-play]')) {
      // Starting and fullscreen are only allowed straight from the click, so don't wait for the address to change.
      ev.preventDefault();
      history.pushState(null, '', a.hash);
      $('find').value = '';
      draw(true);
      scrollTo(0, 0);
      $('frame').requestFullscreen?.().catch(() => {});
    } else if (a.hash === location.hash && $('find').value) { $('find').value = ''; draw(); }
  }
  if (ev.target.closest('#more')) {
    const next = shownVideos;
    shownVideos += PAGE;
    draw();
    document.querySelectorAll('#main .v')[next]?.focus({ preventScroll: true });
  }
  const chip = ev.target.closest('[data-chip]');
  if (chip) {
    const group = chip.closest('#filters') ? '#filters' : '#main';
    const { tab, p } = where(), to = chip.dataset.chip;
    if (group === '#main') { if (p) { kind = to; shownVideos = PAGE; } else division = to; }
    else { if (tab === 'players') field = to; else tier = to; $('find').value = ''; }
    draw();
    document.querySelector(`${group} [data-chip="${chip.dataset.chip}"]`)?.focus();
  }
});
// The fullscreen button in YouTube's player can't know that the page already is fullscreen, so pressing it
// makes the player fullscreen inside the fullscreen frame. The visitor meant to leave.
let was = null, leaving = false;
document.addEventListener('fullscreenchange', () => {
  const now = document.fullscreenElement;
  leaving = !!now && (leaving || (was === $('frame') && now !== was) || !document.body.classList.contains('video'));
  if (leaving) document.exitFullscreen().catch(() => {});
  was = now;
});
$('updated').textContent = `Video list updated ${new Date(updated).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}.`;

arrive();
}
