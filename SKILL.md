---
name: lam-video-ngan
description: Build a pain-first short vertical video (TikTok / Reels / Shorts, 1080x1920, at most 45 s) from an idea to a checked MP4 and captions. Starts from the viewer's pain with evidence, scores a value gate, writes the script, renders it with Remotion + ffmpeg and a free or paid voice, checks the safe zone, and sends it through an independent reviewer. Use when asked to "make a short", "make a video about <pain>", "turn this tip into a reel", or "/lam-video-ngan".
---

# lam-video-ngan

One short video, built the same way every time. The agent does the thinking steps (1-5, 8-10); step 0 checks the machine first;
the scripts do the mechanical ones (6-7). Nothing is built until the value gate passes, and
nothing is published until the owner says so.

Repo layout (this folder is the skill): `scripts/` pipeline, `template/` the Remotion project and
its checks, `references/` the rules and formats, `agents/video-reviewer.md` the reviewer,
`samples/` two example scripts. Setup once: `npm run setup` (installs the template and the voice
library; needs Node 20+ and ffmpeg/ffprobe on PATH). Keys come only from environment variables
(README.md, "Environment variables").

## Defaults (the house rules; every step below enforces them)

Full text and the reasons: `references/rules.md`.

1. **Spoken length <= 45 s. Hard gate.** `scripts/build_props.mjs` exits 3 over 45 s; the
   reviewer scores over 45 s at 3 or less. Cut the script, never raise the limit.
2. **The first sentence names the pain or the benefit.** No recap of a previous episode, no
   "what is X", no logo or channel intro, no greeting.
3. **One copyable takeaway with a save call to action** on screen near the end (a prompt, a rule
   or a checklist line the viewer can copy, then "save this").
4. **Speak to the scroller.** "You", their situation, their words; not a lecture about a topic.
5. **Compare with 2-3 top videos on the topic before scripting** (watched, linked, what they do
   and what you do differently).
6. One story, one tip, at most one number, readable on a phone.
7. Safe zone on a 1080x1920 frame: top 220, bottom 480, right 170, left 60 px. Text never
   leaves it. Backgrounds may bleed.
8. Black out anything confidential on screen (paths, emails, keys, ids, employer or client names).

## Steps (in order; each names its file)

