// Downloads the headless Chrome that Remotion uses (once, about 130 MB download) into node_modules/.remotion.
// hyperframes reuses it when no Chrome or Edge is installed.
//   node scripts/ensure-browser.mjs
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "template");
const { ensureBrowser } = createRequire(join(root, "package.json"))("@remotion/renderer");
await ensureBrowser();
console.log("Chrome headless shell ready.");
