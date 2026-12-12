// Saves the video reviewer's answer into its pack: review.json and review.md.
// The reviewer (.claude/agents/video-reviewer.md) can only read, so the caller saves its reply.
// This checks the reply against the pack (one score per rubric item, 0-10 or null) and
// recomputes overall = the minimum of the scores and pass = every score >= 8, so the verdict
// never depends on the reviewer's arithmetic.
//
//   node tools/review-save.mjs <packDir> <reply.txt>
//
// Exits 0 when saved (prints PASS or FAIL), 2 when the reply is not valid.
import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const PASS_SCORE = 8;

function block(text, name) {
  const m = new RegExp(`<${name.replace(".", "\\.")}>\\s*([\\s\\S]*?)\\s*</${name.replace(".", "\\.")}>`).exec(text);
  if (!m) throw new Error(`the reply has no <${name}> block`);
  return m[1].replace(/^```(?:json|markdown|md)?\s*/i, "").replace(/```\s*$/, "").trim();
}

export function parseReply(text, pack) {
  const review = JSON.parse(block(text, "review.json"));
  const md = block(text, "review.md");
  if (!Array.isArray(review.scores)) throw new Error("review.json has no scores array");
  const byId = new Map(review.scores.map((s) => [s.id, s]));
  const missing = pack.items.filter((id) => !byId.has(id));
  const unknown = review.scores.map((s) => s.id).filter((id) => !pack.items.includes(id));
  if (missing.length) throw new Error(`no score for ${missing.join(", ")}`);
  if (unknown.length) throw new Error(`unknown items ${unknown.join(", ")}`);
  const scores = pack.items.map((id) => {
    const s = byId.get(id);
    if (s.score !== null && !(Number.isInteger(s.score) && s.score >= 0 && s.score <= 10)) throw new Error(`${id}: score must be an integer 0-10 or null`);
    if (!s.reason) throw new Error(`${id}: no reason`);
    return { id, score: s.score, reason: s.reason, ref: s.ref ?? "" };
  });
  const scored = scores.filter((s) => s.score !== null);
  if (!scored.length) throw new Error("every score is null");
  const overall = Math.min(...scored.map((s) => s.score));
  const pass = scored.every((s) => s.score >= PASS_SCORE);
  if (!/## Summary/.test(md)) throw new Error('review.md has no "## Summary" section');
  const out = { stage: pack.stage, video: pack.video ?? null, reviewedAt: new Date().toISOString(), scores, overall, pass, topFixes: (review.topFixes ?? []).slice(0, 3) };
  if (review.overall !== undefined && review.overall !== overall) out.note = `the reviewer wrote overall ${review.overall}; recomputed as the minimum`;
  return { review: out, md };
}

export function saveReview(packDir, replyText) {
  const pack = JSON.parse(readFileSync(join(packDir, "pack.json"), "utf8"));
  const { review, md } = parseReply(replyText, pack);
  writeFileSync(join(packDir, "review.json"), JSON.stringify(review, null, 2));
  writeFileSync(join(packDir, "review.md"), md.endsWith("\n") ? md : `${md}\n`);
  return review;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [packDir, replyPath] = process.argv.slice(2);
  if (!packDir || !replyPath) {
    console.error("usage: node tools/review-save.mjs <packDir> <reply.txt>");
    process.exit(2);
  }
  try {
    const r = saveReview(resolve(packDir), readFileSync(resolve(replyPath), "utf8"));
    const low = r.scores.filter((s) => s.score !== null && s.score < PASS_SCORE).map((s) => `${s.id} ${s.score}`);
    console.log(`${r.pass ? "PASS" : "FAIL"} — ${r.stage}, overall ${r.overall}${low.length ? `; below ${PASS_SCORE}: ${low.join(", ")}` : ""}`);
    for (const f of r.topFixes) console.log(`fix: ${f.fix} (${f.ref})`);
    if (r.note) console.log(`note: ${r.note}`);
    process.exit(0);
  } catch (err) {
    console.error("review not saved:", err?.message ?? err);
    process.exit(2);
  }
}
