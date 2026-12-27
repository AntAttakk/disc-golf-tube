# DiscGolfTube

A website that gathers disc golf from YouTube: tournament coverage sorted by event and round, the channels of players and creators, and tutorials sorted by topic.

GitHub Actions rebuilds and publishes it several times a day (`.github/workflows/update.yml`). The job needs a repository secret named `YOUTUBE_API_KEY`, a key for the YouTube Data API v3.

- Add a channel in `config/channels.json`.
- Add a tournament in `config/events.txt`, one per line: short name, name, first day, last day, place, level, words to look for in video titles. Tournaments that aren't listed still appear, under "Smaller events".
- Change the season in `config/season.json`.
- Add a player or creator in `config/people.json`, with the channel's id. Check that the channel really is theirs. Players have been filmed on a card at a top event since 2023, have won a major, or play the current season's tour, and have a channel of their own. Creators have at least 10,000 subscribers and have posted since 2024. Companies that make discs and channels that mainly film tournaments are left out.
- Add a tutorial in `config/tutorials.txt`, under its topic, best place to start first. Only the video id counts; the rest of the line is a note.

To run it on your own computer with Node 22:

    YOUTUBE_API_KEY=... node scripts/collect.mjs
    YOUTUBE_API_KEY=... node scripts/collect-people.mjs
    YOUTUBE_API_KEY=... node scripts/collect-tutorials.mjs
    node scripts/build.mjs
    node scripts/build-people.mjs
    npx serve public

`node --test scripts/*.test.mjs` checks how video titles are sorted and that the lists in `config` are sound.

Videos belong to the channels that made them and are played through YouTube.
