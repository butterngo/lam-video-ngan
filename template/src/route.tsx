import React from "react";
import { bodyH, Canvas, Page, Row, Stack, type Box } from "./layout";
import { ease, FitText, MIN_TEXT, useSec } from "./theme";
import { Emo, ghost, headerOf, P, SourcePill, toneOf, useSpring } from "./visual";
import type { RouteChip, RouteStation, RouteTone, Scene } from "./types";

// The route kind (harness deep dive): a vertical stack of station boxes in the layout column, built
// from data only (the slide's `route` object, template.ts RouteIn). One composite reused over many
// scenes: the harness drawn top to bottom (stations not said yet are ghosts, the one being said is
// cobalt and may open into chips), a timeline of phases, a "have / add" list. Optional: an audit
// rail on the left, a stop rail on the right, a token travelling down the stack, chips under it and
// a dim (kill switch). Heights are fixed from the start (the layout never moves when a part pops
// in), text is never below 28 px, every text box is named for the frame check.

const CW = 720;
const RAIL = 24;
const STX = 48;
const SW = CW - 2 * STX;
const PADX = 18;
const INNER = SW - 2 * PADX - 8;

interface Tier {
  sh: number;
  gap: number;
  head: number;
  chip: number;
  chipH: number;
  chipGap: number;
  sub: number;
}
// Densities tried in order: the first whose stack fits the body is used.
const BIG2: Tier = { sh: 60, gap: 16, head: 46, chip: 44, chipH: 72, chipGap: 14, sub: 40 };
const BIG: Tier = { sh: 60, gap: 14, head: 40, chip: 38, chipH: 64, chipGap: 12, sub: 34 };
const TIERS: Tier[] = [
  { sh: 60, gap: 8, head: 34, chip: 34, chipH: 58, chipGap: 10, sub: 32 },
  { sh: 52, gap: 6, head: 32, chip: 32, chipH: 54, chipGap: 8, sub: 32 },
  { sh: 46, gap: 6, head: 32, chip: 32, chipH: 52, chipGap: 8, sub: 32 },
  { sh: 44, gap: 6, head: 30, chip: 32, chipH: 50, chipGap: 6, sub: 30 },
];

// Estimated glyph width of Be Vietnam Pro Bold.
const EM = 0.6;
const chipW = (c: RouteChip, t: Tier) => {
  if (c.eq) return Math.min(INNER, Math.ceil((c.eqLen ?? 4) * t.chip * EM) + 2 * 16 + 8 + 24);
  const longest = Math.max(c.text.length, c.to ? c.to.text.length : 0);
  const mark = c.mark || c.to?.mark ? t.chip * 1.25 : 0;
  return Math.min(INNER, c.full ? INNER : Math.ceil(longest * t.chip * EM) + 2 * 16 + mark + 8);
};
// Chips packed into rows left to right.
function rowsOf(chips0: RouteChip[], t: Tier): RouteChip[][] {
  // Chips with `eq` that follow each other share the width of the longest of them.
  const chips = chips0.map((c) => ({ ...c }));
  for (let i = 0; i < chips.length; ) {
    if (!chips[i].eq) { i++; continue; }
    let j = i;
    while (j < chips.length && chips[j].eq) j++;
    const len = Math.max(...chips.slice(i, j).map((c) => Math.max(c.text.length, c.to ? c.to.text.length : 0)));
    for (let k = i; k < j; k++) chips[k].eqLen = len;
    i = j;
  }
  const rows: RouteChip[][] = [];
  let cur: RouteChip[] = [];
  let used = 0;
  for (const c of chips) {
    const w = chipW(c, t);
    if (cur.length && (used + t.chipGap + w > INNER || c.full)) {
      rows.push(cur);
      cur = [];
      used = 0;
    }
    cur.push(c);
    used += (cur.length > 1 ? t.chipGap : 0) + w;
    if (c.full) {
      rows.push(cur);
      cur = [];
      used = 0;
    }
  }
  if (cur.length) rows.push(cur);
  return rows;
}
const rowsH = (n: number, t: Tier) => (n ? n * t.chipH + (n - 1) * t.chipGap : 0);
const subLines = (text: string, size: number) => Math.max(1, Math.ceil((text.length * size * 0.58) / (INNER - 10)));
const subH = (text: string, t: Tier) => subLines(text, t.sub) * Math.ceil(t.sub * 1.3) + 4;

