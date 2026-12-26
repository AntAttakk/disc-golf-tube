// Reads a video title and says which tournament, division, round and kind of coverage it is.
// Returns null for anything that is not this season's tournament coverage (shorts, podcasts, vlogs).
const ONE_DIVISION = { usdgc: 'MPO', 'us-womens': 'FPO', 'throw-pink': 'FPO' };
export const slugify = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export function sortVideo({ title }, events, YEAR) {
  if (!title.includes(YEAR)) return null;
  const t = title.replace(/[‘’]/g, "'"), low = t.toLowerCase();
  const nine = t.match(/(?:\bR(\d)|(?:\b|[MF]PO)(FINAL))\s*:?\s*([FB]?)9\b/i);
  // Full rounds start with the round ("Round 2 | MPO | ..."). Elsewhere in a title it is usually a story about one player.
  const whole = t.match(/^\s*(?:[MF]PO )?(?:round (\d)|(final) round)\b/i) ?? t.match(/\(round (\d)\)/i);
  const top = /\btop (5|10)\b.*shots/i.test(t);
  if (!nine && !whole && !top) return null;

  const m = nine ?? whole;
  const round = top ? null : m[1] ? Number(m[1]) : 'Final';
  const kind = top ? 'Best shots'
    : nine ? ({ F: 'Front 9', B: 'Back 9' }[nine[3].toUpperCase()] ?? 'Nine holes')
    : /rewatch/i.test(t) ? 'Rewatch'
    : /highlights/i.test(t) ? 'Highlights' : 'Full round';

  // "throw pink women's" also contains the U.S. Women's words, so the longest match wins.
  let known = null, best = 0;
  for (const e of events) for (const w of e.match ?? []) if (low.includes(w) && w.length > best) { known = e; best = w.length; }
  if (low.includes('throw pink')) known = events.find(e => e.slug === 'throw-pink') ?? known;
  let slug = known?.slug, eventName = known?.name;
  if (!known) {
    const part = t.split('|').map(s => s.trim()).find(s => s.includes(YEAR));
    eventName = part.replace(/\[re-?upload\]/i, '').replace(YEAR, '').replace(/^.*shots from the/i, '').replace(/\s*(R\d|Final)\s*:?\s*([FB]9)?\s*$/i, '').replace(/\s+/g, ' ').trim();
    if (eventName === eventName.toUpperCase()) eventName = eventName.toLowerCase().replace(/(^|\s)\S/g, c => c.toUpperCase());
    slug = slugify(eventName);
  }
  const division = t.match(/\b(MPO|FPO|[MF]P\d\d|[MF]A\d|[MF]J\d\d)(?=\b|FINAL)/)?.[1] ?? ONE_DIVISION[slug] ?? null;
  // The player names follow the "F9"/"B9" part; other parts name the channel or the card.
  const parts = t.split('|').map(s => s.trim());
  const from = parts.findIndex(s => /(R\d|FINAL)\s*:?\s*[FB]?9\b|^[FB]9\b/i.test(s)) + 1;
  const players = nine && from ? parts.slice(from).filter(s => s && !/media|jomez|card|chase|singles?$|\b[MF]P/i.test(s)).join(',').split(/\s*[,:]\s*/).filter(Boolean)
    .map(n => n === n.toUpperCase() ? n.replace(/[A-Z]{2,}/g, w => w[0] + w.slice(1).toLowerCase()) : n) : [];
  return { slug, eventName, division, round, kind, players };
}
