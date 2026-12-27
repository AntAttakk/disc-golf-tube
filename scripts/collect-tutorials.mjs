// Fetches the details of the videos in config/tutorials.txt into data/tutorials.json.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { details, watchable } from './youtube.mjs';
import { readTutorials } from './tutorials.mjs';
const root = new URL('../', import.meta.url);
const ids = readTutorials(await readFile(new URL('config/tutorials.txt', root), 'utf8')).flatMap(g => g.topics.flatMap(t => t.videos));
const info = await details(ids, 'snippet,contentDetails,status');
const found = {};
for (const id of ids) {
  const i = info.get(id);
  if (!watchable(i)) { console.log(`${id}: gone, left out`); continue; }
  found[id] = { id, title: i.snippet.title, channel: i.snippet.channelTitle.trim(), published: i.snippet.publishedAt, duration: i.contentDetails.duration, embeddable: i.status.embeddable };
}
await mkdir(new URL('data/', root), { recursive: true });
await writeFile(new URL('data/tutorials.json', root), JSON.stringify(found));
console.log(`${Object.keys(found).length} of ${ids.length} tutorials`);