function stationH(st: RouteStation, t: Tier): number {
  const rows = st.chips?.length ? rowsOf(st.chips, t).length : 0;
  if (!st.sub && !rows) return t.sh;
  const head = Math.max(48, t.head + 14);
  return 12 + head + (st.sub ? 6 + subH(st.sub, t) : 0) + (rows ? 10 + rowsH(rows, t) : 0) + 14;
}

interface Plan {
  t: Tier;
  heights: number[];
  panelRows: RouteChip[][];
  panelH: number;
  stackH: number;
  total: number;
}
function plan(stations: RouteStation[], panel: RouteChip[] | undefined, avail: number, mini = false): Plan {
  let last: Plan | null = null;
  const top = mini ? MINI_H + 14 : 0;
  for (const t of mini ? [BIG2, BIG, ...TIERS] : TIERS) {
    const heights = stations.map((s) => stationH(s, t));
    const panelRows = panel?.length ? rowsOf(panel, t) : [];
    const panelH = rowsH(panelRows.length, t);
    const stackH = heights.reduce((a, b) => a + b, 0) + (stations.length - 1) * t.gap;
    const total = top + stackH + (panelH ? t.gap + panelH : 0);
    last = { t, heights, panelRows, panelH, stackH, total };
    if (total <= avail) return last;
  }
  return last!;
}

const MINI_H = 52;
const toneColor = (tone: RouteTone | undefined, mark?: "ok" | "no") => (tone === "grey" ? P.greyLine : tone ? toneOf(tone) : mark === "ok" ? toneOf("green") : mark === "no" ? toneOf("red") : P.blue);

function Chip({ c, t, box, dim }: { c: RouteChip; t: Tier; box: string; dim: number }) {
  const { t: now, k } = useSpring();
  const kk = k(c.at) * (1 - dim);
  const swapped = !!c.to && now >= c.to.at;
  const text = swapped ? c.to!.text : c.text;
  const tone = swapped ? (c.to!.tone ?? c.tone) : c.tone;
  const mark = swapped ? (c.to!.mark ?? (c.to!.tone ? undefined : c.mark)) : c.mark;
  const color = toneColor(tone, mark);
  const solid = !mark && (tone === "red" || tone === "green" || tone === "orange" || tone === "navy");
  const w = chipW(c, t);
  const textW = w - 2 * 16 - (c.mark || c.to?.mark ? t.chip * 1.25 : 0) - 8;
  const struck = !!c.strike && !swapped;
  return (
    <div
      style={{
        width: w,
        height: t.chipH,
        boxSizing: "border-box",
        borderRadius: 14,
        background: solid ? color : P.surface,
        border: `4px solid ${color}`,
        padding: "0 16px",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        boxShadow: kk > 0.001 ? P.shadowSoft : "none",
        flex: "none",
        ...ghost(kk),
      }}
    >
      {mark ? <Emo name={mark === "ok" ? "check_mark_button" : "cross_mark"} size={Math.round(t.chip * 1.1)} shadow={false} /> : null}
      <FitText w={Math.max(MIN_TEXT, textW)} h={t.chip * 1.45} max={t.chip} min={MIN_TEXT} weight={700} color={solid ? "#fff" : struck ? P.red : P.navy} box={box} align="center" fitKey={text} style={{ width: "auto", maxWidth: textW, whiteSpace: "nowrap", textDecoration: struck ? "line-through" : undefined, textDecorationThickness: 3 }}>
        {text}
      </FitText>
    </div>
  );
}

function ChipRows({ rows, t, name, dim }: { rows: RouteChip[][]; t: Tier; name: string; dim: number }) {
  let n = 0;
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: t.chipGap, flex: "none" }}>
      {rows.map((row, r) => (
        <div key={r} style={{ display: "flex", justifyContent: "center", gap: t.chipGap, height: t.chipH, flex: "none" }}>
          {row.map((c) => (
            <Chip key={n} c={c} t={t} box={`${name}-${n++}`} dim={dim} />
          ))}
        </div>
      ))}
    </div>
  );
}

function look(st: RouteStation) {
  switch (st.look ?? "white") {
    case "cobalt":
      return { bg: P.blue, fg: "#fff", border: P.blue, dashed: false };
    case "grey":
      return { bg: P.greyBg, fg: P.navy, border: P.greyLine, dashed: false };
    case "pale":
      return { bg: P.paleBg, fg: P.navy, border: P.blue, dashed: true };
    case "red":
      return { bg: toneOf("red"), fg: "#fff", border: toneOf("red"), dashed: false };
    case "green":
      return { bg: toneOf("green"), fg: "#fff", border: toneOf("green"), dashed: false };
    default:
      return { bg: P.surface, fg: P.navy, border: P.blue, dashed: false };
  }
}

