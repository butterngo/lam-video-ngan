// Evidence pack for the independent video reviewer. The reviewer
// (.claude/agents/video-reviewer.md) reads ONLY this folder: frames, contact sheets, the Whisper
// transcript, the inputs of the stage and rubric.md. It never sees the code, the task or the
// builder's notes, so the builder never grades its own work.
//
//   node tools/review-pack.mjs --stage draft <video.mp4> [--script <script.md>] [--reference <ref.mp4>]
//        [--props <video.props.json>] [--every <sec>] [--voice <name>] [--out <dir>] [--no-transcript]
//   node tools/review-pack.mjs --stage final <final.mp4> --draft <approved-draft.mp4> [--captions <file>]... [--out <dir>]
//   node tools/review-pack.mjs --stage idea --idea <idea-card.md> --research <research.md> [--ledger <file>] [--in <file>]... [--out <dir>]
//   node tools/review-pack.mjs --stage script --script <script.md> [--idea <idea-card.md>] [--in <file>]... [--out <dir>]
//
// --stage defaults to draft. The pack folder defaults to
// ./out/review/<name>/<stage>/ (name = the video's or the main file's base name).
// Needs ffmpeg and ffprobe (PATH, or FFMPEG / FFPROBE). The transcript needs whisper-cli and a
// ggml model: --whisper / SHORTSMITH_WHISPER and --whisper-model / SHORTSMITH_WHISPER_MODEL (default
// ./models/ggml-small-q5_1.bin, a whisper.cpp model you download yourself).
// Exits 0 when the pack is written, 2 when it could not be.
import { execFileSync, spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "..");
export const RUBRIC = join(root, "review", "rubric.md");
export const STAGES = ["idea", "script", "draft", "final"];

// House safe box on 1080x1920 (~/.claude/CLAUDE.md, Making a video step 9).
export const SAFE = { top: 220, bottom: 480, right: 170, left: 60, width: 1080, height: 1920 };
const THUMB = { w: 270, h: 480 };
const SHEET_COLS = 8;
const SHEET_MAX = 24;

const FFMPEG = process.env.FFMPEG || "ffmpeg";
const FFPROBE = process.env.FFPROBE || "ffprobe";
const FONT = ["C:/Windows/Fonts/arialbd.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", "/System/Library/Fonts/Supplemental/Arial Bold.ttf"].find((f) => existsSync(f));

// ---------- argument parsing ----------

const MULTI = new Set(["in", "captions"]);
const FLAGS = new Set(["no-transcript"]);
export function parseArgs(argv) {
  const opts = { stage: "draft", in: [], captions: [], positional: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith("--")) {
      opts.positional.push(a);
      continue;
    }
    const key = a.slice(2);
    if (FLAGS.has(key)) {
      opts[key.replace(/-(\w)/g, (_, c) => c.toUpperCase())] = true;
      continue;
    }
    const value = argv[++i];
    if (value === undefined) throw new Error(`${a} needs a value`);
    if (MULTI.has(key)) opts[key].push(value);
    else opts[key.replace(/-(\w)/g, (_, c) => c.toUpperCase())] = value;
  }
  if (!STAGES.includes(opts.stage)) throw new Error(`--stage must be one of ${STAGES.join(", ")}`);
  return opts;
}

// ---------- rubric ----------

