// Frame check of a channel video: one PNG per scene with the TikTok / Reels UI mock over
// it, the safe box (green, dashed) and every text box outlined (cyan inside, red when it crosses).
// Exits 1 when any text box crosses the safe box or the layout breaks an alignment rule
//, 0 when none does, 2 when it could not run.
//
//   node tools/frame-check.mjs <props.json> <outDir> [--public <dir>]
//   node tools/frame-check.mjs --layout <report.json>    (the rules on a saved layout report)
//
// props.json is the ShortsmithChannel input (scripts/build_props.mjs writes it as
// <video>.props.json, with its public folder in <video>.public/). Without --public the folder
// "<props minus .props.json>.public" is used when it exists, else the template's own public/.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "..");

export function crossings(report) {
  const { safe, width, height, boxes } = report;
  return boxes.filter((b) => b.x < safe.left || b.y < safe.top || b.x + b.w > width - safe.right || b.y + b.h > height - safe.bottom);
}

// The alignment rules on the layout the page logs (Channel.tsx layoutData). Each
// failure is one line naming the rule. Tolerances: 2 px for centres, widths and tops; 5 % of the
// free height for the body block's vertical centre; 1 px for text boxes touching.
export const TOL = 2;
export function alignment(report) {
  const out = [];
  const L = report.layout;
  if (!L) return ["layout: the page logged no layout data"];
  const cx = (r) => r.x + r.w / 2;
  const cy = (r) => r.y + r.h / 2;
  const f1 = (v) => Math.round(v * 10) / 10;
  // The column and the subtitle card are centred on the axis, the card as wide as the column.
  if (Math.abs(L.column.x + L.column.w / 2 - L.axis) > TOL) out.push(`axis: column centre ${f1(L.column.x + L.column.w / 2)} ≠ axis ${L.axis}`);
  if (L.subcard && (Math.abs(L.subcard.x - L.column.x) > TOL || Math.abs(L.subcard.w - L.column.w) > TOL)) out.push(`subtitle card: x ${L.subcard.x} w ${L.subcard.w} ≠ column x ${L.column.x} w ${L.column.w}`);
  for (const { block, free } of L.blocks ?? []) {
    if (block.h < 1) continue;
    if (Math.abs(cx(block) - L.axis) > TOL) out.push(`block: centre x ${f1(cx(block))} off the axis ${L.axis}`);
    const off = Math.abs(cy(block) - cy(free));
    if (off > 0.05 * free.h) out.push(`block: centre y ${f1(cy(block))} is ${f1(off)} px from the free area's centre ${f1(cy(free))} (> 5 % of ${f1(free.h)})`);
  }
  for (const g of L.groups ?? []) {
    const items = g.items ?? [];
    if (!items.length) continue;
    if (g.type === "stack") {
      for (const [i, it] of items.entries()) if (Math.abs(cx(it) - cx(g.rect)) > TOL) out.push(`stack: item ${i} centre x ${f1(cx(it))} ≠ stack centre ${f1(cx(g.rect))}`);
      if (g.uniform) {
        const ws = items.map((it) => it.w);
        if (Math.max(...ws) - Math.min(...ws) > TOL) out.push(`stack: uniform items have widths ${ws.join(", ")}`);
      }
    } else if (g.type === "row") {
      const ws = items.map((it) => it.w);
      const ts = items.map((it) => it.y);
      if (Math.max(...ws) - Math.min(...ws) > TOL) out.push(`row: sibling widths ${ws.join(", ")}`);
      if (Math.max(...ts) - Math.min(...ts) > TOL) out.push(`row: sibling tops ${ts.join(", ")}`);
      const left = Math.min(...items.map((it) => it.x));
      const right = Math.max(...items.map((it) => it.x + it.w));
      if (Math.abs((left + right) / 2 - cx(g.rect)) > TOL) out.push(`row: cells centred at ${f1((left + right) / 2)}, row at ${f1(cx(g.rect))}`);
    } else if (g.type === "orbit") {
      for (const [i, it] of items.entries()) {
        const d = Math.hypot(cx(it) - cx(g.rect), cy(it) - cy(g.rect));
        if (g.r !== undefined && Math.abs(d - g.r) > TOL) out.push(`orbit: item ${i} at radius ${f1(d)} ≠ ${g.r}`);
      }
    }
  }
  // Text boxes never overlap one another (a box inside another, the same text measured twice, is
  // not an overlap).
  const bx = report.boxes ?? [];
  for (let i = 0; i < bx.length; i++)
    for (let j = i + 1; j < bx.length; j++) {
      const a = bx[i];
      const b = bx[j];
      const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
      const h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
      const inside = (p, q) => p.x >= q.x && p.y >= q.y && p.x + p.w <= q.x + q.w && p.y + p.h <= q.y + q.h;
      if (w > 1 && h > 1 && !inside(a, b) && !inside(b, a)) out.push(`overlap: ${a.box} [${a.x},${a.y} ${a.w}x${a.h}] and ${b.box} [${b.x},${b.y} ${b.w}x${b.h}]`);
    }
  for (const b of bx) if (b.layout === false) out.push(`layout: text box ${b.box} is not inside a layout primitive`);
  return out;
}

