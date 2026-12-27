// Reads config/tutorials.txt: "# group", "## short name | name | what it is about", then one video per line.
// Only the video id at the start of the line counts. The rest is there to make the list readable.
export function readTutorials(text) {
  const groups = [];
  for (const line of text.split('\n').map(l => l.trim()).filter(Boolean)) {
    if (line.startsWith('## ')) {
      const [slug, name, about] = line.slice(3).split('|').map(s => s.trim());
      groups.at(-1).topics.push({ slug, name, about, videos: [] });
    } else if (line.startsWith('# ')) groups.push({ name: line.slice(2), topics: [] });
    else groups.at(-1).topics.at(-1).videos.push(line.split(' ')[0]);
  }
  return groups;
}