// The Common part plus the stage's own section, and the item ids of that section.
export function stageRubric(text, stage) {
  const parts = text.split(/^## /m);
  const head = parts[0];
  const common = parts.find((p) => p.startsWith("Common"));
  const section = parts.find((p) => p.startsWith(`Stage: ${stage}`));
  if (!common || !section) throw new Error(`rubric.md has no Common or "Stage: ${stage}" section`);
  const items = [...section.matchAll(/^- `([a-z]+\.[a-z_]+)`/gm)].map((m) => m[1]);
  return { markdown: `${head}## ${common}## ${section}`.trimEnd() + "\n", items };
}

// ---------- ffmpeg helpers ----------

const run = (bin, args) => execFileSync(bin, args, { stdio: ["ignore", "pipe", "pipe"], maxBuffer: 64 * 1024 * 1024, windowsHide: true }).toString();
const runErr = (bin, args) => {
  // ffmpeg prints its analysis on stderr.
  try {
    execFileSync(bin, args, { stdio: ["ignore", "ignore", "pipe"], maxBuffer: 64 * 1024 * 1024, windowsHide: true });
    return "";
  } catch (err) {
    throw new Error(`${bin} failed: ${String(err.stderr ?? err.message).slice(-600)}`);
  }
};
const ffmpegLog = (args) => spawnSync(FFMPEG, [...args, "-f", "null", "-"], { maxBuffer: 64 * 1024 * 1024, windowsHide: true, encoding: "utf8" }).stderr ?? "";

export function probe(video) {
  const json = JSON.parse(run(FFPROBE, ["-v", "error", "-print_format", "json", "-show_format", "-show_streams", video]));
  const v = json.streams.find((s) => s.codec_type === "video");
  const a = json.streams.find((s) => s.codec_type === "audio");
  return { durationSec: Number(json.format.duration), width: v?.width ?? 0, height: v?.height ?? 0, hasAudio: Boolean(a) };
}

// The filter that draws the TikTok / Reels UI mock (dark bands where the app UI sits) and the safe
// box (green lines) over a frame of the given size.
export function overlayFilter(width, height) {
  const sx = width / SAFE.width;
  const sy = height / SAFE.height;
  const x = (n) => Math.round(n * sx);
  const y = (n) => Math.round(n * sy);
  const L = x(SAFE.left);
  const R = width - x(SAFE.right);
  const T = y(SAFE.top);
  const B = height - y(SAFE.bottom);
  const box = (bx, by, bw, bh, color, t = "fill") => `drawbox=x=${bx}:y=${by}:w=${bw}:h=${bh}:color=${color}:t=${t}`;
  const parts = [
    // Top: status + search bar band.
    box(0, 0, width, T, "black@0.45"),
    box(x(200), y(95), x(680), y(60), "white@0.55"),
    // Right: avatar, like, comment, save, share column.
    box(R, y(820), width - R, B - y(820), "black@0.45"),
    ...[0, 1, 2, 3, 4].map((k) => box(R + x(35), y(860) + k * y(115), x(100), y(90), "white@0.6")),
    // Bottom: caption lines and the promote bar.
    box(0, B, width, height - B, "black@0.45"),
    box(x(40), B + y(60), x(560), y(36), "white@0.55"),
    box(x(40), B + y(115), x(760), y(30), "white@0.45"),
    box(x(40), B + y(160), x(640), y(30), "white@0.45"),
    box(0, height - y(110), width, y(110), "white@0.3"),
    // Safe box edges.
    box(L, 0, 4, height, "lime@0.9"),
    box(R - 4, 0, 4, height, "lime@0.9"),
    box(0, T, width, 4, "lime@0.9"),
    box(0, B - 4, width, 4, "lime@0.9"),
  ];
  return parts.join(",");
}

const ffText = (file) => file.replace(/\\/g, "/").replace(/:/g, "\\:").replace(/'/g, "\\'");

function label(text, scratch, name) {
  if (!FONT) return "";
  const f = join(scratch, `${name}.txt`);
  writeFileSync(f, text);
  return `,drawtext=fontfile='${ffText(FONT)}':textfile='${ffText(f)}':fontsize=34:fontcolor=white:box=1:boxcolor=black@0.7:boxborderw=8:x=10:y=10`;
}

export const stamp = (t) => `${t.toFixed(1).padStart(5, "0")}s`;

// Frame times: from layout data when present (late in each scene, as frame-check does), else every
// `every` seconds from 0.5 s.
export function frameTimes({ durationSec, props, every }) {
  if (props?.scenes?.length) {
    return props.scenes.map((s) => ({ t: Math.min(durationSec - 0.05, Math.max(s.from, s.to - 0.3)), scene: s.index + 1, kind: s.kind }));
  }
  const out = [];
  for (let t = 0.5; t < durationSec - 0.3; t += every) out.push({ t: Math.round(t * 100) / 100 });
  return out;
}

function grab(video, t, file) {
  runErr(FFMPEG, ["-y", "-v", "error", "-ss", String(t), "-i", video, "-frames:v", "1", file]);
}

// Frames (clean + overlay) and thumbnails labelled with their time. Returns the frame list.
function shootFrames(video, info, times, outDir, scratch, prefix) {
  mkdirSync(join(outDir, "frames"), { recursive: true });
  mkdirSync(join(outDir, "overlay"), { recursive: true });
  const thumbs = join(scratch, `${prefix}-thumbs`);
  const othumbs = join(scratch, `${prefix}-othumbs`);
  mkdirSync(thumbs, { recursive: true });
  mkdirSync(othumbs, { recursive: true });
  const overlay = overlayFilter(info.width, info.height);
  const frames = times.map((ft, k) => {
    const n = String(k + 1).padStart(3, "0");
    const name = `${prefix}-${n}-t${stamp(ft.t)}.png`;
    const clean = join(outDir, "frames", name);
    const over = join(outDir, "overlay", name);
    grab(video, ft.t, clean);
    runErr(FFMPEG, ["-y", "-v", "error", "-i", clean, "-vf", overlay, over]);
    const lab = label(`#${k + 1}  ${stamp(ft.t)}`, scratch, `${prefix}-label-${n}`);
    runErr(FFMPEG, ["-y", "-v", "error", "-i", clean, "-vf", `scale=${THUMB.w * 2}:${THUMB.h * 2}${lab},scale=${THUMB.w}:${THUMB.h}`, join(thumbs, `${n}.png`)]);
    runErr(FFMPEG, ["-y", "-v", "error", "-i", over, "-vf", `scale=${THUMB.w * 2}:${THUMB.h * 2}${lab},scale=${THUMB.w}:${THUMB.h}`, join(othumbs, `${n}.png`)]);
    return { n: k + 1, t: ft.t, ...(ft.scene ? { scene: ft.scene, kind: ft.kind } : {}), frame: `frames/${name}`, overlay: `overlay/${name}` };
  });
  return { frames, thumbs, othumbs };
}

// Contact sheets of at most SHEET_MAX thumbnails each (8 columns), so one sheet stays readable.
function sheets(thumbDir, count, outDir, base) {
  const files = [];
  for (let start = 0; start < count; start += SHEET_MAX) {
    const n = Math.min(SHEET_MAX, count - start);
    const rows = Math.ceil(n / SHEET_COLS);
    const cols = Math.min(SHEET_COLS, n);
    const file = `${base}-${String(start / SHEET_MAX + 1).padStart(2, "0")}.png`;
    runErr(FFMPEG, ["-y", "-v", "error", "-framerate", "1", "-start_number", String(start + 1), "-i", join(thumbDir, "%03d.png"), "-vf", `tile=${cols}x${rows}:padding=6:color=0x222222`, "-frames:v", "1", join(outDir, file)]);
    files.push(file);
  }
  return files;
}

// ---------- transcript ----------

const letters = (text) => text.toLowerCase().replace(/đ/g, "d").normalize("NFD").replace(/[^a-z0-9]/g, "");

// Words of whisper-cli's --output-json-full file, as whisper heard them, with their DTW time less
// the model's lag.
export function transcriptOf(json, lagSec = 0.09) {
  const words = [];
  const segments = [];
  for (const seg of json.transcription ?? []) {
    segments.push({ from: (seg.offsets?.from ?? 0) / 1000, to: (seg.offsets?.to ?? 0) / 1000, text: String(seg.text ?? "").trim() });
    for (const token of seg.tokens ?? []) {
      const text = token.text ?? "";
      if (text.startsWith("[_") || typeof token.t_dtw !== "number" || token.t_dtw < 0) continue;
      const at = Math.max(0, token.t_dtw / 100 - lagSec);
      const last = words[words.length - 1];
      if (text.startsWith(" ") || !last) words.push({ text: text.trim(), t: Math.round(at * 100) / 100 });
      else last.text += text;
    }
  }
  return { words: words.filter((w) => w.text.length), segments };
}

function whisperPaths(opts) {
  const bin = opts.whisper ?? process.env.SHORTSMITH_WHISPER;
  const model = opts.whisperModel ?? process.env.SHORTSMITH_WHISPER_MODEL ?? join(process.cwd(), "models", "ggml-small-q5_1.bin");
  if (!bin || !existsSync(bin)) throw new Error("whisper-cli not found: pass --whisper <whisper-cli.exe> or set SHORTSMITH_WHISPER (or --no-transcript)");
  if (!existsSync(model)) throw new Error(`whisper model not found at ${model}: pass --whisper-model or set SHORTSMITH_WHISPER_MODEL (or --no-transcript)`);
  return { bin, model };
}

function transcribe(video, opts, scratch, name) {
  const { bin, model } = whisperPaths(opts);
  // A plain ASCII path: whisper-cli on Windows reads its arguments in the ANSI code page.
  const wav = join(scratch, `${name}.wav`);
  runErr(FFMPEG, ["-y", "-v", "error", "-i", video, "-vn", "-ac", "1", "-ar", "16000", wav]);
  const out = join(scratch, `${name}-whisper`);
  const dtw = /medium/.test(model) ? "medium" : /base/.test(model) ? "base" : /tiny/.test(model) ? "tiny" : "small";
  const lag = { tiny: 0.22, base: 0.14, small: 0.09, medium: 0.16 }[dtw];
  execFileSync(bin, ["-m", model, "-f", wav, "-l", opts.language ?? "vi", "-np", "-ojf", "-of", out, "-dtw", dtw, "-nfa", "-t", String(opts.threads ?? 8)], { stdio: "ignore", windowsHide: true, timeout: 15 * 60_000 });
  const t = transcriptOf(JSON.parse(readFileSync(`${out}.json`, "utf8")), lag);
  return { model: basename(model), ...t };
}

const transcriptText = (tr) => tr.segments.map((s) => `[${stamp(s.from)} - ${stamp(s.to)}] ${s.text}`).join("\n") + "\n";

// Words heard around a frame: from 1.5 s before it to 0.5 s after.
export const saidAt = (words, t) => words.filter((w) => w.t >= t - 1.5 && w.t <= t + 0.5).map((w) => w.text).join(" ");

// Word diff of two transcripts (letters only, marks and case ignored): what the second lacks and adds.
export function wordDiff(a, b) {
  const x = a.map((w) => letters(w.text));
  const y = b.map((w) => letters(w.text));
  const n = x.length;
  const m = y.length;
  const T = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) T[i][j] = x[i] === y[j] ? T[i + 1][j + 1] + 1 : Math.max(T[i + 1][j], T[i][j + 1]);
  const missing = [];
  const extra = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (x[i] === y[j]) {
      i++;
      j++;
    } else if (T[i + 1][j] >= T[i][j + 1]) missing.push({ text: a[i].text, t: a[i++].t });
    else extra.push({ text: b[j].text, t: b[j++].t });
  }
  while (i < n) missing.push({ text: a[i].text, t: a[i++].t });
  while (j < m) extra.push({ text: b[j].text, t: b[j++].t });
  return { same: T[0][0], missing, extra };
}

