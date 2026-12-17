// A whole video from a plan file: every scene is one hyperframes template clip, glued with ffmpeg.
//   node scripts/hf-make.mjs <plan.json> <out.mp4>
// plan.json: { "title", "theme": "dark|light|black", "voice": false | { "name": "vi-VN-NamMinhNeural" },
//              "scenes": [ { "template": "bar-ranking", "dur": 6, "say": "optional spoken line", "params": { ... } } ] }
// The voice is optional. Without it the video is silent (add music on TikTok itself). With it, each scene lasts
// at least as long as its spoken line. The voice needs internet (Edge TTS); everything else works offline.
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { listTemplates, renderClip } from "./hf-lib.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const [planArg, outArg] = process.argv.slice(2);
if (!planArg || !outArg) { console.error("usage: node scripts/hf-make.mjs <plan.json> <out.mp4>"); process.exit(2); }
const FFMPEG = process.env.FFMPEG || "ffmpeg", FFPROBE = process.env.FFPROBE || "ffprobe";
const plan = JSON.parse(readFileSync(planArg, "utf8"));
const metas = new Map(listTemplates().map((t) => [t.id, t]));
const out = resolve(outArg);
mkdirSync(dirname(out), { recursive: true });
const work = mkdtempSync(join(tmpdir(), "lvn-make-"));
const withVoice = !!plan.voice && plan.scenes.some((s) => s.say);
const probeDur = (f) => parseFloat(execFileSync(FFPROBE, ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]).toString());

try {
  const segs = [];
  for (const [i, s] of plan.scenes.entries()) {
    const m = metas.get(s.template);
    if (!m) throw new Error(`scene ${i + 1}: unknown template "${s.template}". Run: npm run templates`);
    let dur = Number(s.dur ?? m.sampleSec), mp3 = null;
    if (withVoice && s.say) {
      mp3 = join(work, `s${i}.mp3`);
      writeFileSync(join(work, `s${i}.txt`), s.say);
      const r = spawnSync(process.execPath, [join(here, "tts_edge.mjs"), join(work, `s${i}.txt`), mp3, "--voice", plan.voice.name ?? "vi-VN-NamMinhNeural", "--rate", String(plan.voice.rate ?? 0)], { stdio: "inherit" });
      if (r.status !== 0) throw new Error(`voice failed for scene ${i + 1} (needs internet). Set "voice": false to make a silent video.`);
      dur = Math.max(dur, Math.round((probeDur(mp3) + 0.5) * 10) / 10);
    }
    dur = Math.min(Math.max(dur, m.minSec), m.maxSec);
    console.log(`\n== scene ${i + 1}/${plan.scenes.length}: ${s.template} (${dur} s)`);
    const clip = join(work, `c${i}.mp4`), seg = join(work, `g${i}.mp4`);
    renderClip({ template: s.template, out: clip, dur, params: s.params ?? {}, theme: s.theme ?? plan.theme ?? "dark" });
    const a = ["-y", "-v", "error", "-i", clip];
    if (withVoice) a.push(...(mp3 ? ["-i", mp3, "-af", "apad"] : ["-f", "lavfi", "-i", "anullsrc=r=44100:cl=stereo"]), "-t", String(dur), "-c:a", "aac", "-ar", "44100", "-ac", "2");
    else a.push("-an");
    a.push("-t", String(dur), "-c:v", "libx264", "-pix_fmt", "yuv420p", "-r", "30", "-crf", String(plan.crf ?? 20), "-preset", "medium", "-movflags", "+faststart", seg);
    execFileSync(FFMPEG, a);
    segs.push(seg);
  }
  writeFileSync(join(work, "list.txt"), segs.map((f) => `file '${f.replace(/\\/g, "/")}'`).join("\n"));
  execFileSync(FFMPEG, ["-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", join(work, "list.txt"), "-c", "copy", "-movflags", "+faststart", out]);
  console.log(`\nDONE ${out} (${probeDur(out).toFixed(1)} s)`);
  const c = spawnSync(process.execPath, [join(here, "check-video.mjs"), out, ...(withVoice ? [] : ["--silent"])], { stdio: "inherit" });
  process.exit(c.status ?? 1);
} catch (e) { console.error(e.message); process.exit(1); } finally { rmSync(work, { recursive: true, force: true }); }
