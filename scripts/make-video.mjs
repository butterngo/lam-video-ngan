// The build path, end to end, from an approved script file to a checked MP4:
//   voice (per passage) -> build_props (times, cues, 45 s gate) -> render -> frame-check -> video check
//
//   node scripts/make-video.mjs <script.json> <out-base> [--theme dark] [--keep-going]
//   writes <out-base>.mp4, <out-base>.work/ (props, narration, passages) and <out-base>.check/ (frame-check PNGs)
//
// Exit codes: 0 all checks pass; 1 a check failed (the frame-check report names it); 2 setup/usage;
// 3 the 45 s spoken-length gate failed.
import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadPronunciations, unitsOf } from "./build_props.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args.splice(i, 2)[1] : d; };
const theme = opt("theme", undefined);
const [scriptArg, baseArg] = args;
if (!scriptArg || !baseArg) { console.error("usage: node scripts/make-video.mjs <script.json> <out-base> [--theme dark]"); process.exit(2); }
const base = resolve(baseArg), work = `${base}.work`, check = `${base}.check`, mp4 = `${base}.mp4`;
mkdirSync(work, { recursive: true });
const script = JSON.parse(readFileSync(scriptArg, "utf8"));

const run = (label, file, a, okCodes = [0]) => {
  console.log(`\n== ${label}`);
  const r = spawnSync(process.execPath, [file, ...a], { stdio: "inherit", cwd: resolve(here, "..") });
  if (r.status === null || !okCodes.includes(r.status)) { console.error(`${label} failed (exit ${r.status})`); process.exit(r.status || 1); }
  return r.status;
};

// 1. the voice, one flowing passage at a time (the spoken text is respelled for the draft voice)
const respell = script.respell === false || (script.language && script.language !== "vi" && script.respell !== true) ? new Map() : loadPronunciations(resolve(here, "..", "references", "pronunciations.md"));
const passages = [...new Set(script.scenes.map((s) => s.passage ?? 1))].sort((a, b) => a - b);
const engine = script.voice?.engine ?? "edge";
for (const id of passages) {
  const spoken = script.scenes.filter((s) => (s.passage ?? 1) === id).map((s) => unitsOf(s.text, respell).flatMap((u) => u.spoken).join(" ")).join(" ");
  writeFileSync(join(work, `p${id}.txt`), spoken);
  const voiceArgs = engine === "elevenlabs" ? (script.voice?.name ? ["--voice", script.voice.name] : []) : ["--voice", script.voice?.name ?? "vi-VN-NamMinhNeural", "--rate", String(script.voice?.rate ?? 0)];
  run(`voice p${id} (${engine})`, join(here, engine === "elevenlabs" ? "tts_elevenlabs.mjs" : "tts_edge.mjs"), [join(work, `p${id}.txt`), join(work, `p${id}.mp3`), ...voiceArgs]);
}
// 2. times, cues, the gate (exit 3 when the spoken length is over 45 s)
run("build props", join(here, "build_props.mjs"), [resolve(scriptArg), work, ...(theme ? ["--theme", theme] : [])]);
// 3. render
run("render", join(here, "render.mjs"), [work, mp4]);
// 4. frame check: every text box inside the safe zone and on the layout grid (exit 1 when not)
run("frame-check", join(here, "..", "template", "tools", "frame-check.mjs"), [join(work, "props.json"), check, "--public", join(work, "public")]);
// 5. the file itself
run("video check", join(here, "check-video.mjs"), [mp4]);
console.log(`\nDONE ${mp4}`);
