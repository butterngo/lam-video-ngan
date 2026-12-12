// Run: npm test   (node --test). Covers the all-present and the missing-tool cases, per OS.
import { test } from "node:test";
import assert from "node:assert/strict";
import { checkEnv, format } from "./check-env.mjs";

const present = { node: "v22.1.0", npm: "10.8.0", git: "git version 2.45.0", ffmpeg: "ffmpeg version 7.0", ffprobe: "ffprobe version 7.0" };
const fakeRun = (tools) => (cmd) => tools[cmd] ?? null;
const allDeps = () => true;

test("everything present -> ok, no hints", () => {
  const r = checkEnv({ platform: "win32", run: fakeRun(present), exists: allDeps });
  assert.equal(r.ok, true);
  assert.ok(r.results.every((x) => x.ok && x.hint === null));
  assert.equal(r.restartHint, null);
});

test("ffmpeg missing on Windows -> fail with winget hint and restart reminder", () => {
  const { ffmpeg, ffprobe, ...rest } = present;
  const r = checkEnv({ platform: "win32", run: fakeRun(rest), exists: allDeps });
  assert.equal(r.ok, false);
  const f = r.results.find((x) => x.name === "ffmpeg");
  assert.equal(f.ok, false);
  assert.match(f.hint, /winget install Gyan\.FFmpeg/);
  assert.match(r.restartHint, /Claude Desktop/);
  assert.match(format(r), /FAIL {2}ffmpeg/);
});

test("node missing on macOS -> brew/pkg hint, Cmd+Q reminder", () => {
  const { node, ...rest } = present;
  const r = checkEnv({ platform: "darwin", run: fakeRun(rest), exists: allDeps });
  assert.equal(r.ok, false);
  assert.match(r.results.find((x) => x.name === "node").hint, /brew install node/);
  assert.match(r.restartHint, /Cmd\+Q/);
});

test("old node (v18) fails", () => {
  const r = checkEnv({ platform: "darwin", run: fakeRun({ ...present, node: "v18.19.0" }), exists: allDeps });
  assert.equal(r.results.find((x) => x.name === "node").ok, false);
});

test("node_modules missing -> npm run setup hint, no restart reminder", () => {
  const r = checkEnv({ platform: "win32", run: fakeRun(present), exists: () => false });
  assert.equal(r.ok, false);
  assert.match(r.results.at(-1).hint, /npm run setup/);
  assert.equal(r.restartHint, null);
});

test("FFMPEG env var is honoured", () => {
  const seen = [];
  checkEnv({ platform: "win32", env: { FFMPEG: "X:/ff/ffmpeg.exe" }, run: (c) => { seen.push(c); return "ok"; }, exists: allDeps });
  assert.ok(seen.includes("X:/ff/ffmpeg.exe"));
});
