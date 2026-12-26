// Fetches the season's uploads from the channels in config/channels.json into data/raw.json,
// through YouTube's official API. Needs YOUTUBE_API_KEY.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
const root = new URL('../', import.meta.url);
const json = async p => JSON.parse(await readFile(new URL(p, root)));
const channels = await json('config/channels.json');
const since = `${(await json('config/season.json')).year}-01-01T00:00:00Z`;
const key = process.env.YOUTUBE_API_KEY;
if (!key) { console.error('YOUTUBE_API_KEY is not set.'); process.exit(1); }

const api = async (path, q) => {
  const r = await fetch(`https://www.googleapis.com/youtube/v3/${path}?${new URLSearchParams(q)}`, { headers: { 'X-goog-api-key': key } });
  const body = await r.json();
  if (!r.ok) throw new Error(`YouTube answered ${r.status} for ${path}: ${body.error?.message}`);
  return body;
};

const videos = new Map();
for (const c of channels) {
  // A channel's uploads playlist has the channel id with UC replaced by UU. Newest first.
  let pageToken = '', older = false, count = 0;
  do {
    const p = await api('playlistItems', { part: 'snippet,contentDetails', maxResults: 50, playlistId: 'UU' + c.id.slice(2), ...(pageToken && { pageToken }) });
    for (const i of p.items) {
      const published = i.contentDetails.videoPublishedAt;
      if (!published) continue;
      if (published < since) { older = true; continue; }
      count++;
      videos.set(i.contentDetails.videoId, { id: i.contentDetails.videoId, title: i.snippet.title, channel: c.name, published });
    }
    pageToken = p.nextPageToken;
  } while (pageToken && !older);
  console.log(`${c.name}: ${count} uploads`);
}
const ids = [...videos.keys()];
for (let n = 0; n < ids.length; n += 50) {
  const p = await api('videos', { part: 'contentDetails,status', id: ids.slice(n, n + 50).join() });
  for (const i of p.items) {
    // No length means a stream that hasn't aired yet, so there is nothing to watch.
    if (!i.contentDetails.duration || i.contentDetails.duration === 'P0D') videos.delete(i.id);
    else Object.assign(videos.get(i.id), { duration: i.contentDetails.duration, embeddable: i.status.embeddable });
  }
}
await mkdir(new URL('data/', root), { recursive: true });
await writeFile(new URL('data/raw.json', root), JSON.stringify([...videos.values()], null, 1));
