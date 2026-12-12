import React from "react";
import { bodyH, Page, SP, Stack, type Box } from "./layout";
import { ease, FitText, MIN_TEXT, SANS, useSec } from "./theme";
import { ghost, headerOf, P, SourcePill, TONE, useSpring } from "./visual";
import type { Scene, Waterfall } from "./types";

// The waterfall kind (the "săn hàng" short): a value stepping down as each deduction is said, built
// from data only (the slide`s `waterfall` object
// WaterfallIn). On top, the big number counts down on each deduction's word; under it one row per
// part: the start (a full bar), each deduction (its bar shrinks, the part taken off turns red) and
// the result (a highlighted card, red when it is gone or nearly gone, green when healthy). Rows not
// said yet are ghosts, so the frame is never empty and the layout never moves. Heights are planned
// from the start, labels shrink to fit (never below 28 px), every text box is named for the frame check.

interface Tier {
  num: number;
  label: number;
  bar: number;
  gap: number;
}
// Densities tried in order: the first whose block fits the body is used.
const TIERS: Tier[] = [
  { num: 190, label: 42, bar: 22, gap: 20 },
  { num: 160, label: 38, bar: 20, gap: 16 },
  { num: 132, label: 34, bar: 18, gap: 14 },
  { num: 108, label: 32, bar: 16, gap: 10 },
  { num: 88, label: 30, bar: 14, gap: 8 },
  { num: 72, label: MIN_TEXT, bar: 12, gap: 6 },
];
// Estimated glyph width of Be Vietnam Pro Bold, in em.
const EM = 0.6;
const LINE = 1.18;
// The result row's card: padding and border.
const CARD_PAD = 14;
const CARD_BORDER = 4;

const decimalsOf = (w: Waterfall) => (w.unit === "%" && [w.start.value, w.end.value, ...w.steps.map((s) => s.amount)].some((v) => !Number.isInteger(v)) ? 1 : 0);

// 67 → "67%", 2.7 → "2,7%", 119000 → "119.000đ", -2963 → "−2.963đ"; `sign` puts "−" before a deduction.
export function fmtValue(v: number, unit: "%" | "đ", decimals: number, sign = false): string {
  const neg = v < 0 || sign;
  const a = Math.abs(v);
  const body =
    unit === "đ"
      ? String(Math.round(a)).replace(/\B(?=(\d{3})+(?!\d))/g, ".")
      : (decimals ? a.toFixed(decimals).replace(/\.0+$/, "") : String(Math.round(a))).replace(".", ",");
  return `${neg && (sign || Math.round(a * 10 ** decimals) !== 0) ? "−" : ""}${body}${unit}`;
}

interface Plan {
  t: Tier;
  amountW: number;
  labelW: number;
  lines: number[];
  rowH: number[];
  numH: number;
  total: number;
}

const labelOf = (label: string, note?: string) => (note ? `${label} · ${note}` : label);

function plan(w: Waterfall, width: number, avail: number, decimals: number): Plan {
  const labels = [w.start.label, ...w.steps.map((s) => labelOf(s.label, s.note)), w.end.label];
  const amounts = [fmtValue(w.start.value, w.unit, decimals), ...w.steps.map((s) => fmtValue(s.amount, w.unit, decimals, true)), fmtValue(w.end.value, w.unit, decimals)];
  const longest = Math.max(...amounts.map((a) => a.length));
  let last: Plan | null = null;
  for (const t of TIERS) {
    const amountW = Math.min(Math.round(width * 0.4), Math.ceil(longest * t.label * 1.05 * EM) + SP.s);
    const inner = width - 2 * (CARD_PAD + CARD_BORDER);
    const labelW = inner - amountW - SP.s;
    // One line when the label fits at this size, two otherwise (it then shrinks to fit two).
    const lines = labels.map((l) => (l.length * t.label * EM <= labelW ? 1 : 2));
    const textH = (n: number) => Math.ceil(n * t.label * LINE + t.label * 0.12) + 2;
    const rowH = lines.map((n, i) => textH(n) + SP.xs + t.bar + (i === lines.length - 1 ? 2 * (CARD_PAD + CARD_BORDER) : 0));
    const numH = Math.ceil(t.num * LINE + t.num * 0.12);
    const total = numH + SP.l + rowH.reduce((a, b) => a + b, 0) + (rowH.length - 1) * t.gap;
    last = { t, amountW, labelW, lines, rowH, numH, total };
    if (total <= avail) return last;
  }
  return last!;
}

