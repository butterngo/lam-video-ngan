// Re-renders the sample videos in the README from samples/*.plan.json, plus a small GIF preview for each.
//   node scripts/render-samples.mjs [--previews-only] [name ...]      (no name = all; --previews-only keeps the mp4s)
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const FFMPEG = process.env.FFMPEG || "ffmpeg";
const previewsOnly = process.argv.includes("--previews-only");
const want = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const names = readdirSync(join(root, "samples", "videos")).filter((f) => f.endsWith(".mp4")).map((f) => f.replace(".mp4", "")).filter((n) => !want.length || want.includes(n));
mkdirSync(join(root, "samples", "videos"), { recursive: true });
mkdirSync(join(root, "docs", "preview"), { recursive: true });
for (const n of names) {
  const mp4 = join(root, "samples", "videos", `${n}.mp4`);
  if (!previewsOnly && existsSync(join(root, "samples", `${n}.plan.json`))) {
    const r = spawnSync(process.execPath, [join(root, "scripts", "hf-make.mjs"), join(root, "samples", `${n}.plan.json`), mp4], { stdio: "inherit" });
    if (r.status !== 0) process.exit(r.status ?? 1);
  }
  // GitHub cannot autoplay an mp4 from the repo: a short GIF (first 6 s, 270 px wide) links to it
  execFileSync(FFMPEG, ["-y", "-v", "error", "-t", "6", "-i", mp4, "-vf", "fps=10,scale=270:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=96[p];[b][p]paletteuse=dither=bayer:bayer_scale=4", join(root, "docs", "preview", `${n}.gif`)]);
}
