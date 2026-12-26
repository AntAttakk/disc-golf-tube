// Turns data/raw.json into public/data.js: tournament coverage only, grouped by event.
import { readFile, writeFile } from 'node:fs/promises';
import { sortVideo } from './classify.mjs';
const root = new URL('../', import.meta.url);
const text = p => readFile(new URL(p, root), 'utf8');
const { year } = JSON.parse(await text('config/season.json'));
const events = (await text('config/events.txt')).trim().split('\n').map(l => {
  const [slug, name, start, end, place, tier, match] = l.split('|');
  return { slug, name, start, end, place, tier, match: match.split(','), videos: [] };
}).filter(e => e.start.startsWith(year));
const skipped = [];
for (const v of JSON.parse(await text('data/raw.json'))) {
  const c = sortVideo(v, events, String(year));
  if (!c) { skipped.push(v.title); continue; }
  let e = events.find(e => e.slug === c.slug);
  if (!e) events.push(e = { slug: c.slug, name: c.eventName, start: null, end: null, place: '', tier: 'Other', videos: [] });
  const { id, title, channel, published, duration, embeddable } = v;
  e.videos.push({ id, title, channel, published, duration, embeddable, division: c.division, round: c.round, kind: c.kind, players: c.players });
}
for (const e of events) {
  delete e.match;
  // Events missing from events.txt take the day coverage first appeared.
  if (!e.start) e.seen = e.videos.map(v => v.published).filter(Boolean).sort()[0]?.slice(0, 10) ?? null;
}
const season = events.filter(e => e.videos.length).sort((a, b) => (b.start ?? b.seen ?? '').localeCompare(a.start ?? a.seen ?? ''));
// An empty list means something went wrong, so stop and leave the live site as it is.
if (!season.length) throw new Error('No tournament videos found.');
await writeFile(new URL('public/data.js', root), `window.SEASON=${JSON.stringify({ year, updated: new Date().toISOString(), events: season })};\n`);
await writeFile(new URL('data/skipped.txt', root), skipped.join('\n'));
for (const e of season) console.log(`${e.start ?? e.seen} ${e.tier} ${e.name}: ${e.videos.length}`);
console.log('skipped', skipped.length);