// The value shown at time t: the start less every deduction already said (each eases in over 0.5 s).
function valueAt(w: Waterfall, t: number): number {
  return w.steps.reduce((v, s) => v - s.amount * ease(t, s.at - 0.05, s.at + 0.5), w.start.value);
}

export function WaterfallScene({ s, b }: { s: Scene; b: Box }) {
  const { t } = useSec();
  const { k } = useSpring();
  const w = s.waterfall;
  if (!w) return null;
  const header = headerOf(s, b);
  const footer = s.sourceTag ? <SourcePill s={s} b={b} /> : null;
  const avail = bodyH(b, !!header, !!footer);
  const width = Math.min(b.w, 900);
  const decimals = decimalsOf(w);
  const p = plan(w, width, avail, decimals);
  // The bars' scale: from the lowest value reached (or 0) to the highest.
  const running: number[] = [w.start.value];
  for (const st of w.steps) running.push(running[running.length - 1] - st.amount);
  const lo = Math.min(0, ...running, w.end.value);
  const hi = Math.max(0, ...running, w.end.value);
  const endOn = ease(t, w.end.at - 0.1, w.end.at + 0.35);
  const endColor = w.end.tone === "warn" ? P.red : P.green;
  const endFill = w.end.tone === "warn" ? TONE.red : TONE.green;
  const now = valueAt(w, t);
  // The big number: ink while it steps down, the result's colour once the result is said.
  const numColor = endOn > 0.5 ? endColor : P.navy;
  const sizer = [fmtValue(w.start.value, w.unit, decimals), fmtValue(w.end.value, w.unit, decimals), ...running.map((v) => fmtValue(v, w.unit, decimals))].sort((a, c) => c.length - a.length)[0];
  const startK = k(w.start.at);
  const rows: React.ReactNode[] = [];
  rows.push(
    <Row key="start" i={0} p={p} width={width} label={w.start.label} amount={fmtValue(w.start.value, w.unit, decimals)} amountColor={P.navy} k={startK}>
      <Track lo={lo} hi={hi} h={p.t.bar}>
        <Seg lo={lo} hi={hi} from={0} to={w.start.value} color={TONE.blue} />
      </Track>
    </Row>,
  );
  w.steps.forEach((st, i) => {
    const before = running[i];
    const after = running[i + 1];
    const e = ease(t, st.at - 0.05, st.at + 0.5);
    const cut = before - (before - after) * e;
    const on = k(st.at);
    // A row not said yet is an empty track: its bar would give the coming number away.
    rows.push(
      <Row key={`step-${i}`} i={i + 1} p={p} width={width} label={st.label} note={st.note} amount={fmtValue(st.amount, w.unit, decimals, true)} amountColor={P.red} k={on}>
        <Track lo={lo} hi={hi} h={p.t.bar}>
          {on > 0.001 ? <Seg lo={lo} hi={hi} from={0} to={cut} color={P.navySoft} opacity={0.55} /> : null}
          {on > 0.001 ? <Seg lo={lo} hi={hi} from={cut} to={before} color={TONE.red} hatch={e > 0.001} /> : null}
        </Track>
      </Row>,
    );
  });
  rows.push(
    <Row key="end" i={w.steps.length + 1} p={p} width={width} label={w.end.label} amount={fmtValue(w.end.value, w.unit, decimals)} amountColor={endColor} k={k(w.end.at)} card={{ color: endFill, on: endOn }}>
      <Track lo={lo} hi={hi} h={p.t.bar}>
        <Seg lo={lo} hi={hi} from={0} to={w.end.value * endOn} color={endFill} />
      </Track>
    </Row>,
  );
  return (
    <Page b={b} header={header} footer={footer}>
      <Stack gap={SP.l}>
        <BigValue sizer={sizer} shown={fmtValue(now, w.unit, decimals)} w={width} h={p.numH} max={p.t.num} color={numColor} k={startK} pulse={endOn} />
        <Stack gap={p.t.gap} uniform>
          {rows}
        </Stack>
      </Stack>
    </Page>
  );
}

