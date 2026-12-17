// Environment check: prints pass/fail for node, npm, git, ffmpeg, ffprobe and the installed
// node_modules, with a fix hint for the user's OS. Dependency-free. Read-only: installs nothing.
//   node scripts/check-env.mjs [--json]      exit 0 all pass, 1 something missing
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

export const HINTS = {
  win32: {
    node: "Install Node.js LTS from https://nodejs.org/en/download (Windows Installer .msi), or run: winget install OpenJS.NodeJS.LTS",
    npm: "npm comes with Node.js. Install Node.js LTS from https://nodejs.org/en/download",
    git: "Install Git for Windows from https://git-scm.com/downloads/win, or run: winget install Git.Git",
    ffmpeg: "Run: winget install Gyan.FFmpeg (ffprobe is included). Or download a build from https://ffmpeg.org/download.html and add its bin folder to PATH",
    ffprobe: "ffprobe comes with ffmpeg. Run: winget install Gyan.FFmpeg",
    restart: "After installing: quit Claude Desktop completely (tray icon at the bottom right, right-click, Quit) and reopen it so it sees the new PATH.",
  },
  darwin: {
    node: "Install Node.js LTS from https://nodejs.org/en/download (.pkg), or run: brew install node",
    npm: "npm comes with Node.js. Install Node.js LTS from https://nodejs.org/en/download",
    git: "Run: xcode-select --install (or brew install git)",
    ffmpeg: "Install Homebrew from https://brew.sh, then run: brew install ffmpeg",
    ffprobe: "ffprobe comes with ffmpeg: brew install ffmpeg",
    restart: "After installing: quit Claude Desktop completely (Cmd+Q) and reopen it so it sees the new PATH.",
  },
  other: {
    node: "Install Node.js 20+ with your package manager or from https://nodejs.org/en/download",
    npm: "npm comes with Node.js",
    git: "Install git with your package manager (for example: sudo apt install git)",
    ffmpeg: "Install ffmpeg with your package manager (for example: sudo apt install ffmpeg)",
    ffprobe: "ffprobe comes with ffmpeg",
    restart: "After installing: open a new terminal or restart the app.",
  },
};

function defaultRun(cmd, args) {
  const r = spawnSync(cmd, args, { encoding: "utf8", shell: process.platform === "win32" && cmd === "npm", timeout: 20000 });
  if (r.error || r.status !== 0) return null;
  return ((r.stdout || "") + (r.stderr || "")).split(/\r?\n/)[0].trim() || "ok";
}

// deps: { platform, run(cmd,args) -> first output line or null, exists(path) -> bool, env, root }
export function checkEnv(deps = {}) {
  const platform = deps.platform ?? process.platform;
  const run = deps.run ?? defaultRun;
  const exists = deps.exists ?? existsSync;
  const env = deps.env ?? process.env;
  const root = deps.root ?? ROOT;
  const hints = HINTS[platform] ?? HINTS.other;
  const results = [];
  const add = (name, ok, detail, hint) => results.push({ name, ok, detail, hint: ok ? null : hint });

  const nodeOut = run("node", ["--version"]);
  const major = nodeOut ? parseInt(nodeOut.replace(/^v/, ""), 10) : NaN;
  if (!nodeOut) add("node", false, "not found", hints.node);
  else if (!(major >= 20)) add("node", false, `${nodeOut} (need v20 or newer)`, hints.node);
  else add("node", true, nodeOut);

  const npmOut = run("npm", ["--version"]);
  add("npm", !!npmOut, npmOut ?? "not found", hints.npm);

  const gitOut = run("git", ["--version"]);
  add("git", !!gitOut, gitOut ?? "not found", hints.git);

  const ffmpegOut = run(env.FFMPEG || "ffmpeg", ["-version"]);
  add("ffmpeg", !!ffmpegOut, ffmpegOut ?? "not found", hints.ffmpeg);
  const ffprobeOut = run(env.FFPROBE || "ffprobe", ["-version"]);
  add("ffprobe", !!ffprobeOut, ffprobeOut ?? "not found", hints.ffprobe);

  // a browser for hyperframes: Chrome / Edge, or the headless Chrome that `npm run setup` downloads for Remotion
  const chromes = [env.HYPERFRAMES_BROWSER_PATH, "C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome", "/usr/bin/chromium",
    join(root, "node_modules", ".remotion", "chrome-headless-shell")];
  const chrome = chromes.find((p) => p && exists(p));
  add("Chrome (for hyperframes)", !!chrome, chrome ?? "not found", "Install Google Chrome from https://www.google.com/chrome/ , or run: npm run setup (downloads a headless Chrome)");

  const rootDeps = exists(join(root, "node_modules", "msedge-tts"));
  const tplDeps = exists(join(root, "template", "node_modules", "remotion"));
  add("node_modules (voice library)", rootDeps, rootDeps ? "present" : "missing", "Run: npm run setup (in the skill folder)");
  add("template/node_modules (Remotion)", tplDeps, tplDeps ? "present" : "missing", "Run: npm run setup (in the skill folder)");
  const hfDeps = exists(join(root, "node_modules", "hyperframes"));
  add("node_modules (hyperframes)", hfDeps, hfDeps ? "present" : "missing", "Run: npm run setup (in the skill folder)");

  const failed = results.filter((r) => !r.ok);
  const needsPathRestart = failed.some((r) => !/node_modules|Chrome/.test(r.name));
  return { platform, ok: failed.length === 0, results, restartHint: needsPathRestart ? hints.restart : null };
}

export function format(report) {
  const lines = [`Environment check (${report.platform})`];
  for (const r of report.results) {
    lines.push(`${r.ok ? "PASS" : "FAIL"}  ${r.name}: ${r.detail}`);
    if (r.hint) lines.push(`      -> ${r.hint}`);
  }
  if (report.restartHint) lines.push("", report.restartHint);
  lines.push("", report.ok ? "All ready." : "Missing: " + report.results.filter((r) => !r.ok).map((r) => r.name).join(", "));
  return lines.join("\n");
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const report = checkEnv();
  console.log(process.argv.includes("--json") ? JSON.stringify(report, null, 2) : format(report));
  process.exit(report.ok ? 0 : 1);
}
