// Render ONE hyperframes template to an mp4 clip (no voice).
//   node scripts/hf-render.mjs <template> <out.mp4> [--dur 8] [--params params.json] [--theme dark|light|black]
// Without --params the template's own sample.json is used, so this is also the quickest "does it work" test.
import { readFileSync } from "node:fs";
import { renderClip, listTemplates } from "./hf-lib.mjs";

const a = process.argv.slice(2);
const opt = (n, d) => { const i = a.indexOf(`--${n}`); return i >= 0 ? a.splice(i, 2)[1] : d; };
const dur = opt("dur"), params = opt("params"), theme = opt("theme", "dark");
const [template, out] = a;
if (!template || !out) { console.error("usage: node scripts/hf-render.mjs <template> <out.mp4> [--dur 8] [--params file.json] [--theme dark]"); process.exit(2); }
const meta = listTemplates().find((t) => t.id === template);
if (!meta) { console.error(`unknown template "${template}". Available: ${listTemplates().map((t) => t.id).join(", ")}`); process.exit(2); }
try {
  renderClip({ template, out, dur: Number(dur ?? meta.sampleSec), params: params ? JSON.parse(readFileSync(params, "utf8")) : {}, theme });
  console.log(`OK ${out}`);
} catch (e) { console.error(e.message); process.exit(1); }