function Station({ st, i, h, t, dim: dim0 }: { st: RouteStation; i: number; h: number; t: Tier; dim: number }) {
  const { k } = useSpring();
  // The kill switch itself is not dimmed by the dim it causes.
  const dim = st.look === "red" ? 0 : dim0;
  const kk = k(st.at) * (1 - dim);
  const lk = look(st);
  const rows = st.chips?.length ? rowsOf(st.chips, t) : [];
  const open = !!st.sub || rows.length > 0;
  const headH = open ? Math.max(48, t.head + 14) : h;
  const textW = SW - 2 * PADX - 8 - (st.id ? 54 : 0) - (st.emoji ? 56 : 0);
  return (
    <div
      style={{
        width: SW,
        height: h,
        boxSizing: "border-box",
        borderRadius: 24,
        background: lk.bg,
        border: `5px ${lk.dashed ? "dashed" : "solid"} ${lk.border}`,
        padding: open ? `12px ${PADX}px 14px` : `0 ${PADX}px`,
        display: "flex",
        flexDirection: "column",
        justifyContent: open ? "flex-start" : "center",
        alignItems: "center",
        boxShadow: kk > 0.001 ? P.shadowSoft : "none",
        flex: "none",
        ...ghost(kk),
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 12, height: headH, width: "100%", flex: "none" }}>
        {st.id ? (
          <div style={{ width: 42, height: 42, borderRadius: "50%", background: lk.fg === "#fff" ? "#fff" : P.badge, color: lk.fg === "#fff" ? lk.bg : "#fff", display: "flex", alignItems: "center", justifyContent: "center", flex: "none" }}>
            <FitText w={30} h={36} max={28} min={MIN_TEXT} weight={800} color={lk.fg === "#fff" ? lk.bg : "#fff"} box={`stn-id-${i}`} align="center" fitKey={st.id} style={{ width: "auto", whiteSpace: "nowrap" }}>
              {st.id}
            </FitText>
          </div>
        ) : null}
        <FitText w={textW} h={t.head * 1.45} max={open ? t.head + 4 : Math.min(t.head, 32)} min={MIN_TEXT} weight={800} color={lk.fg} box={`stn-${i}`} fitKey={st.label} style={{ width: "auto", maxWidth: textW, whiteSpace: "nowrap", flex: "1 1 auto" }}>
          {st.label}
        </FitText>
        <div style={{ flex: 1 }} />
        {st.emoji ? <Emo name={st.emoji} size={44} shadow={false} /> : null}
      </div>
      {st.sub ? (
        <div style={{ marginTop: 6, width: "100%", height: subH(st.sub, t), flex: "none" }}>
          <FitText w={INNER - 10} h={subH(st.sub, t)} max={t.sub} min={MIN_TEXT} weight={600} color={lk.fg} box={`stn-sub-${i}`} lineHeight={1.2} fitKey={st.sub} style={{ opacity: 0.95 }}>
            {st.sub}
          </FitText>
        </div>
      ) : null}
      {rows.length ? (
        <div style={{ marginTop: 10, flex: "none" }}>
          <ChipRows rows={rows} t={t} name={`stn-${i}-chip`} dim={dim} />
        </div>
      ) : null}
    </div>
  );
}

function Rail({ side, h, spec, dim, y = 0 }: { side: "left" | "right"; h: number; spec: { tone?: string; at: number }; dim: number; y?: number }) {
  const { k } = useSpring();
  const kk = k(spec.at, 14, 0.8) * (1 - dim * 0.7);
  const color = spec.tone ? toneOf(spec.tone as never) : side === "left" ? P.blue : P.red;
  return <div style={{ position: "absolute", top: y, left: side === "left" ? 0 : CW - RAIL, width: RAIL, height: h, borderRadius: RAIL / 2, background: color, boxShadow: kk > 0.001 ? `0 0 ${24 * kk}px ${color}` : "none", ...ghost(kk), transform: undefined }} />;
}