// The frame a scene is checked at: late in it, when every item and the count-up are in.
export const checkFrame = (s, fps) => Math.max(Math.round(s.from * fps), Math.round((s.to - 0.3) * fps));

export async function frameCheck(propsPath, outDir, opts = {}) {
  const props = JSON.parse(readFileSync(propsPath, "utf8"));
  const guess = propsPath.replace(/\.props\.json$/i, ".public");
  const publicDir = opts.publicDir ?? (guess !== propsPath && existsSync(guess) ? guess : join(root, "public"));
  mkdirSync(outDir, { recursive: true });
  const serveUrl = await bundle({ entryPoint: join(root, "src", "index.ts"), rootDir: root, publicDir });
  const inputProps = { ...props, check: true };
  const composition = await selectComposition({ serveUrl, id: "ShortsmithChannel", inputProps });
  const scenes = [];
  for (const s of props.scenes) {
    const frame = Math.min(composition.durationInFrames - 1, checkFrame(s, props.fps));
    const output = join(outDir, `scene-${String(s.index + 1).padStart(2, "0")}.png`);
    let report = null;
    await renderStill({
      composition,
      serveUrl,
      frame,
      output,
      inputProps,
      imageFormat: "png",
      onBrowserLog: (log) => {
        const m = /SHORTSMITH_BOXES (.*)$/.exec(log.text);
        if (m) report = JSON.parse(m[1]);
      },
    });
    if (!report) throw new Error(`scene ${s.index + 1}: the page logged no text boxes`);
    const bad = crossings(report);
    scenes.push({ scene: s.index + 1, kind: s.kind, frame, png: output, boxes: report.boxes.length, names: report.boxes.map((b) => b.box), crossing: bad, alignment: alignment(report), report });
  }
  const result = { ok: scenes.every((s) => s.crossing.length === 0 && s.alignment.length === 0), safe: props.safe, scenes };
  writeFileSync(join(outDir, "frame-check.json"), JSON.stringify(result, null, 2));
  return result;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  if (args[0] === "--layout") {
    if (!args[1]) {
      console.error("usage: node tools/frame-check.mjs --layout <report.json>");
      process.exit(2);
    }
    let report;
    try {
      report = JSON.parse(readFileSync(resolve(args[1]), "utf8"));
    } catch (err) {
      console.error("layout check could not read the report:", err?.message ?? err);
      process.exit(2);
    }
    const fails = [...crossings(report).map((b) => `safe box: ${b.box} crosses it`), ...alignment(report)];
    for (const f of fails) console.log(f);
    console.log(fails.length ? `layout check: FAILED, ${fails.length} rule(s) broken` : "layout check: aligned");
    process.exit(fails.length ? 1 : 0);
  }
  const at = args.indexOf("--public");
  const publicDir = at >= 0 ? args.splice(at, 2)[1] : undefined;
  const [propsPath, outDir] = args;
  if (!propsPath || !outDir) {
    console.error("usage: node tools/frame-check.mjs <props.json> <outDir> [--public <dir>]");
    process.exit(2);
  }
  frameCheck(resolve(propsPath), resolve(outDir), { publicDir }).then(
    (r) => {
      for (const s of r.scenes) {
        console.log(`scene ${s.scene} (${s.kind}): ${s.crossing.length ? `CROSSES ${s.crossing.map((b) => `${b.box} [${b.x},${b.y} ${b.w}x${b.h}]`).join(", ")}` : "ok"}; alignment ${s.alignment.length ? `FAILS ${s.alignment.join(" | ")}` : "ok"} → ${s.png}`);
      }
      console.log(r.ok ? "frame check: every text box is inside the safe box and the layout is aligned" : "frame check: FAILED, a text box crosses the safe box or the layout is not aligned");
      process.exit(r.ok ? 0 : 1);
    },
    (err) => {
      console.error("frame check could not run:", err?.message ?? err);
      process.exit(2);
    },
  );
}
