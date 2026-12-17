// Turns a script file plus the voiced passages into what the renderer needs:
//   <work>/narration.wav   the passages joined with short gaps, loudness-normalised
//   <work>/props.json      the input of the LamVideoNganChannel composition (template/src/types.ts)
//
//   node scripts/build_props.mjs <script.json> <work-dir> [--max-spoken 45] [--theme dark]
//
// Expects <work-dir>/p1.mp3 + p1.mp3.words.json, p2..., one pair per passage (scripts/tts_edge.mjs
// or scripts/tts_elevenlabs.mjs write them). Script format: references/script-format.md.
//
// What it does:
//  * respells the spoken text with references/pronunciations.md (the on-screen words stay as written);
//  * gives every word its time on the video's clock, from the voice's word times;
//  * turns every `cue` in a scene ("the word that makes this appear") into the `at` the template
//    wants (seconds from the scene's start); `subCue` -> `subAt`, any `<x>Cue` -> `<x>At`;
//  * enforces the HARD GATE: spoken length <= 45 s (exit 3 with the numbers when it is longer).
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const FFMPEG = process.env.FFMPEG || "ffmpeg";
const FFPROBE = process.env.FFPROBE || "ffprobe";
const GAP = 0.45; // silence between passages, seconds
const LEAD = 0.12; // a scene starts this long before its first word
const TAIL = 1.5; // the video runs this long after the last word
export const MAX_SPOKEN_DEFAULT = 45;
const SAFE_916 = { top: 220, bottom: 480, left: 170, right: 170 };

const nz = (s) => s.toLowerCase().normalize("NFC").replace(/[.,!?;:"“”‘’…()\[\]]/g, "");
const dur = (f) => parseFloat(execFileSync(FFPROBE, ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]).toString());

// ---------- pronunciations ----------

// Reads every two-column pair of a markdown table row: | word | spoken | word | spoken |
export function loadPronunciations(file) {
  const map = new Map();
  if (!existsSync(file)) return map;
  for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
    if (!/^\s*\|/.test(line) || /^\s*\|[\s:|-]+\|\s*$/.test(line)) continue;
    const cells = line.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
    for (let i = 0; i + 1 < cells.length; i += 2) {
      const [w, sp] = [cells[i], cells[i + 1]];
      if (!w || !sp || /^word$/i.test(w) || /^spoken$/i.test(sp)) continue;
      map.set(nz(w), sp.split(/\s+/));
    }
  }
  return map;
}

// Splits a line into display units; a unit is one token, or a phrase the table respells as a whole.
export function unitsOf(text, table) {
  const toks = text.split(/\s+/).filter(Boolean);
  const units = [];
  for (let i = 0; i < toks.length;) {
    let hit = null;
    for (let n = Math.min(3, toks.length - i); n >= 1 && !hit; n--) {
      const display = toks.slice(i, i + n).join(" ");
      const sp = table.get(nz(display));
      if (sp) hit = { display, spoken: sp, n };
    }
    if (hit) { units.push({ display: hit.display, spoken: hit.spoken }); i += hit.n; }
    else { units.push({ display: toks[i], spoken: [toks[i]] }); i++; }
  }
  return units;
}

// ---------- times ----------

function weights(units) {
  return units.map((u) => Math.max(1, u.display.replace(/[^\p{L}\p{N}]/gu, "").length));
}

// words: the voice's boundary words of one passage ({offset, duration} in 100 ns ticks); units: the
// passage's units in order. Returns one { t, d } (seconds from the passage's start) per unit.
export function timeUnits(units, words, label) {
  const T = (x) => x / 1e7;
  const need = units.reduce((a, u) => a + u.spoken.length, 0);
  if (words.length === need) {
    let k = 0;
    return units.map((u) => {
      const a = words[k], b = words[k + u.spoken.length - 1];
      k += u.spoken.length;
      return { t: T(a.offset), d: Math.max(0.05, T(b.offset + b.duration) - T(a.offset)) };
    });
  }
  console.warn(`warning: ${label}: the voice gave ${words.length} words for ${need} spoken words; times are spread by word length`);
  const t0 = T(words[0].offset), t1 = T(words.at(-1).offset + words.at(-1).duration);
  const w = weights(units), sum = w.reduce((a, b) => a + b, 0);
  let t = t0;
  return units.map((u, i) => { const d = ((t1 - t0) * w[i]) / sum; const r = { t, d: d * 0.9 }; t += d; return r; });
}

// ---------- cues -> at ----------

const KEYS_NEEDING_AT = new Set(["nodes", "chips", "stations", "msgs", "terms", "items", "steps"]);

export function resolveCues(scene, words, label) {
  const find = (cue) => {
    const c = nz(String(cue));
    const w = words.find((x) => nz(x.text) === c) ?? words.find((x) => nz(x.text).startsWith(c)) ?? words.find((x) => nz(x.spokenFirst ?? "").startsWith(c));
    if (!w) console.warn(`warning: ${label}: cue "${cue}" is not a word of this line; it appears with the first word`);
    return w ? w.t : (words[0]?.t ?? 0);
  };
  const round = (x) => Math.round(x * 1000) / 1000;
  const walk = (o, key) => {
    if (Array.isArray(o)) { o.forEach((x, i) => { walk(x, key); if (x && typeof x === "object" && KEYS_NEEDING_AT.has(key) && x.at === undefined) x.at = round((words[0]?.t ?? 0) + i * 0.25); }); return; }
    if (!o || typeof o !== "object") return;
    for (const k of Object.keys(o)) {
      const m = /^(.*)Cue$/.exec(k);
      if (k === "cue" || m) {
        const to = k === "cue" ? "at" : `${m[1]}At`;
        o[to] = round(find(o[k]));
        delete o[k];
      }
    }
    for (const k of Object.keys(o)) walk(o[k], k);
  };
  walk(scene, "");
  return scene;
}

