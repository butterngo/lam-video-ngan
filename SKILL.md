---
name: lam-video-ngan
description: Make a short vertical video (TikTok / Reels / Shorts, 1080x1920 mp4, at most 45 s) from a topic. Writes a short Vietnamese script, picks scenes from a small set of hyperframes templates (charts, maps, globe, kinetic text, love story) or from the Remotion diagram scenes, renders locally with ffmpeg, checks the TikTok safe zone, and drafts the caption. Voice is optional (free Edge TTS), music is never added. Use when asked to "make a video", "làm video", "tạo video về <chủ đề>", or "/lam-video".
---

# lam-video-ngan

One short video, built the same way every time, all on this machine. Nothing is published by the
agent: the owner posts by hand. There is no social-site browsing in this repo; never open, scroll
or scrape TikTok, Facebook or YouTube. Pain and facts come from the owner and from files they give.

Two render engines, both local:

| Path | Use it for | Command |
|---|---|---|
| **A. hyperframes** (default) | charts, maps, globe, kinetic text, love / story scenes, before-after | `node scripts/hf-make.mjs <plan.json> <out.mp4>` |
| **B. Remotion** | an explainer where the spoken words drive the diagram scenes (needs the voice, so internet) | `node scripts/make-video.mjs <script.json> <out-base>` |

Folders: `hyperframes/templates/` the A templates (each has `template.json` = what it is for and its
params, and `sample.json` = a working example), `template/` the Remotion project, `scripts/`,
`samples/` plan and script examples, `references/` rules, `agents/video-reviewer.md` an optional reviewer.

## Defaults

Full text: `references/rules.md`.

1. Spoken or on-screen length <= 45 s (path B enforces it; keep path A under 45 s too).
2. The first scene names the pain or the benefit. No greeting, no logo, no "what is X".
3. One idea, one takeaway the viewer can copy or save; at most one number.
4. 1080x1920. TikTok safe zone: nothing important in the top 220 px, bottom 480 px, left or right
   170 px. The hyperframes templates already keep all text in x 180-900, y 244-1176.
5. No confidential data on screen. No real people's faces, no brand logos, no copyrighted music.

## Steps

0. **Environment.** Run `node scripts/check-env.mjs` (`npm run check`). It checks node (20+), npm, git,
   ffmpeg, ffprobe, Chrome (or Edge) and `node_modules`. Anything missing: explain in plain Vietnamese,
   show the exact install command for THIS OS (Windows: `winget install OpenJS.NodeJS.LTS`,
   `winget install Gyan.FFmpeg`; macOS: `brew install node ffmpeg`) and run it only after the owner says yes.
   Missing `node_modules`: `npm run setup` (ask first, it downloads packages). After a PATH change the
   owner must restart Claude. Never use sudo, never install silently.
1. **Topic and pain.** If the owner gave only a topic, ask ONE short question: who is the viewer and
   what problem do they have? -> `references/pain.md`.
2. **Script.** 3-6 short Vietnamese lines, one scene each, at most 45 s. Hook first, takeaway last.
   Respellings for the voice: `references/pronunciations.md`.
3. **Pick scenes.** Run `npm run templates` and choose a template per line (path A), or write a
   Remotion script (path B, `references/script-format.md`, `samples/sample-vi.script.json`).
   For each chosen template read `hyperframes/templates/<id>/template.json` (params and limits) and
   copy the shape of its `sample.json`. Keep text short (see `maxLength`).
4. **Plan file.** Write `my-videos/<slug>.plan.json` (git-ignored):
   `{ "title", "theme": "dark|light|black", "voice": false, "scenes": [ { "template", "dur", "say", "params" } ] }`.
   See `samples/*.plan.json`. `voice: false` = silent. `voice: { "name": "vi-VN-NamMinhNeural" }` and a
   `say` line per scene = free Vietnamese voice (needs internet; the scene is lengthened to fit the line).
5. **Render.** `node scripts/hf-make.mjs my-videos/<slug>.plan.json out/<slug>.mp4`. A few seconds to a
   minute per scene; 3D scenes (globe) are slower. One scene alone: `node scripts/hf-render.mjs <template> out/x.mp4`.
6. **Check.** The script runs `scripts/check-video.mjs` itself (1080x1920, H.264, length). Look at 2-3
   frames yourself: `ffmpeg -i out/<slug>.mp4 -vf fps=1/3 out/<slug>-%02d.png`, and fix text that is too long.
7. **Caption.** One caption: first line names the pain, includes the takeaway, asks to save.
   -> `references/captions.md`. Tell the owner: add music on TikTok itself, or use music you own the rights to.
8. **Hand over** the mp4 path. The owner posts. Never post for them.

## Optional, for a more careful video (path B and the owner asks)

The old quality loop is still here: value gate (`references/value-gate.md`), three questions
(`references/three-questions.md`), an independent reviewer (`agents/video-reviewer.md`, rubric in
`template/review/rubric.md`, tools `template/tools/review-pack.mjs` and `review-save.mjs`), frame
checks (`template/tools/frame-check.mjs`). Pass = every score >= 8. A pass is not the owner's okay.

## Rules of conduct

- Stop every process you start (render, Chrome).
- hyperframes runs with telemetry off (`HYPERFRAMES_NO_TELEMETRY=1`, `DO_NOT_TRACK=1`); the scripts
  set this. Use only its `render` through the scripts, not `preview` or `publish`.
- Keys only from environment variables, never into a file or a commit. The paid ElevenLabs voice is
  optional and only with the owner's okay (`scripts/tts_elevenlabs.mjs`).
- Never add music to a file. Never post.
