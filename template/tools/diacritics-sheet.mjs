// Renders the template's diacritics contact sheet (20 Vietnamese strings with stacked marks, in the
// headline, serif and small text styles) to one PNG, for a person to check.
//
//   node tools/diacritics-sheet.mjs <out.png>
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const out = process.argv[2];
if (!out) {
  console.error("usage: node tools/diacritics-sheet.mjs <out.png>");
  process.exit(2);
}
const serveUrl = await bundle({ entryPoint: join(root, "src", "index.ts"), rootDir: root });
const composition = await selectComposition({ serveUrl, id: "DiacriticsSheet", inputProps: {} });
await renderStill({ composition, serveUrl, frame: 0, output: resolve(out), imageFormat: "png" });
console.log(resolve(out));
