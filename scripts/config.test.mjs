import test from 'node:test';
import assert from 'node:assert';
import { readFile } from 'node:fs/promises';
import { slugify } from './classify.mjs';
import { readTutorials } from './tutorials.mjs';
const text = p => readFile(new URL(`../config/${p}`, import.meta.url), 'utf8');
const unique = (list, what) => assert.deepEqual(list.filter((x, i) => list.indexOf(x) !== i), [], `${what} listed twice`);

test('every player and creator has a channel of their own and a page address of their own', async () => {
  const { players, creators } = JSON.parse(await text('people.json'));
  for (const c of [...players, ...creators]) assert.match(c.id, /^UC[\w-]{22}$/, c.name);
  for (const p of players) assert.match(p.division, /^[MF]PO$/, p.name);
  unique([...players, ...creators].map(c => c.id), 'channel');
  for (const l of [players, creators]) unique(l.map(c => slugify(c.name)), 'name');
});
test('tutorials are read by group, topic and video', async () => {
  const [g] = readTutorials('# Group\n\n## slug | Name | About\nabcdefghijk Channel | Title\n');
  assert.deepEqual(g, { name: 'Group', topics: [{ slug: 'slug', name: 'Name', about: 'About', videos: ['abcdefghijk'] }] });
  const topics = readTutorials(await text('tutorials.txt')).flatMap(g => g.topics);
  unique(topics.map(t => t.slug), 'topic');
  for (const t of topics) { assert.ok(t.name && t.about && t.videos.length, t.slug); for (const v of t.videos) assert.match(v, /^[\w-]{11}$/); }
  unique(topics.flatMap(t => t.videos), 'video');
});
