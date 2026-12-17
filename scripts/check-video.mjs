// Checks the rendered file: 1080x1920, H.264 video plus an audio track, length at most 45 s of
// speech plus the 1.5 s tail (the spoken gate itself is in build_props.mjs).
//   node scripts/check-video.mjs <video.mp4> [--silent]     exit 0 pass, 1 fail
import { execFileSync } from "node:child_process";
const silentOk = process.argv.includes("--silent"); // silent clips (hyperframes path without a voice) are fine
const [file] = process.argv.slice(2).filter((x) => !x.startsWith("--"));
if (!file) { console.error("usage: node scripts/check-video.mjs <video.mp4>"); process.exit(2); }
const probe = JSON.parse(execFileSync(process.env.FFPROBE || "ffprobe", ["-v", "error", "-print_format", "json", "-show_streams", "-show_format", file]).toString());
const v = probe.streams.find((s) => s.codec_type === "video");
const a = probe.streams.find((s) => s.codec_type === "audio");
const dur = parseFloat(probe.format.duration);
const fails = [];
if (!v || v.width !== 1080 || v.height !== 1920) fails.push(`size ${v?.width}x${v?.height}, want 1080x1920`);
if (v && v.codec_name !== "h264") fails.push(`codec ${v.codec_name}, want h264`);
if (!a && !silentOk) fails.push("no audio track");
if (dur > 47.5) fails.push(`duration ${dur.toFixed(1)} s is over 45 s of speech + tail`);
console.log(JSON.stringify({ file, width: v?.width, height: v?.height, codec: v?.codec_name, audio: a?.codec_name ?? null, durationSec: Math.round(dur * 10) / 10 }));
if (fails.length) { console.error("FAIL: " + fails.join("; ")); process.exit(1); }
console.log("video check: pass");
