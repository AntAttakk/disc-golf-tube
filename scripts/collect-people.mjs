// Keeps data/people.json up to date: every video from the channels in config/people.json, and how many
// subscribers each channel has. Listing everything takes over a thousand of the 10,000 questions a day that
// YouTube allows, so that happens once a day. The other runs only ask for what is new.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { api, atOnce, details, uploads, watchable } from './youtube.mjs';
const root = new URL('../', import.meta.url);
const read = p => readFile(new URL(p, root), 'utf8').then(JSON.parse);
const config = await read('config/people.json');
const store = await read('data/people.json').catch(() => ({}));
const people = [...config.players, ...config.creators];
const hours = t => (Date.now() - Date.parse(t)) / 36e5;
const seconds = d => { const [, D = 0, H = 0, M = 0, S = 0] = /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/.exec(d) ?? []; return +D * 86400 + +H * 3600 + +M * 60 + +S; };

const channels = new Map();
for (let n = 0; n < people.length; n += 50) {
  const p = await api('channels', { part: 'snippet,statistics', id: people.slice(n, n + 50).map(c => c.id).join() });
  for (const c of p.items ?? []) channels.set(c.id, c);
}

const next = {};
await atOnce(people, async ({ id, name }) => {
  const c = channels.get(id), old = store[id];
  if (!c) return console.log(`${name}: the channel is gone`);
  const all = !old || hours(old.listed) > 20;
  try {
    const known = new Set(all ? [] : old.videos.map(v => v.id));
    const fresh = await uploads(id, v => known.has(v.id));
    const info = await details(fresh.map(v => v.id), 'contentDetails,status');
    const videos = fresh.filter(v => watchable(info.get(v.id))).map(v => ({ ...v, seconds: seconds(info.get(v.id).contentDetails.duration), embeddable: info.get(v.id).status.embeddable }));
    next[id] = {
      title: c.snippet.title, picture: c.snippet.thumbnails.default.url,
      subscribers: c.statistics.hiddenSubscriberCount ? null : Number(c.statistics.subscriberCount),
      listed: all ? new Date().toISOString() : old.listed, videos: all ? videos : [...videos, ...old.videos],
    };
    console.log(`${name}: ${all ? 'all' : 'new'} ${videos.length}`);
  } catch (e) {
    // One channel that fails shouldn't take the others down. YouTube's rules allow keeping a list for 30 days.
    console.log(`${name}: ${e.message}`);
    if (old && hours(old.listed) < 29 * 24) next[id] = old;
  }
});
await mkdir(new URL('data/', root), { recursive: true });
await writeFile(new URL('data/people.json', root), JSON.stringify(next));
