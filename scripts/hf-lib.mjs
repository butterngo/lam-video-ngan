// Shared helpers for the hyperframes path: find Chrome, pack variables, render one template clip.
// Telemetry and update checks are always off. No network is used while rendering.
import { cpSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
export const HF = join(ROOT, "hyperframes");
const HF_ENV = { HYPERFRAMES_NO_TELEMETRY: "1", DO_NOT_TRACK: "1", HYPERFRAMES_NO_UPDATE_CHECK: "1", HYPERFRAMES_NO_AUTO_INSTALL: "1" };

// Chrome: HYPERFRAMES_BROWSER_PATH, then the Remotion one (scripts/ensure-browser.mjs), then Chrome / Edge on this machine.
export function chromePath() {
  const cands = [process.env.HYPERFRAMES_BROWSER_PATH];
  for (const where of [ROOT, join(ROOT, "template")]) {
    const base = join(where, "node_modules", ".remotion", "chrome-headless-shell");
    if (!existsSync(base)) continue;
    for (const d of readdirSync(base)) {
      const dir = join(base, d);
      if (!existsSync(dir) || !statSync(dir).isDirectory()) continue;
      for (const sub of readdirSync(dir)) {
        for (const exe of ["chrome-headless-shell.exe", "chrome-headless-shell"]) cands.push(join(dir, sub, exe), join(dir, sub, "chrome-headless-shell-win64", exe), join(dir, sub, "chrome-headless-shell-linux64", exe));
      }
    }
  }
  cands.push(
    "C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome", "/usr/bin/chromium",
  );
  return cands.find((p) => p && existsSync(p));
}

// hyperframes has no array/object variable type: lists travel as JSON strings, the templates JSON.parse them.
export const packVars = (params) => Object.fromEntries(Object.entries(params).map(([k, v]) => [k, v !== null && typeof v === "object" ? JSON.stringify(v) : v]));

export function listTemplates() {
  return readdirSync(join(HF, "templates")).filter((d) => existsSync(join(HF, "templates", d, "template.json")))
    .map((d) => ({ id: d, ...JSON.parse(readFileSync(join(HF, "templates", d, "template.json"), "utf8")) }));
}

// Light check of the params against the template's schema: unknown keys are an error (a typo would be ignored
// silently), a string longer than maxLength only warns (the template shrinks the text, but short is better).
export function checkParams(template, params) {
  const props = JSON.parse(readFileSync(join(HF, "templates", template, "template.json"), "utf8")).params?.properties ?? {};
  for (const [k, v] of Object.entries(params)) {
    if (!(k in props)) throw new Error(`template "${template}" has no param "${k}". Allowed: ${Object.keys(props).join(", ")}`);
    if (typeof v === "string" && props[k].maxLength && v.length > props[k].maxLength) console.warn(`warning: ${template}.${k} is ${v.length} characters, the template expects at most ${props[k].maxLength}`);
  }
}

// Renders one template to an mp4 clip (1080x1920, 30 fps). params = plain object; theme = light | dark | black.
export function renderClip({ template, out, dur, params = {}, theme = "dark", log = "inherit" }) {
  const tpl = join(HF, "templates", template);
  if (!existsSync(join(tpl, "index.html"))) throw new Error(`template "${template}" not found (see: npm run templates)`);
  const cli = join(ROOT, "node_modules", "hyperframes", "dist", "cli.js");
  if (!existsSync(cli)) throw new Error("hyperframes is not installed: run `npm run setup` first");
  const work = mkdtempSync(join(tmpdir(), "lvn-hf-"));
  try {
    const html = readFileSync(join(tpl, "index.html"), "utf8");
    if (!html.includes("__DUR__")) throw new Error("template has no __DUR__ placeholder");
    writeFileSync(join(work, "index.html"), html.replaceAll("__DUR__", String(dur)));
    cpSync(join(HF, "shared"), join(work, "shared"), { recursive: true });
    writeFileSync(join(work, "hyperframes.json"), JSON.stringify({ paths: { blocks: "compositions", components: "compositions/components", assets: "assets" } }));
    checkParams(template, params);
    const sample = JSON.parse(readFileSync(join(tpl, "sample.json"), "utf8"));
    const vars = packVars({ ...sample, ...params, theme });
    writeFileSync(join(work, "vars.json"), JSON.stringify(vars));
    const env = { ...process.env, ...HF_ENV };
    const chrome = chromePath();
    if (chrome) env.HYPERFRAMES_BROWSER_PATH = chrome;
    const args = [cli, "render", work, "-o", resolve(out), "--fps", "30", "--workers", "1", "--variables-file", join(work, "vars.json"), "--quiet"];
    let r = spawnSync(process.execPath, args, { env, stdio: log, encoding: "utf8" });
    if (r.status !== 0 || !existsSync(resolve(out))) r = spawnSync(process.execPath, args, { env, stdio: log, encoding: "utf8" }); // Chrome sometimes fails to start on the first try on Windows
    if (r.status !== 0 || !existsSync(resolve(out))) throw new Error(`hyperframes render failed for "${template}" (exit ${r.status}). Run \`npm run check\`.`);
  } finally { rmSync(work, { recursive: true, force: true }); }
}
