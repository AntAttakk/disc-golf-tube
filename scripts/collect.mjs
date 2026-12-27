// Fetches the season's uploads from the channels in config/channels.json into data/raw.json.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { details, uploads, watchable } from './youtube.mjs';
const root = new URL('../', import.meta.url);
const json = async p => JSON.parse(await readFile(new URL(p, root)));
const channels = await json('config/channels.json');
const since = `${(await json('config/season.json')).year}-01-01T00:00:00Z`;

const videos = new Map();
for (const c of channels) {
  const list = await uploads(c.id, v => v.published < since);
  for (const { id, title, published } of list) videos.set(id, { id, title, channel: c.name, published });
  console.log(`${c.name}: ${list.length} uploads`);
}
const info = await details([...videos.keys()], 'contentDetails,status');
for (const [id, v] of videos) {
  const i = info.get(id);
  if (!watchable(i)) videos.delete(id);
  else Object.assign(v, { duration: i.contentDetails.duration, embeddable: i.status.embeddable });
}
await mkdir(new URL('data/', root), { recursive: true });
await writeFile(new URL('data/raw.json', root), JSON.stringify([...videos.values()], null, 1));
