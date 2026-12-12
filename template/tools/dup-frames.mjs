// Duplicated-frame count inside the clip scenes of an exported channel video: a 24 fps
// clip in a 30 fps export repeats every 4th frame (judder). Decodes the picture band (y 380..1050,
// x 60..900, no text there) as small grey frames and counts the frames whose mean absolute change
// from the frame before is under `eps` (default 0.25 of 255; encoder noise on a real repeat is
// far below it, real motion of these clips far above).
//   node tools/dup-frames.mjs <video.mp4> <video.props.json> [eps=0.25]
// Prints a JSON report; exits 1 when a clip scene has a duplicated frame.
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
const [mp4, propsPath, epsArg] = process.argv.slice(2);
const eps = Number(epsArg ?? 0.25);
const props = JSON.parse(readFileSync(propsPath, "utf8"));
const W = 210, H = 168;
const scenes = [];
for (const s of props.scenes.filter((x) => x.asset?.type === "video")) {
  const from = s.from + 0.25, to = s.to - 0.25; // fades left out
  const r = spawnSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-i", mp4, "-vf", `trim=start=${from}:end=${to},setpts=PTS-STARTPTS,crop=840:670:60:380,scale=${W}:${H},format=gray`, "-f", "rawvideo", "-"], { maxBuffer: 1 << 30 });
  const buf = r.stdout, n = Math.floor(buf.length / (W * H));
  const diffs = [];
  for (let i = 1; i < n; i++) {
    let sum = 0;
    for (let k = 0; k < W * H; k++) sum += Math.abs(buf[i * W * H + k] - buf[(i - 1) * W * H + k]);
    diffs.push(sum / (W * H));
  }
  const dups = diffs.map((d, i) => [i + 1, d]).filter(([, d]) => d < eps);
  const sorted = [...diffs].sort((a, b) => a - b);
  scenes.push({ scene: s.index + 1, sceneSec: +(s.to - s.from).toFixed(3), clipSec: s.asset.durationSec, fit: s.fit ?? "auto", frames: n, duplicated: dups.length, duplicatedAt: dups.slice(0, 20).map(([i]) => i), diffMin: +sorted[0]?.toFixed(3), diffMedian: +sorted[Math.floor(sorted.length / 2)]?.toFixed(3) });
}
const ok = scenes.every((s) => s.duplicated === 0);
console.log(JSON.stringify({ mp4, eps, scenes, duplicatedTotal: scenes.reduce((a, s) => a + s.duplicated, 0), ok }, null, 1));
process.exit(ok ? 0 : 1);
