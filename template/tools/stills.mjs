// Render chosen moments of a channel video as clean PNG stills (no frame-check overlay): for
// samples of a scene kind (a waterfall at its start, middle and end) and visual review.
//
//   node tools/stills.mjs <props.json> <outDir> <sec>[=name] [<sec>[=name] ...] [--public <dir>]
//
// Each <sec> is seconds on the video's clock; the PNG is <name>.png (default frame-<n>.png).
// Exits 0 when every still is written, 2 when it could not run.
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

export async function stills(propsPath, outDir, moments, opts = {}) {
  const props = JSON.parse(readFileSync(propsPath, "utf8"));
  const guess = propsPath.replace(/\.props\.json$/i, ".public");
  const publicDir = opts.publicDir ?? (guess !== propsPath && existsSync(guess) ? guess : join(root, "public"));
  mkdirSync(outDir, { recursive: true });
  const serveUrl = await bundle({ entryPoint: join(root, "src", "index.ts"), rootDir: root, publicDir });
  const inputProps = { ...props, check: false };
  const composition = await selectComposition({ serveUrl, id: "LamVideoNganChannel", inputProps });
  const out = [];
  for (const m of moments) {
    const frame = Math.min(composition.durationInFrames - 1, Math.max(0, Math.round(m.sec * props.fps)));
    const output = join(outDir, `${m.name ?? `frame-${frame}`}.png`);
    await renderStill({ composition, serveUrl, frame, inputProps, output, imageFormat: "png" });
    out.push({ sec: m.sec, frame, png: output });
  }
  return out;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const at = args.indexOf("--public");
  const publicDir = at >= 0 ? args.splice(at, 2)[1] : undefined;
  const [propsPath, outDir, ...rest] = args;
  const moments = rest.map((a) => {
    const [sec, name] = a.split("=");
    return { sec: Number(sec), name };
  });
  if (!propsPath || !outDir || !moments.length || moments.some((m) => !Number.isFinite(m.sec))) {
    console.error("usage: node tools/stills.mjs <props.json> <outDir> <sec>[=name] ... [--public <dir>]");
    process.exit(2);
  }
  stills(resolve(propsPath), resolve(outDir), moments, { publicDir })
    .then((r) => {
      for (const s of r) console.log(`${s.sec}s (frame ${s.frame}) → ${s.png}`);
    })
    .catch((err) => {
      console.error("stills could not run:", err?.message ?? err);
      process.exit(2);
    });
}