// One row: label (and note) left, the amount right, the bar under them. A ghost before its word.
function Row({ i, p, width, label, note, amount, amountColor, k, card, children }: { i: number; p: Plan; width: number; label: string; note?: string; amount: string; amountColor: string; k: number; card?: { color: string; on: number }; children: React.ReactNode }) {
  const pad = CARD_PAD + CARD_BORDER;
  const textH = p.rowH[i] - SP.xs - p.t.bar - (card ? 2 * pad : 0);
  const g = ghost(k);
  return (
    <div
      style={{
        width,
        height: p.rowH[i],
        boxSizing: "border-box",
        padding: `${card ? CARD_PAD : 0}px ${pad - (card ? CARD_BORDER : 0)}px`,
        borderRadius: 28,
        border: card ? `${CARD_BORDER}px solid ${card.on > 0.01 ? card.color : P.hair}` : "none",
        background: card ? P.surface : "transparent",
        boxShadow: card && card.on > 0.01 ? `0 0 ${Math.round(36 * card.on)}px ${card.color}66, ${P.shadowSoft}` : "none",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        gap: SP.xs,
        flex: "none",
        ...g,
        transform: `${g.transform}${card ? ` scale(${1 + 0.03 * Math.sin(Math.PI * Math.min(1, card.on))})` : ""}`,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: SP.s, height: textH }}>
        <FitText w={p.labelW} h={textH} max={p.t.label} min={MIN_TEXT} weight={card ? 800 : 700} color={P.navy} lineHeight={LINE} box={`wf-label-${i}`} fitKey={labelOf(label, note)}>
          {label}
          {note ? <span style={{ color: P.navySoft, fontWeight: 600 }}>{` · ${note}`}</span> : null}
        </FitText>
        <FitText w={p.amountW} h={textH} max={Math.round(p.t.label * 1.05)} min={MIN_TEXT} weight={800} color={amountColor} box={`wf-amount-${i}`} style={{ textAlign: "right", whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>
          {amount}
        </FitText>
      </div>
      {children}
    </div>
  );
}

// The bar's track, the whole scale wide; a hairline marks 0 when the scale goes below it.
function Track({ lo, hi, h, children }: { lo: number; hi: number; h: number; children: React.ReactNode }) {
  const zero = hi > lo ? ((0 - lo) / (hi - lo)) * 100 : 0;
  return (
    <div style={{ position: "relative", width: "100%", height: h, borderRadius: h / 2, background: P.greyBg, overflow: "hidden", flex: "none" }}>
      {children}
      {lo < 0 ? <div style={{ position: "absolute", left: `${zero}%`, top: -2, bottom: -2, width: 3, background: P.navy, opacity: 0.6 }} /> : null}
    </div>
  );
}

// A segment of the bar between two values.
function Seg({ lo, hi, from, to, color, opacity = 1, hatch = false }: { lo: number; hi: number; from: number; to: number; color: string; opacity?: number; hatch?: boolean }) {
  const span = hi - lo || 1;
  const a = ((Math.min(from, to) - lo) / span) * 100;
  const z = ((Math.max(from, to) - lo) / span) * 100;
  if (z - a < 0.05) return null;
  return (
    <div
      style={{
        position: "absolute",
        left: `${a}%`,
        width: `${z - a}%`,
        top: 0,
        bottom: 0,
        background: hatch ? `repeating-linear-gradient(135deg, ${color} 0 10px, ${color}CC 10px 18px)` : color,
        opacity,
      }}
    />
  );
}

// The big value: the widest value it will show sets the size (the count-down never moves the
// layout); the current value is drawn over it at that size.
function BigValue({ sizer, shown, w, h, max, color, k, pulse }: { sizer: string; shown: string; w: number; h: number; max: number; color: string; k: number; pulse: number }) {
  const ref = React.useRef<HTMLDivElement>(null);
  const [px, setPx] = React.useState(0);
  React.useLayoutEffect(() => {
    const el = ref.current?.firstElementChild as HTMLElement | null;
    if (el) setPx(parseFloat(el.style.fontSize || getComputedStyle(el).fontSize));
  });
  const bump = 1 + 0.08 * Math.sin(Math.PI * Math.min(1, pulse));
  return (
    <div ref={ref} style={{ position: "relative", height: h, display: "flex", alignItems: "center", justifyContent: "center", opacity: Math.max(0.16, Math.min(1, k * 3)) }}>
      <FitText w={w} h={h} max={max} min={48} color="transparent" align="center" box="wf-number" lineHeight={LINE} style={{ width: "auto", maxWidth: w, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>
        {sizer}
      </FitText>
      <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${bump})` }}>
        <span style={{ fontFamily: SANS, fontWeight: 800, fontSize: px || max, color, lineHeight: LINE, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>{shown}</span>
      </div>
    </div>
  );
}
