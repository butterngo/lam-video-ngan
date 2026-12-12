// Free voice: Microsoft Edge neural voices through msedge-tts (MIT), no key, no Python.
//   node scripts/tts_edge.mjs <text.txt> <out.mp3> [--voice vi-VN-NamMinhNeural] [--rate 0]
//   node scripts/tts_edge.mjs --voices vi          (list voices whose locale starts with "vi")
// Writes <out.mp3> and <out.mp3>.words.json = [{ text, offset, duration }], offset and duration
// in 100 ns ticks (the format scripts/build_props.mjs reads). --rate: speed change in percent
// (-10 reads 10 % slower).
//
// Word times: the service sends them for most voices (exact). Some voices, the Vietnamese ones
// at the time of writing, close the connection when boundaries are requested; then the audio is
// fetched without them and the words are timed by an estimate: the speech span found with
// ffmpeg silencedetect, shared out by letters per word plus a pause after punctuation. That is
// good to about 150 ms; stdout then says "timing":"estimated". Force it with --estimate.
import { readFileSync, writeFileSync, createWriteStream } from "node:fs";
import { execFileSync } from "node:child_process";
import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";

const args = process.argv.slice(2);
const opt = (name, dflt) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args.splice(i, 2)[1] : dflt; };
const FFMPEG = process.env.FFMPEG || "ffmpeg";
const FFPROBE = process.env.FFPROBE || "ffprobe";

if (args[0] === "--voices") {
  const all = await new MsEdgeTTS().getVoices();
  for (const v of all.filter((x) => x.Locale.toLowerCase().startsWith((args[1] ?? "").toLowerCase()))) console.log(v.ShortName, v.Gender);
  process.exit(0);
}

const voice = opt("voice", process.env.SHORTSMITH_EDGE_VOICE || "vi-VN-NamMinhNeural");
const rate = Number(opt("rate", "0"));
const forceEstimate = args.includes("--estimate") && args.splice(args.indexOf("--estimate"), 1).length > 0;
const [textFile, out] = args;
if (!textFile || !out) {
  console.error("usage: node scripts/tts_edge.mjs <text.txt> <out.mp3> [--voice <name>] [--rate <percent>]");
  process.exit(2);
}
const text = readFileSync(textFile, "utf8").trim();
const prosody = { rate: `${rate >= 0 ? "+" : ""}${rate}%`, volume: "+0%", pitch: "+0Hz" };

async function synth(withBoundaries, tries = 3) {
  for (let k = 1; ; k++) {
    try { return await synthOnce(withBoundaries); } catch (e) { if (k >= tries) throw e; await new Promise((r) => setTimeout(r, 800 * k)); }
  }
}

async function synthOnce(withBoundaries) {
  const tts = new MsEdgeTTS();
  await tts.setMetadata(voice, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3, withBoundaries ? { wordBoundaryEnabled: true } : {});
  const { audioStream, metadataStream } = tts.toStream(text, prosody);
  const words = [];
  metadataStream?.on("error", () => {});
  metadataStream?.on("data", (d) => {
    try { for (const m of JSON.parse(d.toString()).Metadata ?? []) if (m.Type === "WordBoundary") words.push({ text: m.Data.text.Text, offset: m.Data.Offset, duration: m.Data.Duration }); } catch { /* ignore */ }
  });
  await new Promise((res, rej) => {
    const f = createWriteStream(out);
    audioStream.on("error", rej);
    audioStream.pipe(f);
    f.on("finish", res);
  });
  return words;
}


function estimate(file) {
  const total = parseFloat(execFileSync(FFPROBE, ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file]).toString());
  let log = "";
  try {
    execFileSync(FFMPEG, ["-hide_banner", "-i", file, "-af", "silencedetect=n=-38dB:d=0.15", "-f", "null", "-"], { stdio: ["ignore", "pipe", "pipe"], encoding: "utf8" });
  } catch (e) { log = String(e.stderr ?? ""); }
  if (!log) {
    const r = execFileSync(FFMPEG, ["-hide_banner", "-i", file, "-af", "silencedetect=n=-38dB:d=0.15", "-f", "null", "-"], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
    log = String(r);
  }
  let start = 0, end = total;
  const starts = [...log.matchAll(/silence_start: ([\d.]+)/g)].map((m) => +m[1]);
  const ends = [...log.matchAll(/silence_end: ([\d.]+)/g)].map((m) => +m[1]);
  if (starts.length && starts[0] < 0.05 && ends.length) start = ends[0];
  const lastStart = starts.at(-1);
  if (lastStart !== undefined && lastStart > start && (ends.length < starts.length || ends.at(-1) < lastStart)) end = lastStart;
  const toks = text.split(/\s+/).filter(Boolean);
  const wt = toks.map((t) => t.replace(/[^\p{L}\p{N}]/gu, "").length + 1 + (/[.!?…]$/.test(t) ? 5 : /[,;:]$/.test(t) ? 2.5 : 0));
  const sum = wt.reduce((a, b) => a + b, 0);
  let t = start;
  return toks.map((tok, i) => {
    const span = ((end - start) * wt[i]) / sum;
    const voiced = span * (wt[i] - (/[.!?…]$/.test(tok) ? 5 : /[,;:]$/.test(tok) ? 2.5 : 0)) / wt[i];
    const w = { text: tok, offset: Math.round(t * 1e7), duration: Math.round(voiced * 1e7) };
    t += span;
    return w;
  });
}

process.on("uncaughtException", (e) => { console.error("tts failed:", e.message); process.exit(1); });
let words = [];
let timing = "exact";
try {
  words = forceEstimate ? [] : await synth(true);
} catch { words = []; }
if (!words.length) {
  await synth(false);
  words = estimate(out);
  timing = "estimated";
}
writeFileSync(`${out}.words.json`, JSON.stringify(words));
console.log(JSON.stringify({ words: words.length, timing, voice }));
process.exit(0);