export function loudness(video) {
  const log = ffmpegLog(["-hide_banner", "-nostats", "-i", video, "-vn", "-af", "ebur128=peak=true"]);
  const summary = log.slice(log.lastIndexOf("Summary:"));
  const num = (re) => {
    const m = re.exec(summary);
    return m ? Number(m[1]) : null;
  };
  return { integratedLufs: num(/I:\s*(-?[\d.]+) LUFS/), truePeakDbtp: num(/Peak:\s*(-?[\d.]+) dBFS/), lra: num(/LRA:\s*(-?[\d.]+) LU/) };
}

// ---------- the pack ----------

function copyInput(file, outDir, as) {
  if (!existsSync(file)) throw new Error(`not found: ${file}`);
  const name = as ?? basename(file);
  mkdirSync(dirname(join(outDir, name)), { recursive: true });
  copyFileSync(file, join(outDir, name));
  return name;
}

const DEFAULT_LEDGER = join(process.cwd(), "content-ledger.md");

export function defaultOut(stage, main) {
  const name = basename(main, extname(main));
  return join(process.cwd(), "out", "review", name, stage);
}

export async function buildPack(opts) {
  const stage = opts.stage;
  const main = stage === "idea" ? opts.idea : stage === "script" ? opts.script : opts.positional[0];
  if (!main) throw new Error(stage === "idea" ? "--idea <idea-card.md> is required" : stage === "script" ? "--script <script.md> is required" : "the video path is required");
  const outDir = resolve(opts.out ?? defaultOut(stage, main));
  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(outDir, { recursive: true });
  const scratch = mkdtempSync(join(tmpdir(), "shortsmith-review-"));
  const { markdown, items } = stageRubric(readFileSync(RUBRIC, "utf8"), stage);
  writeFileSync(join(outDir, "rubric.md"), markdown);
  const pack = { stage, created: new Date().toISOString(), rubric: "rubric.md", items, inputs: {}, notes: [] };
  try {
    if (stage === "idea") {
      pack.inputs.ideaCard = copyInput(opts.idea, outDir, "inputs/idea-card.md");
      if (opts.research) pack.inputs.research = copyInput(opts.research, outDir, "inputs/audience-research.md");
      else pack.notes.push("no audience research file was given");
      const ledger = opts.ledger ?? (existsSync(DEFAULT_LEDGER) ? DEFAULT_LEDGER : null);
      if (ledger) pack.inputs.ledger = copyInput(ledger, outDir, "inputs/content-ledger.md");
      else pack.notes.push("no content ledger was found");
      pack.inputs.other = opts.in.map((f) => copyInput(f, outDir, `inputs/${basename(f)}`));
    } else if (stage === "script") {
      pack.inputs.script = copyInput(opts.script, outDir, "inputs/script.md");
      if (opts.idea) pack.inputs.ideaCard = copyInput(opts.idea, outDir, "inputs/idea-card.md");
      pack.inputs.other = opts.in.map((f) => copyInput(f, outDir, `inputs/${basename(f)}`));
    } else {
      const video = resolve(main);
      const info = probe(video);
      Object.assign(pack, { video: basename(video), durationSec: Math.round(info.durationSec * 100) / 100, width: info.width, height: info.height, safe: SAFE });
      if (opts.voice) pack.voice = opts.voice;
      const propsPath = opts.props ?? video.replace(/\.mp4$/i, ".props.json");
      const props = existsSync(propsPath) ? JSON.parse(readFileSync(propsPath, "utf8")) : null;
      pack.frameSource = props ? "layout data (one frame per scene, late in it)" : `every ${Number(opts.every ?? 2)} s`;
      const times = frameTimes({ durationSec: info.durationSec, props, every: Number(opts.every ?? 2) });
      const shot = shootFrames(video, info, times, outDir, scratch, stage === "final" ? "final" : "f");
      pack.contactSheets = sheets(shot.thumbs, shot.frames.length, outDir, "contact");
      pack.overlaySheets = sheets(shot.othumbs, shot.frames.length, outDir, "contact-overlay");
      let transcript = null;
      if (opts.noTranscript || !info.hasAudio) pack.notes.push(info.hasAudio ? "transcript skipped (--no-transcript)" : "the video has no audio track");
      else {
        transcript = transcribe(video, opts, scratch, "main");
        writeFileSync(join(outDir, "transcript.json"), JSON.stringify(transcript, null, 2));
        writeFileSync(join(outDir, "transcript.txt"), transcriptText(transcript));
        pack.transcript = { json: "transcript.json", text: "transcript.txt", model: transcript.model, words: transcript.words.length };
      }
      pack.frames = shot.frames.map((f) => ({ ...f, said: transcript ? saidAt(transcript.words, f.t) : null }));
      if (opts.script) pack.inputs.script = copyInput(opts.script, outDir, "inputs/script.md");
      else if (stage === "draft") pack.notes.push("no script was given: content.narration_match can only be judged against the transcript");
      if (stage === "draft") {
        if (opts.reference) {
          const ref = resolve(opts.reference);
          const rinfo = probe(ref);
          const rtimes = frameTimes({ durationSec: rinfo.durationSec, props: null, every: Math.max(2, rinfo.durationSec / SHEET_MAX) });
          const rshot = shootFrames(ref, rinfo, rtimes, join(scratch, "ref-out"), scratch, "ref");
          pack.reference = { video: basename(ref), durationSec: Math.round(rinfo.durationSec * 100) / 100, sheets: sheets(rshot.thumbs, rshot.frames.length, outDir, "reference-contact") };
        } else pack.notes.push("no reference video was given: look.consistency is null");
      }
      if (stage === "final") {
        if (!opts.draft) throw new Error("--draft <approved-draft.mp4> is required for --stage final");
        const draft = resolve(opts.draft);
        const dinfo = probe(draft);
        // Same times as the final; a shorter draft shows its last frame (the length gap is itself evidence).
        const dtimes = times.map((ft) => ({ ...ft, t: Math.min(ft.t, Math.max(0, dinfo.durationSec - 0.3)) }));
        const dshot = shootFrames(draft, dinfo, dtimes,join(scratch, "draft-out"), scratch, "draft");
        mkdirSync(join(outDir, "compare"), { recursive: true });
        pack.compare = shot.frames.map((f, k) => {
          const name = `compare/${String(k + 1).padStart(3, "0")}-t${stamp(f.t)}.png`;
          const lab = label(`draft | final  ${stamp(f.t)}`, scratch, `cmp-${k}`);
          runErr(FFMPEG, ["-y", "-v", "error", "-i", join(scratch, "draft-out", dshot.frames[k].frame), "-i", join(outDir, f.frame), "-filter_complex", `[0:v]scale=540:960[a];[1:v]scale=540:960[b];[a][b]hstack${lab}`, join(outDir, name)]);
          return name;
        });
        pack.draft = { video: basename(draft), durationSec: Math.round(dinfo.durationSec * 100) / 100 };
        if (transcript && dinfo.hasAudio) {
          const dt = transcribe(draft, opts, scratch, "draft");
          writeFileSync(join(outDir, "draft-transcript.json"), JSON.stringify(dt, null, 2));
          writeFileSync(join(outDir, "draft-transcript.txt"), transcriptText(dt));
          writeFileSync(join(outDir, "transcript-diff.json"), JSON.stringify(wordDiff(dt.words, transcript.words), null, 2));
          pack.draft.transcript = "draft-transcript.txt";
          pack.transcriptDiff = "transcript-diff.json";
        }
        if (info.hasAudio) {
          pack.loudness = loudness(video);
          writeFileSync(join(outDir, "loudness.json"), JSON.stringify(pack.loudness, null, 2));
        }
        pack.inputs.captions = opts.captions.map((f) => copyInput(f, outDir, `captions/${basename(f)}`));
        if (!opts.captions.length) pack.notes.push("no caption file was given");
      }
    }
    writeFileSync(join(outDir, "pack.json"), JSON.stringify(pack, null, 2));
    return { outDir, pack };
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  let opts;
  try {
    opts = parseArgs(process.argv.slice(2));
  } catch (err) {
    console.error(err.message);
    console.error("usage: node tools/review-pack.mjs [--stage idea|script|draft|final] <video.mp4> [--script f] [--reference ref.mp4] [--draft d.mp4] [--captions f] [--idea f] [--research f] [--out dir]");
    process.exit(2);
  }
  buildPack(opts).then(
    ({ outDir, pack }) => {
      const n = pack.frames?.length;
      console.log(`review pack (${pack.stage}) → ${outDir}`);
      if (n) console.log(`frames: ${n} (${pack.frameSource}), sheets: ${pack.contactSheets.join(", ")}`);
      if (pack.transcript) console.log(`transcript: ${pack.transcript.words} words (${pack.transcript.model})`);
      for (const note of pack.notes) console.log(`note: ${note}`);
      console.log(`items: ${pack.items.join(", ")}`);
      process.exit(0);
    },
    (err) => {
      console.error("review pack could not be written:", err?.message ?? err);
      process.exit(2);
    },
  );
}