// The collapsed stations: one numbered dot each, lit with its station, the open ones cobalt.
function Dots({ all, dim = 0 }: { all: RouteStation[]; dim?: number }) {
  const { k } = useSpring();
  return (
    <Row cell={MINI_H} gap={14}>
      {all.map((st, i) => {
        const open = !!st.sub || !!st.chips?.length;
        const kk = st.at >= 9999 ? 0 : open || st.at <= 0.001 ? 1 : k(st.at);
        return (
          <div key={i} style={{ width: MINI_H, height: MINI_H, borderRadius: "50%", background: open ? P.blue : P.surface, border: `4px solid ${P.blue}`, display: "flex", alignItems: "center", justifyContent: "center", boxSizing: "border-box", ...ghost(kk * (1 - dim)) }}>
            <FitText w={34} h={40} max={30} min={MIN_TEXT} weight={800} color={open ? "#fff" : P.navy} box={`dot-${i}`} align="center" fitKey={st.id ?? String(i + 1)} style={{ width: "auto", whiteSpace: "nowrap" }}>
              {st.id ?? String(i + 1)}
            </FitText>
          </div>
        );
      })}
    </Row>
  );
}

export function RouteScene({ s, b }: { s: Scene; b: Box }) {
  const { t } = useSec();
  const r = s.route;
  if (!r) return null;
  const header = headerOf(s, b);
  const footer = s.sourceTag ? <SourcePill s={s} b={b} /> : null;
  const avail = bodyH(b, !!header, !!footer);
  const isOpen = (st: RouteStation) => !!st.sub || !!st.chips?.length;
  const mini = !!r.mini && r.stations.some(isOpen);
  const shown = mini ? r.stations.filter(isOpen) : r.stations;
  const p = plan(shown, r.panel, avail, mini);
  const dim = r.dim ? ease(t, r.dim.at, r.dim.at + 0.35) : 0;
  const tops: number[] = [];
  let y = 0;
  shown.forEach((_, i) => {
    tops.push(y);
    y += p.heights[i] + p.t.gap;
  });
  const centres = shown.map((st, i) => tops[i] + (st.sub || st.chips?.length ? 12 + Math.max(48, p.t.head + 14) / 2 : p.heights[i] / 2));
  // The token: hidden until its first step, then it eases to each station on its cue.
  let tokenY = 0;
  let tokenOn = 0;
  if (r.token?.steps.length) {
    const st = r.token.steps;
    tokenOn = ease(t, st[0].at - 0.3, st[0].at);
    tokenY = centres[st[0].station];
    for (let j = 1; j < st.length; j++) tokenY += (centres[st[j].station] - centres[st[j - 1].station]) * ease(t, st[j].at - 0.5, st[j].at);
  }
  return (
    <Page b={b} header={header} footer={footer}>
      <Canvas w={CW} h={Math.max(p.total, 8)}>
        {r.left ? <Rail side="left" h={p.stackH} y={mini ? MINI_H + 14 : 0} spec={r.left} dim={dim} /> : null}
        {r.right ? <Rail side="right" h={p.stackH} y={mini ? MINI_H + 14 : 0} spec={r.right} dim={dim} /> : null}
        <div style={{ position: "absolute", left: STX, top: 0, width: SW, height: p.total }}>
          <Stack gap={mini ? 14 : p.t.gap}>
            {mini ? <Dots all={r.stations.filter((s) => s.id)} dim={dim} /> : null}
            {shown.map((st, i) => (
              <Station key={i} st={st} i={i} h={p.heights[i]} t={p.t} dim={mini ? 0 : dim} />
            ))}
            {p.panelRows.length ? (
              <div style={{ width: SW, height: p.panelH, display: "flex", justifyContent: "center", flex: "none" }}>
                <ChipRows rows={p.panelRows} t={p.t} name="panel-chip" dim={0} />
              </div>
            ) : null}
          </Stack>
        </div>
        {r.token ? <div style={{ position: "absolute", left: 20, top: centres[r.token.steps[0].station], width: 4, height: Math.max(0, centres[r.token.steps[r.token.steps.length - 1].station] - centres[r.token.steps[0].station]), background: "repeating-linear-gradient(to bottom, #8A93A8 0 8px, transparent 8px 16px)", opacity: tokenOn }} /> : null}
        {r.token ? (
          <div style={{ position: "absolute", left: 0, top: tokenY - 22, width: 44, height: 44, opacity: tokenOn, transform: `scale(${0.7 + 0.3 * tokenOn})` }}>
            <Emo name={r.token.emoji} size={44} />
          </div>
        ) : null}
      </Canvas>
    </Page>
  );
}