0. **Kiểm tra môi trường (environment check). Always first, before anything else.** The user may be
   a non-developer on Claude Desktop (Code tab) who has never used a terminal. Run
   `node scripts/check-env.mjs` from this skill's folder (`npm run check`); it checks node (20+), npm,
   git, ffmpeg, ffprobe and the installed `node_modules` (voice library and `template/`), prints
   PASS / FAIL per tool with a hint for the OS (`win32` or `darwin`), and exits 1 if anything is
   missing. Then:
   - All PASS: say so in one line and continue to step 1.
   - Missing `node_modules`: run `npm run setup` in this folder (ask first, it downloads packages).
   - A tool is missing: explain in plain Vietnamese what it is and how to install it for THIS OS
     (Windows: `winget install OpenJS.NodeJS.LTS`, `winget install Git.Git`, `winget install Gyan.FFmpeg`;
     macOS: Node.js `.pkg` from nodejs.org or `brew install node`, `xcode-select --install`,
     `brew install ffmpeg`, which needs Homebrew from brew.sh). **Show the exact command and run it
     only after the user says yes.** Never install silently, never use `sudo`, never use a
     permission-bypass mode.
   - After any install that changes PATH, tell the user: quit Claude Desktop completely (Windows:
     tray icon, right-click, Quit; macOS: Cmd+Q) and reopen it, then ask you to check again.
     Desktop only picks up the new PATH when it restarts
     (https://code.claude.com/docs/en/desktop, "Session not finding installed tools").
   - If a tool is installed but the check still fails, see README "Lỗi thường gặp" (PATH, `FFMPEG` /
     `FFPROBE` variables).
   Do not start step 1 until every line is PASS.
1. **Pain.** Find the viewer's specific pain with evidence it is real and how often it appears
   (comments, posts, questions). Browsing a social site needs the owner's explicit yes first.
   -> `references/pain-research.md` (what to record, how to rank, the research file to write).
2. **Three questions with sources.** (a) What is the video about, what value does it give, what
   is that claim based on? (b) Real knowledge: every source with where it came from and its
   reliability (high / medium / low); a low source never puts a number on screen. (c) Why will
   people like it and follow (series promise, recurring format, what the next video gives)?
   Include the 2-3 top videos from default 5. -> `references/three-questions.md`.
3. **Value gate.** Score pain, audience, viewer value, hook, competitors, edge, format, real proof
   and the 3 questions, each 0-10 with evidence. Overall = the MINIMUM. A score rises only with
   new evidence. Build nothing until every score is >= 9; loop on the lowest. If the pain is
   weak, say so and recommend another topic instead of building. -> `references/value-gate.md`.
4. **Script.** Write the script file: spoken lines, one scene each, with the picture that carries
   it, the on-screen text, cues, the takeaway, sources. Check defaults 1-6.
   -> `references/script-format.md`, examples `samples/sample.script.json` (English) and
   `samples/sample-vi.script.json` (Vietnamese), respellings in `references/pronunciations.md`.
   Optional independent script review: `node template/tools/review-pack.mjs --stage script ...`
   (step 8 shows the reviewer call).
5. **Voice choice.** Free draft voice by default (Edge neural voices, no key):
   `scripts/tts_edge.mjs`. Paid final voice optional: `scripts/tts_elevenlabs.mjs` with
   `ELEVENLABS_API_KEY` / `ELEVENLABS_VOICE_ID` from the environment. Drafts always use the free
   voice; the paid voice is only for the final export after the owner's okay.
6. **Build.** `node scripts/make-video.mjs <script.json> <out-base>` runs: voice per passage ->
   `scripts/build_props.mjs` (word times, cues -> `at`, respelling, the 45 s gate, loudness) ->
   `scripts/render.mjs` (Remotion, H.264, 1080x1920) -> step 7. Re-run after every script edit.
   Without the template's scene kinds fitting, pick another kind from `template/README.md`.
7. **Checks (machine).** `template/tools/frame-check.mjs` (every text box inside the safe zone and
   on the layout grid; PNGs with the app-UI overlay in `<out-base>.check/`), then
   `scripts/check-video.mjs` (1080x1920, H.264, audio, length). Look at the overlay PNGs yourself.
   Optional: `template/tools/freeze-check.mjs`, `template/tools/dup-frames.mjs`.
8. **Independent reviewer.** Build the evidence pack and run the reviewer on it:
   `node template/tools/review-pack.mjs --stage draft <video.mp4> --script <script.md> --props <props.json>`
   then give the pack folder to the `video-reviewer` agent (`agents/video-reviewer.md`, copy it to
   `.claude/agents/`), save its answer with `node template/tools/review-save.mjs <pack> <reply.txt>`.
   Rubric: `template/review/rubric.md`. Pass = every score >= 8. Below pass: apply the top 3 fixes,
   rebuild, review again, at most 3 loops. A pass is not the owner's okay.
9. **Final.** Only after the owner's explicit okay for that video: re-voice with the paid voice
   if wanted (same script, same cues), rebuild, re-run steps 7-8 (`--stage final`).
10. **Captions.** One caption per platform: first line names the pain, includes the takeaway,
    asks to save, no confidential data, no claim the video does not make.
    -> `references/captions.md`. The owner posts by hand.

## Rules of conduct

- Stop every process you start (render, browsers).
- Keys only from environment variables; never write one into a file, a script or a commit.
- Ask before any social browsing or posting. Draft first; publish only on the owner's okay for
  that video.
- If a Mavue MCP is connected, its tools may replace steps 5-7; the rules and gates stay.
