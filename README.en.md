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

## Install (Claude Desktop, Code tab: no terminal needed)

Target reader: someone who has never opened a terminal. The step-by-step Vietnamese version with every button is in
[README.md](README.md); this is the short mirror. Two tracks, **Windows** and **macOS**. Sources: the official docs listed at the end.

You need a paid Claude plan: the docs list Pro, Max, Ultra, Team and Enterprise for the Code tab, and say the free claude.ai plan has no
Claude Code. The Desktop docs do not mention the Free plan for the Code tab specifically, so open the app and see. The Code tab ships with
Claude Code, so there is nothing else to install for it.

### Windows

1. **Claude Desktop.** Download from https://claude.ai/claude-code/desktop-download?platform=win, run it, open Claude from the Start menu, sign in.
   Click the **Code** tab in the sidebar. Under the prompt box, click the first control and pick the top entry in the **Local** group, then
   click the folder control, **Open folder...**, and choose a folder for your videos.
2. **Node.js, git, ffmpeg.** Easiest: paste into the Code tab, "Check whether node, npm, git and ffmpeg are installed. For anything missing, tell me how
   to install it with winget and ask me before running commands." Approve each prompt (`winget install OpenJS.NodeJS.LTS`, `Git.Git`, `Gyan.FFmpeg`).
   Or install by hand: Node.js LTS `.msi` from https://nodejs.org/en/download, Git for Windows from https://git-scm.com/downloads/win, and an ffmpeg build
   from https://ffmpeg.org/download.html unzipped to `C:\ffmpeg`, then add `C:\ffmpeg\bin` to PATH: Start, type "environment variables", **Edit the system
   environment variables**, **Environment Variables...**, select **Path** under *User variables*, **Edit**, **New**, paste, **OK** three times.
3. **Quit Claude Desktop completely and reopen it.** The docs: "On Windows, Desktop doesn't read PowerShell profiles, so set `PATH` in your user or system
   environment variables, then quit and reopen Desktop." Closing the window is not enough: right-click the Claude tray icon (bottom right, under the `^`), **Quit**.
4. **Install the skill by asking Claude** in the Code tab:
   "Install the skill from https://github.com/butterngo/lam-video-ngan into my personal skills folder (.claude\skills\lam-video-ngan in my user folder) with git clone,
   run npm run setup and npm run check there, and copy agents\video-reviewer.md to .claude\agents. Ask me before each command."
   Approve the `git clone`, `npm run setup`, `npm run check` and file-copy prompts. Because `.claude` is outside your video folder, Claude may ask for access to it
   (the docs do not describe the exact dialog).
5. **Check.** Type `/skills`: `lam-video-ngan` must be listed (else `/reload-skills`). Then paste "Make a short video about: <your topic>"
   (or `/lam-video-ngan`). The MP4 lands in the skill's `out/` folder; ask Claude to copy it into your project folder.

### macOS

1. **Claude Desktop.** https://claude.ai/claude-code/desktop-download?platform=mac, drag Claude to Applications, open it, sign in, click **Code**, pick **Local** and
   **Open folder...** as above.
2. **Node.js, git, ffmpeg.** Paste the same "check what is installed" request. Or: Node.js LTS `.pkg` from nodejs.org; git (most Macs have it; else `xcode-select --install`,
   click **Install** in the dialog); ffmpeg via Homebrew (https://brew.sh, one command pasted into Terminal and your Mac password, the only Terminal use here), then
   ask Claude to run `brew install ffmpeg`.
3. **Quit Claude Desktop with Cmd+Q and reopen it.** The docs: if Claude can't find tools like `npm` or `node`, "restart the desktop app to reload environment variables".
   The docs do not describe Homebrew or macOS GUI-app PATH specifically; if ffmpeg is still not found after a restart, ask Claude to find where it is installed.
4. **Install the skill by asking Claude** (same message, with `~/.claude/skills/lam-video-ngan` and `~/.claude/agents/`), approve each prompt.
5. **Check** with `/skills`, then make the first video as in Windows step 5.

### Permission mode, and what does not work

Use **Manual** (Claude asks before editing files or running commands) or **Accept edits**; never **Bypass permissions**. Uploading this skill to the Chat tab or
claude.ai does **not** work (30 MB limit, no ffmpeg, restricted network); the skills doc says Cowork and cloud sessions do not read `~/.claude/skills` on your machine,
only Local sessions do. The sample render (15 s) took about half a minute in our test on Windows; we have not timed a full video or a Mac.

### Common Desktop errors

- *node / npm is not recognized*: not installed, or Desktop has the old PATH. Fix the PATH, quit completely (Windows tray Quit, macOS Cmd+Q), reopen.
- *ffmpeg / ffprobe not found*: install ffmpeg (winget `Gyan.FFmpeg`, or brew), restart Desktop; or set `FFMPEG` / `FFPROBE` to the file paths.
- *Skill not listed in `/skills`*: `SKILL.md` must be directly at `.claude/skills/lam-video-ngan/SKILL.md` (not one folder deeper); run `/reload-skills`; make sure the session is Local.
- *No Code tab, or an upgrade prompt*: see the plan note above; the docs do not say whether Free gets the Code tab inside the app.

### Environment check

The skill's first step runs `npm run check` (`scripts/check-env.mjs`): PASS/FAIL for node (20+), npm, git, ffmpeg, ffprobe and the installed `node_modules`, with a fix
hint for your OS, and it only installs after you agree. `npm test` runs its tests.

### Terminal users

Install the CLI (`irm https://claude.ai/install.ps1 | iex` on PowerShell, `curl -fsSL https://claude.ai/install.sh | bash` on macOS/Linux), then:

```
git clone https://github.com/butterngo/lam-video-ngan ~/.claude/skills/lam-video-ngan     # or any folder; the repo root is the skill
cd ~/.claude/skills/lam-video-ngan
npm run setup                                          # template dependencies + the voice library
npm run check                                          # environment check
cp agents/video-reviewer.md ~/.claude/agents/          # the independent reviewer (optional but recommended)
```

The first render downloads Remotion's headless Chrome (about 130 MB).

Sources (read 2026-12-12): https://code.claude.com/docs/en/desktop , https://code.claude.com/docs/en/desktop-quickstart ,
https://code.claude.com/docs/en/skills , https://code.claude.com/docs/en/setup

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
| `scripts/` | `make-video.mjs` (driver), `check-env.mjs` (environment check), `tts_edge.mjs`, `tts_elevenlabs.mjs`, `build_props.mjs`, `render.mjs`, `check-video.mjs` |
| `template/` | the Remotion project (scene kinds, themes, safe zone), its tools (`frame-check`, review pack) and the review rubric |
| `references/` | rules, pain research, three questions, value gate, script format, captions, pronunciations |
| `agents/video-reviewer.md` | the independent reviewer agent |
| `samples/` | two example script files |

## Licence

MIT, see `LICENSE`. Fonts: SIL OFL (`template/public/fonts`). Emoji: Fluent Emoji 3D, MIT, Microsoft
(`template/public/emoji/CREDITS.md`).