// ---------- main ----------

export function buildProps(script, work, opts = {}) {
  const table = script.respell === false || (script.language && script.language !== "vi" && script.respell !== true)
    ? new Map() : loadPronunciations(opts.pronunciations ?? resolve(here, "..", "references", "pronunciations.md"));
  const passageOf = (s) => s.passage ?? 1;
  const ids = [...new Set(script.scenes.map(passageOf))].sort((a, b) => a - b);
  // passage start offsets on the joined narration
  const off = {};
  let o = 0;
  for (const id of ids) { off[id] = o; o += dur(join(work, `p${id}.mp3`)) + GAP; }
  const scenes = [];
  const cursor = {};
  const wordsOf = {};
  for (const id of ids) { wordsOf[id] = JSON.parse(readFileSync(join(work, `p${id}.mp3.words.json`), "utf8")); cursor[id] = 0; }
  // per passage: all units in order, timed together so a mismatch is spread over the passage
  const timed = [];
  for (const id of ids) {
    const lines = script.scenes.map((s, k) => ({ s, k })).filter((x) => passageOf(x.s) === id);
    const units = lines.map(({ s }) => unitsOf(s.text, table));
    const all = timeUnits(units.flat(), wordsOf[id], `passage ${id}`);
    let at = 0;
    lines.forEach(({ s, k }, li) => {
      const us = units[li];
      timed[k] = us.map((u, i) => ({ text: u.display, spokenFirst: u.spoken[0], t: all[at + i].t + off[id], d: all[at + i].d }));
      at += us.length;
    });
  }
  const first = timed[0][0].t;
  const lastW = timed.at(-1).at(-1);
  const spoken = lastW.t + lastW.d - first;
  const total = lastW.t + lastW.d + TAIL;
  const from = timed.map((w, k) => (k === 0 ? 0 : Math.max(0, w[0].t - LEAD)));
  const r3 = (x) => Math.round(x * 1000) / 1000;
  script.scenes.forEach((src, k) => {
    const f = from[k];
    const to = k + 1 < script.scenes.length ? from[k + 1] : total;
    const words = timed[k].map((w) => ({ text: w.text, spokenFirst: w.spokenFirst, t: r3(w.t - f), d: r3(w.d) }));
    const { text, passage, note, ...rest } = JSON.parse(JSON.stringify(src));
    const scene = { index: k, from: r3(f), to: r3(to), scene: "slide", kind: "title", text, ...rest };
    resolveCues(scene, words, `scene ${k + 1}`);
    scene.words = words.map(({ text: t, t: tt, d }) => ({ text: t, t: tt, d }));
    scenes.push(scene);
  });
  const props = { theme: opts.theme ?? script.theme ?? "dark", width: 1080, height: 1920, fps: 30, durationSec: r3(total), audio: "narration.wav", safe: SAFE_916, scenes };
  return { props, spokenSec: spoken, totalSec: total, passages: ids, off };
}

export function joinNarration(ids, work) {
  const inputs = ids.flatMap((id) => ["-i", join(work, `p${id}.mp3`)]);
  const parts = ids.map((_, i) => `[${i}:a]aresample=24000,aformat=channel_layouts=mono[a${i}]`);
  const chain = [];
  ids.forEach((_, i) => { chain.push(`[a${i}]`); if (i + 1 < ids.length) chain.push(`[g${i}]`); });
  const gaps = ids.slice(1).map((_, i) => `anullsrc=r=24000:cl=mono,atrim=0:${GAP}[g${i}]`);
  const n = chain.length;
  const graph = [...gaps, ...parts, `${chain.join("")}concat=n=${n}:v=0:a=1[j]`, "[j]loudnorm=I=-16:TP=-1.5:LRA=11[o]"].join(";");
  execFileSync(FFMPEG, ["-y", ...inputs, "-filter_complex", graph, "-map", "[o]", "-ar", "24000", join(work, "narration.wav")], { stdio: "ignore" });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const opt = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args.splice(i, 2)[1] : d; };
  const max = Number(opt("max-spoken", MAX_SPOKEN_DEFAULT));
  const theme = opt("theme", undefined);
  const [scriptPath, work] = args;
  if (!scriptPath || !work) { console.error("usage: node scripts/build_props.mjs <script.json> <work-dir> [--max-spoken 45] [--theme dark]"); process.exit(2); }
  mkdirSync(work, { recursive: true });
  const script = JSON.parse(readFileSync(scriptPath, "utf8"));
  const { props, spokenSec, totalSec, passages } = buildProps(script, work, { theme });
  joinNarration(passages, work);
  writeFileSync(join(work, "props.json"), JSON.stringify(props, null, 2));
  console.log(`scenes ${props.scenes.length}, spoken ${spokenSec.toFixed(1)} s, video ${totalSec.toFixed(1)} s`);
  if (spokenSec > max) {
    console.error(`HARD GATE FAILED: spoken length ${spokenSec.toFixed(1)} s is over ${max} s. Cut the script; do not raise the limit.`);
    process.exit(3);
  }
}
