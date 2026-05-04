# Audio routes (fork addition)

This fork extends upstream `nicholasodonnell/gameday` with audio-only HLS endpoints parallel to the existing video routes. Lives on the `feature/audio-routes` branch.

| Route | Purpose |
|---|---|
| `GET /audio/:team.m3u8` | Master playlist for the team's English-language Gameday Audio |

Audio responses set `Access-Control-Allow-Origin: *` so they can be played directly from a browser on a different origin without an extra proxy hop *for the master playlist itself*. The upstream URLs embedded in those masters (segments, AES keys) still come from `tv-fst.mlb.com`, which has no CORS — so a downstream consumer routing audio through a CORS-passthrough proxy (e.g., the watch page on `mlb.obsidianbay.net/watch`) is the practical setup.

## Implementation notes

Auth, session, and playback-init logic are reused from the existing video flow — only the EPG feed selection (`epg.audioFeeds` instead of `epg.videoFeeds`) and the bitrate stage (skipped for audio) differ.

- **`GameService.getLiveAudioGame(team)`** — mirror of `getLiveGame` that filters `epg.audioFeeds` by `language === 'en'` and prefers feeds whose `mediaFeedSubType` matches either the numeric `TeamId` or the team-key abbreviation, falling back to the first English feed otherwise. Logs the fallback path for debugging.
- **`StreamService.createAudioStream(game, session, token)`** — calls the same `mediaGateway.initPlaybackSession` GraphQL mutation as video, but skips the `fetchBitrateFromPlaylist` step. Returns `playback.url` directly (the master playlist). Stores a `bitrate: 0` sentinel in the `stream` table. The `Stream`/`StreamEntity` `bitrate` type is widened to `StreamBitrate = Bitrate | 0` so the sentinel is honestly typed instead of cast through `unknown`.
- **`PlaylistService.getAudioStreamForTeam(team)`** — same shape as `getStreamForTeam`, but calls the audio variants.
- **`PlaylistController` `@Get('audio/:team.m3u8')`** — emits `Access-Control-Allow-Origin: *` on the success path and on both off-air and blackout fallback renders, so browsers can read the body in all cases.
- **`views/audio.hbs`** — minimal HLS master template:
  ```
  #EXTM3U
  #EXT-X-VERSION:4
  #EXT-X-INDEPENDENT-SEGMENTS
  #EXT-X-STREAM-INF:CODECS="mp4a.40.2"
  {{ stream }}
  ```
  No `AUDIO=` rendition group reference (which would require a matching `#EXT-X-MEDIA` declaration per RFC 8216 §4.3.4.2).

## Build & deploy

```sh
cd ~/git/gameday
git checkout feature/audio-routes
docker build -t gameday-audio:latest .
```

The compose file at `/mnt/es2/opt/docker/services/mlb-gameday.yaml` references `image: gameday-audio:latest`. After build, recreate:

```sh
cd /home/anthony && docker compose up -d mlb-gameday
```

## Rollback

Revert the compose `image:` line to `nicholasodonnell/gameday:latest` and `docker compose up -d`. The watch page's listen pill auto-falls-back to TuneIn when audio routes 404.
