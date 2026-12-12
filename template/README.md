# lam-video-ngan template

The Remotion project that draws the video: composition `LamVideoNganChannel`, 1080x1920, 30 fps.

- Input: `props.json` as written by `scripts/build_props.mjs` (type `ChannelProps` in `src/types.ts`).
- Scene kinds: `title`, `list`, `number`, `quote`, `diagram`, `source`, `cta`, `photo` / `shot`
  (a picture or clip full frame), and the diagram-first kinds `hub`, `loop`, `grid`, `metaphor`,
  `equation`, `compare`, `route`, `phone`, `waterfall`. Fields of each: the `Scene` interface.
- Themes: `light`, `dark`, `black` (`theme` in the script).
- Everything is placed on one layout grid inside the safe box (top 220, bottom 480, right 170,
  left 60 px); text shrinks to fit instead of overflowing.
- One subtitle card at the bottom: the line's caption, then the words as they are said.
- Fonts: Be Vietnam Pro and Noto Serif (SIL OFL, licence files in `public/fonts/`). Emoji:
  Fluent Emoji 3D, MIT (`public/emoji/CREDITS.md`).

Tools (`tools/`):

| Tool | What it does |
|---|---|
| `frame-check.mjs <props> <outDir> [--public <dir>]` | one PNG per scene with the TikTok / Reels UI mock, safe box and every text box outlined; exit 1 when text crosses or the layout is misaligned, 0 ok, 2 could not run |
| `stills.mjs <props> <outDir> <sec>[=name]...` | clean PNG stills at chosen seconds |
| `freeze-check.mjs`, `dup-frames.mjs` | find frozen or duplicated frames in a render |
| `diacritics-sheet.mjs` | render a sheet of stacked-diacritic strings to check the font |
| `review-pack.mjs` | build the evidence pack for the reviewer (needs ffmpeg; a whisper.cpp binary and model for the transcript, or `--no-transcript`) |
| `review-save.mjs` | validate and save the reviewer's answer |

Install: `npm install` here (the repo's `npm run setup` does it). The first render downloads
Remotion's headless Chrome (about 130 MB).
