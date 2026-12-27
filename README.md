# Disc Golf Tournaments

A website that gathers disc golf tournament coverage from YouTube, sorted by event and round.

GitHub Actions rebuilds and publishes it several times a day (`.github/workflows/update.yml`). The job needs a repository secret named `YOUTUBE_API_KEY`, a key for the YouTube Data API v3.

- Add a channel in `config/channels.json`.
- Add a tournament in `config/events.txt`, one per line: short name, name, first day, last day, place, level, words to look for in video titles. Tournaments that aren't listed still appear, under "Smaller events".
- Change the season in `config/season.json`.

To run it on your own computer with Node 22:

    YOUTUBE_API_KEY=... node scripts/collect.mjs
    node scripts/build.mjs
    npx serve public

`node --test scripts/*.test.mjs` checks how video titles are sorted.

Videos belong to the channels that made them and are played through YouTube.
