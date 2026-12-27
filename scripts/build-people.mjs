// Turns data/people.json and data/tutorials.json into what the Players, Creators and Tutorials pages load.
// The full lists of videos are large, so each channel gets a file of its own, loaded when someone opens it.
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { slugify } from './classify.mjs';
import { readTutorials } from './tutorials.mjs';
const root = new URL('../', import.meta.url);
const text = p => readFile(new URL(p, root), 'utf8');
const config = JSON.parse(await text('config/people.json')), store = JSON.parse(await text('data/people.json'));
const found = JSON.parse(await text('data/tutorials.json'));

const folder = new URL('public/channels/', root);
await rm(folder, { recursive: true, force: true });
await mkdir(folder, { recursive: true });
const list = async people => {
  const out = [];
  for (const { id, name, division } of people) {
    const c = store[id];
    if (!c?.videos.length) { console.log(`${name}: nothing to show`); continue; }
    const videos = c.videos.sort((a, b) => b.published.localeCompare(a.published));
    // [id, title, date, seconds], and a 1 at the end if the video only plays on YouTube itself.
    await writeFile(new URL(`${id}.json`, folder), JSON.stringify(videos.map(v => [v.id, v.title, v.published.slice(0, 10), v.seconds, ...(v.embeddable === false ? [1] : [])])));
    out.push({ slug: slugify(name), id, name, division, channel: c.title, picture: c.picture, subscribers: c.subscribers, count: videos.length, latest: videos[0].published.slice(0, 10) });
  }
  return out.sort((a, b) => (b.subscribers ?? 0) - (a.subscribers ?? 0));
};
const people = { players: await list(config.players), creators: await list(config.creators) };
const wanted = config.players.length + config.creators.length, got = people.players.length + people.creators.length;
// Many missing channels means something went wrong, so stop and leave the live site as it is.
if (got < wanted * .8) throw new Error(`Only ${got} of ${wanted} channels have videos.`);
const tutorials = readTutorials(await text('config/tutorials.txt'))
  .map(g => ({ ...g, topics: g.topics.map(t => ({ ...t, videos: t.videos.map(id => found[id]).filter(Boolean) })).filter(t => t.videos.length) }));
await writeFile(new URL('public/people.js', root), `window.PEOPLE=${JSON.stringify(people)};\nwindow.TUTORIALS=${JSON.stringify(tutorials)};\n`);
console.log(`${people.players.length} players, ${people.creators.length} creators, ${tutorials.flatMap(g => g.topics).length} tutorial topics`);
