# lam-video-ngan

Bản tiếng Việt: [README.md](README.md)

> **About the name:** `lam-video-ngan` = *làm video ngắn* (Vietnamese for "make short videos").

A [Claude Code](https://claude.com/claude-code) skill that builds **pain-first short vertical
videos** (TikTok / Reels / Shorts, 1080x1920, at most 45 s) from an idea to a checked MP4 and
captions.

![sample render](docs/sample.gif)

The sample above is rendered from `samples/sample.script.json` by one command. A short is built in
ten steps and the skill does not skip one:

1. the viewer's **pain**, with evidence; 2. **three questions** with sources; 3. a **value gate**
(every score 9 or more, overall = the minimum); 4. the **script**; 5. the **voice** (free by
default); 6. the **build** (Remotion + ffmpeg); 7. **machine checks** (safe zone, layout, file);
8. an **independent reviewer** (pass = every score 8 or more); 9. the **final** after the owner's
okay; 10. **captions**.

Defaults built in (`references/rules.md`): spoken length **at most 45 s** (hard gate); the first
sentence names the pain or the benefit; one **copyable takeaway** and a save call to action;
speak to the scroller; compare with 2-3 top videos before scripting; text stays inside the
TikTok / Reels safe zone.

## Install

Needs Node 20+ and ffmpeg + ffprobe on your PATH.

```
git clone https://github.com/butterngo/lam-video-ngan ~/.claude/skills/lam-video-ngan     # or any folder; the repo root is the skill
cd ~/.claude/skills/lam-video-ngan
npm run setup                                          # template dependencies + the voice library
cp agents/video-reviewer.md ~/.claude/agents/          # the independent reviewer (optional but recommended)
```

The first render downloads Remotion's headless Chrome (about 130 MB).

## Claude Desktop (no terminal)

The Code tab in Claude Desktop runs Claude Code; a Local session loads skills from `~/.claude/skills` (https://code.claude.com/docs/en/desktop). On Windows, put Node.js and ffmpeg on the Windows PATH (Desktop does not read PowerShell profiles) and restart the app. Uploading this skill to the claude.ai chat does not work (30 MB file limit, no ffmpeg, restricted network). See the Vietnamese README for step-by-step instructions.

## Use

In Claude Code: "make a short about <pain>" or `/lam-video-ngan`. The agent walks the steps in
`SKILL.md`. The mechanical part also runs on its own:

```
npm run render:sample                                  # 3-scene English sample -> out/sample.mp4
node scripts/make-video.mjs samples/sample-vi.script.json out/sample-vi   # Vietnamese sample
node scripts/make-video.mjs my.script.json out/my-video                   # your script
```

`make-video.mjs` runs voice -> word times and cues -> the 45 s gate -> render -> frame-check ->
video check, and exits non-zero when a check fails (3 = the 45 s gate, 1 = a check, 2 = setup).
Script format: `references/script-format.md`.

## Voices

- **Default, free:** Microsoft Edge neural voices through [msedge-tts](https://www.npmjs.com/package/msedge-tts)
  (MIT), no key. `node scripts/tts_edge.mjs --voices en` lists voices. If the service does not
  send word times for a voice, the words are timed by an estimate (good to about 150 ms) and the
  script says so.
- **Optional, paid:** ElevenLabs, `scripts/tts_elevenlabs.mjs`, keys from the environment.
  (Written to the service's documented API; not exercised in the tests, which have no key.)
- **Pronunciations:** an editable table, `references/pronunciations.md`, with a Vietnamese example.
  Spoken text is respelled; the screen keeps the original spelling.

## Environment variables

Keys are read only from the environment. Never put one in a file.

| Variable | Used by | Meaning |
|---|---|---|
| `ELEVENLABS_API_KEY` | `scripts/tts_elevenlabs.mjs` | your ElevenLabs key (optional) |
| `ELEVENLABS_VOICE_ID` | same | the voice id (or `--voice`) |
| `ELEVENLABS_MODEL` | same | default `eleven_multilingual_v2` |
| `LVN_EDGE_VOICE` | `scripts/tts_edge.mjs` | default Edge voice name |
| `FFMPEG`, `FFPROBE` | scripts, review pack | paths when not on PATH |
| `LVN_WHISPER`, `LVN_WHISPER_MODEL` | `template/tools/review-pack.mjs` | whisper.cpp binary and ggml model for the reviewer's transcript (or pass `--no-transcript`) |

## What is in the repo

| Path | What |
|---|---|
| `SKILL.md` | the skill: defaults and the ordered steps, each naming its file |
| `scripts/` | `make-video.mjs` (driver), `tts_edge.mjs`, `tts_elevenlabs.mjs`, `build_props.mjs`, `render.mjs`, `check-video.mjs` |
| `template/` | the Remotion project (scene kinds, themes, safe zone), its tools (`frame-check`, review pack) and the review rubric |
| `references/` | rules, pain research, three questions, value gate, script format, captions, pronunciations |
| `agents/video-reviewer.md` | the independent reviewer agent |
| `samples/` | two example script files |

## Licence

MIT, see `LICENSE`. Fonts: SIL OFL (`template/public/fonts`). Emoji: Fluent Emoji 3D, MIT, Microsoft
(`template/public/emoji/CREDITS.md`).
