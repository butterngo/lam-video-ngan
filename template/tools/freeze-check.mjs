// Frozen-frame check of every clip scene of an exported channel video:
// ffmpeg freezedetect over the picture band between the header slot and the chips (y 380..1050,
// x 60..900: no badge, chip or subtitle there), so a still video shows even when text moves.
//   node tools/freeze-check.mjs <video.mp4> <video.props.json> [minFreezeSec=0.3]
// Prints a JSON report; exits 1 when a clip scene holds a frame for minFreezeSec or longer.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
const [mp4, propsPath, minArg] = process.argv.slice(2);
const min = Number(minArg ?? 0.3);
const props = JSON.parse(readFileSync(propsPath, "utf8"));
const out = [];
for (const s of props.scenes.filter((x) => x.asset?.type === "video")) {
  const from = s.from + 0.25, to = s.to - 0.25; // the fades in and out are left out
  const err = execFileSync("ffmpeg", ["-hide_banner", "-i", mp4, "-vf", `trim=start=${from}:end=${to},setpts=PTS-STARTPTS,crop=840:670:60:380,freezedetect=n=-50dB:d=${min},metadata=mode=print:file=-`, "-an", "-f", "null", "-"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  const durations = [...err.matchAll(/lavfi\.freezedetect\.freeze_duration=([\d.]+)/g)].map((m) => Number(m[1]));
  const starts = [...err.matchAll(/lavfi\.freezedetect\.freeze_start=([\d.]+)/g)].map((m) => Number(m[1]));
  const open = starts.length > durations.length; // a freeze still running at the scene's end
  out.push({ scene: s.index + 1, from: s.from, to: s.to, sceneSec: +(s.to - s.from).toFixed(3), clipSec: s.asset.durationSec, fit: s.fit ?? "auto", checkedSec: +(to - from).toFixed(3), freezes: durations, openFreezeAtEnd: open ? +(to - from - starts[starts.length - 1]).toFixed(3) : 0 });
}
const worst = Math.max(0, ...out.flatMap((o) => [...o.freezes, o.openFreezeAtEnd]));
console.log(JSON.stringify({ mp4, minFreezeSec: min, scenes: out, longestFreezeSec: worst, ok: out.every((o) => !o.freezes.length && !o.openFreezeAtEnd) }, null, 1));
process.exit(out.every((o) => !o.freezes.length && !o.openFreezeAtEnd) ? 0 : 1);
