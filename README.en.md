# lam-video-ngan

Vietnamese (main README): [README.md](README.md)

`lam-video-ngan` = "make short video". Tell Claude Code a topic (`/lam-video 5 money-saving tips`) and it writes a short
Vietnamese script, picks scenes from a small template set (charts, maps, a 3D globe, kinetic text, a love story), renders a
**1080x1920 mp4** for TikTok / Reels / Shorts on your own machine and drafts the caption. It never posts for you and never
browses TikTok, Facebook or YouTube.

Two open-source renderers: **[hyperframes](https://github.com/heygen-com/hyperframes)** (the template scenes, default) and
**[Remotion](https://www.remotion.dev/)** (explainer videos whose diagram scenes follow the spoken words).

## Samples

No music, no real faces, no logos. Click a preview to open the mp4.

[![chart](docs/preview/chart.gif)](samples/videos/chart.mp4)
[![vn flight map](docs/preview/vn-flight.gif)](samples/videos/vn-flight.mp4)
[![globe](docs/preview/globe.gif)](samples/videos/globe.mp4)
[![love story](docs/preview/love-story.gif)](samples/videos/love-story.mp4)
[![tips](docs/preview/tips.gif)](samples/videos/tips.mp4)
[![explainer (Remotion)](docs/preview/explainer.gif)](samples/videos/explainer.mp4)

Each one is built from a small file in `samples/`; rebuild them all with `npm run samples`.

## Install (once)

1. Claude Code ([Desktop app, Code tab](https://code.claude.com/docs/en/desktop-quickstart) or [CLI](https://code.claude.com/docs/en/setup)); a paid Claude plan.
2. Node.js 20+, git, ffmpeg (`winget install OpenJS.NodeJS.LTS Git.Git Gyan.FFmpeg` on Windows, `brew install node git ffmpeg` on macOS). Restart Claude afterwards.
3. `git clone https://github.com/butterngo/lam-video-ngan.git`, open the folder in Claude Code.
4. `npm run setup` (packages plus a headless Chrome of about 130 MB; skipped if Chrome or Edge is already installed for hyperframes). `npm run check` should say `All ready.`

## First video

Open the folder in Claude Code, type `/lam-video <topic>`, answer the one question if asked, wait a few minutes, take
`out/<name>.mp4` and the caption. Voice is optional (free Edge TTS `vi-VN-NamMinhNeural`, needs internet); the default video is silent.
Rendering itself works offline.

## Templates (hyperframes)

`headline-slam`, `word-rise`, `typewriter` (kinetic text); `bar-ranking`, `donut-split`, `before-after` (data);
`vn-flight-map`, `world-globe-zoom` (maps; Hoang Sa and Truong Sa are drawn as Vietnam); `years-counter`, `two-hearts`,
`together-silhouettes` (love / story). `npm run templates` lists them; each folder under `hyperframes/templates/` has `template.json` and a working `sample.json`.
Safe zone used: nothing important in the top 220 px, bottom 480 px, left or right 170 px; the templates keep text in x 180-900, y 244-1176.

## Licences

- This repo: MIT. **hyperframes**: Apache-2.0 (telemetry off in every script). Three templates are modified ports of hyperframes registry
  components: NOTICE and attribution in `hyperframes/NOTICE` and `hyperframes/THIRD_PARTY.md`.
- **Remotion**: free for individuals and companies of up to 3 people; larger companies need a Remotion Company License:
  https://www.remotion.pro/license (see https://www.remotion.dev/docs/license). If that applies to you and you do not want to buy it, use only the hyperframes path.
- GSAP (no-charge licence), three.js (MIT), Be Vietnam Pro (OFL), Natural Earth (public domain), Fluent Emoji (MIT): see `hyperframes/THIRD_PARTY.md`.
- **Music**: none is included or added. Use music you have the rights to, or add music inside TikTok itself.

## Command line

```bash
npm run templates
node scripts/hf-render.mjs bar-ranking out/a.mp4 --dur 8 --theme dark
node scripts/hf-make.mjs samples/chart.plan.json out/chart.mp4      # plan file: { theme, voice, scenes: [ { template, dur, say, params } ] }
node scripts/make-video.mjs samples/sample-vi.script.json out/explainer   # Remotion + voice
npm test
```
