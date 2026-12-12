// Renders props.json (scripts/build_props.mjs) to an H.264 MP4 with the narration mixed in.
//   node scripts/render.mjs <work-dir> <out.mp4>
// <work-dir> holds props.json and narration.wav. The template's fonts and emoji are copied into
// <work-dir>/public so the composition finds them. Standard-range BT.709 yuv420p, which phones
// and chat apps show correctly.
import { cpSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..", "template");
const [workArg, outArg] = process.argv.slice(2);
if (!workArg || !outArg) { console.error("usage: node scripts/render.mjs <work-dir> <out.mp4>"); process.exit(2); }
const work = resolve(workArg), out = resolve(outArg);
const need = createRequire(join(root, "package.json"));
if (!existsSync(join(root, "node_modules"))) { console.error("template dependencies missing: run `npm run setup` first"); process.exit(2); }
const { bundle } = need("@remotion/bundler");
const { selectComposition, renderMedia } = need("@remotion/renderer");

const props = JSON.parse(readFileSync(join(work, "props.json"), "utf8"));
const publicDir = join(work, "public");
mkdirSync(publicDir, { recursive: true });
cpSync(join(root, "public"), publicDir, { recursive: true });
if (props.audio) cpSync(join(work, props.audio), join(publicDir, props.audio));
mkdirSync(dirname(out), { recursive: true });

let last = -1;
const serveUrl = await bundle({ entryPoint: join(root, "src", "index.ts"), rootDir: root, publicDir });
const composition = await selectComposition({ serveUrl, id: "LamVideoNganChannel", inputProps: props });
await renderMedia({
  composition, serveUrl, codec: "h264", pixelFormat: "yuv420p", colorSpace: "bt709", outputLocation: out, inputProps: props,
  onProgress: ({ progress }) => { const p = Math.floor(progress * 10); if (p !== last) { last = p; process.stdout.write(`render ${p * 10}%\n`); } },
});
console.log(`${out} (${composition.durationInFrames} frames at ${composition.fps} fps, ${composition.width}x${composition.height})`);
process.exit(0);
