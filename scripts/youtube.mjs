// Asks YouTube's official API. Needs YOUTUBE_API_KEY.
const key = process.env.YOUTUBE_API_KEY;
if (!key) { console.error('YOUTUBE_API_KEY is not set.'); process.exit(1); }

export const api = async (path, q) => {
  const r = await fetch(`https://www.googleapis.com/youtube/v3/${path}?${new URLSearchParams(q)}`, { headers: { 'X-goog-api-key': key } });
  const body = await r.json();
  if (!r.ok) throw new Error(`YouTube answered ${r.status} for ${path}: ${body.error?.message}`);
  return body;
};

// A channel's uploads, newest first, until `stop` says that a video is one to end at.
export async function uploads(channelId, stop = () => false) {
  // A channel's uploads playlist has the channel id with UC replaced by UU.
  const found = [];
  let pageToken = '', done = false;
  do {
    const p = await api('playlistItems', { part: 'snippet,contentDetails', maxResults: 50, playlistId: 'UU' + channelId.slice(2), ...(pageToken && { pageToken }) });
    for (const i of p.items) {
      const v = { id: i.contentDetails.videoId, title: i.snippet.title, published: i.contentDetails.videoPublishedAt };
      if (!v.published) continue;
      if (stop(v)) done = true; else found.push(v);
    }
    pageToken = p.nextPageToken;
  } while (pageToken && !done);
  return found;
}

// Details for any number of videos, by id. Videos that are gone are left out.
export async function details(ids, part) {
  const found = new Map(), groups = [];
  for (let n = 0; n < ids.length; n += 50) groups.push(ids.slice(n, n + 50));
  await atOnce(groups, async g => { for (const i of (await api('videos', { part, id: g.join() })).items) found.set(i.id, i); });
  return found;
}

// No length means a stream that hasn't aired yet, so there is nothing to watch.
export const watchable = i => !!i?.contentDetails.duration && i.contentDetails.duration !== 'P0D';

export async function atOnce(list, work, workers = 6) {
  const queue = [...list];
  await Promise.all(Array.from({ length: workers }, async () => { while (queue.length) await work(queue.shift()); }));
}
