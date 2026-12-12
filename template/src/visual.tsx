import React from "react";
import { Img, spring, staticFile } from "remotion";
import { EMOJI } from "./emoji";
import { bodyH, Canvas, Orbit, Page, Row, SP, Slot, Stack, type Box } from "./layout";
import { ease, FitText, MIN_TEXT, norm, SANS, useSec } from "./theme";
import { Headline } from "./scenes";
import type { Chip as ChipT, Scene, Tone, VNode } from "./types";

// laid out on the channel grid (layout.tsx): a header slot (badge or title), a body block
// centred in the free area, stacks
// centred on the frame's axis, rows of equal cells, diagrams drawn in their own box. No scene
// places text at its own x / y; every text box carries data-box for the frame check.

// The reference palette (style/kit.tsx P + kitA.tsx C).
export const P = {
  navy: "#16213E",
  navySoft: "#4A5672",
  orange: "#F26B1D",
  red: "#E5383B",
  green: "#2BA84A",
  blue: "#2F6FE4",
  teal: "#0E9E86",
  purple: "#8B5CF6",
  pink: "#D6457F",
  grey: "#A3AABA",
  shadow: "0 24px 48px rgba(73, 42, 10, .18), 0 6px 14px rgba(73, 42, 10, .10)",
  shadowSoft: "0 10px 22px rgba(73, 42, 10, .14)",
  // Surface roles (the dark theme swaps them, applyTheme below): cards, soft discs, pills, the
  // station "badge", grey / pale looks, hairlines, the subtitle card.
  surface: "#fff",
  surfaceSoft: "rgba(255,255,255,0.9)",
  pillBg: "rgba(255,255,255,.85)",
  coreBg: "#16213E",
  badge: "#16213E",
  illBg: "#4A5672",
  greyBg: "#E3E7EF",
  paleBg: "#E6EEFC",
  greyLine: "#B8C0D0",
  hair: "rgba(22,33,62,.08)",
  subBg: "rgba(255,255,255,0.95)",
};
export const TONE: Record<Tone, string> = { navy: P.navy, orange: P.orange, blue: P.blue, teal: P.teal, purple: P.purple, pink: P.pink, red: P.red, green: P.green, white: "#fff" };
const LIGHT_TONE = { ...TONE };
const LIGHT_P = { ...P };
// Node colours in order when a slide gives none (the four groups of ep4: blue, teal, purple, red).
const ORDER: Tone[] = ["blue", "teal", "purple", "red", "pink", "orange"];
export const toneOf = (t: Tone | undefined, i = 0) => TONE[t ?? ORDER[i % ORDER.length]] ?? P.navy;
export const hiColor = (s: Scene) => (s.tone === "warn" ? P.red : s.tone === "good" ? P.green : P.orange);

// 0 → 1 spring that starts just before `at` (seconds from the scene's start), 0 before: the part is
// on screen on its word (kitA.tsx Pop: starts 3 frames early).
export function useSpring() {
  const { frame, fps, t } = useSec();
  return {
    t,
    k: (at: number | undefined, damping = 12, mass = 0.6) => {
      const start = Math.round(((at ?? 0) - 0.1) * fps);
      return frame < start ? 0 : spring({ frame: frame - start, fps, config: { damping, mass } });
    },
  };
}

const known = new Set(EMOJI);
// A Fluent 3D emoji sprite with a soft contact shadow (kit.tsx Emo).
export function Emo({ name, size, shadow = true, style }: { name: string; size: number; shadow?: boolean; style?: React.CSSProperties }) {
  if (!known.has(name)) return null;
  return <Img src={staticFile(`emoji/${name}.png`)} style={{ width: size, height: size, display: "block", flex: "none", filter: shadow ? "drop-shadow(0 18px 18px rgba(73,42,10,.22))" : undefined, ...style }} />;
}

// One line of text, never wrapped, shrunk to `w` when it is longer (the frame check sees it).
function Line({ text, w, size, color, weight = 800, box, children }: { text?: string; w: number; size: number; color: string; weight?: number; box: string; children?: React.ReactNode }) {
  return (
    <FitText w={w} h={size * 1.45} max={size} min={Math.max(MIN_TEXT, Math.round(size * 0.55))} weight={weight} color={color} box={box} align="center" fitKey={text} style={{ width: "auto", maxWidth: w, whiteSpace: "nowrap" }}>
      {children ?? text}
    </FitText>
  );
}

// The height of a pill of font size `size` (padding + one line), for sizing a body.
export const pillH = (size: number) => Math.round(size * 1.7);

// A part not said yet is already on screen as a faint ghost: the frame is never
// near-empty while a picture builds, every position of the diagram is visible from the start,
// and the part lights up (full colour, a small pop) on its word.
export const GHOST = 0.16;
export const ghost = (k: number) => (k <= 0.001 ? { opacity: GHOST, transform: "scale(0.94)", filter: "grayscale(1)" } : { opacity: Math.min(1, GHOST + k * 3), transform: `scale(${0.94 + 0.06 * k})` });

// A pill (kitA.tsx Chip): coloured background, white bold text, optional emoji. It keeps its
// place before its word (invisible), so a stack never re-centres when it pops in. `fill`: as wide
// as its stack item (a uniform stack).
export function Pill({ c, k, size = 44, maxW, box, fill = false }: { c: ChipT; k: number; size?: number; maxW: number; box: string; fill?: boolean }) {
  const bg = toneOf(c.color ?? "navy");
  const white = c.color === "white";
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 12,
        height: pillH(size),
        padding: `0 ${Math.round(size * 0.55)}px`,
        borderRadius: 999,
        background: bg,
        boxShadow: k > 0.001 ? P.shadowSoft : "none",
        ...ghost(k),
        width: fill ? "100%" : undefined,
        maxWidth: maxW,
        boxSizing: "border-box",
        flex: "none",
      }}
    >
      {c.emoji ? <Emo name={c.emoji} size={size * 1.15} shadow={false} /> : null}
      <Line text={c.text} w={maxW - size * 1.2 - (c.emoji ? size * 1.4 : 0)} size={size} color={white ? P.navy : "#fff"} box={box} />
    </div>
  );
}

// Pills in a uniform stack: one width (the widest), one centre, each on its word.
export function Pills({ chips, w, size = 44, box = "chip", tone }: { chips: ChipT[] | undefined; w: number; size?: number; box?: string; tone?: (i: number) => Tone }) {
  const { k } = useSpring();
  if (!chips?.length) return null;
  return (
    <Stack gap={SP.s} uniform>
      {chips.map((c, i) => (
        <Pill key={i} c={{ ...c, color: c.color ?? tone?.(i) }} k={k(c.at)} size={size} maxW={w} box={`${box}-${i}`} fill />
      ))}
    </Stack>
  );
}
export const pillsH = (n: number, size = 44) => (n ? n * pillH(size) + (n - 1) * SP.s : 0);

// The header slot: the badge pill, else the scene's title on one line.
export function headerOf(s: Scene, b: Box, title = true): React.ReactNode {
  if (s.badge) return <BadgePill s={s} b={b} />;
  if (title && s.title) return <Headline text={s.title} hi={s.hi} words={s.words} w={b.w} h={92} max={68} align="center" box="headline" hiColor={hiColor(s)} />;
  return null;
}
function BadgePill({ s, b }: { s: Scene; b: Box }) {
  const { k } = useSpring();
  return <Pill c={s.badge!} k={k(s.badge!.at)} size={44} maxW={b.w} box="badge" />;
}

// The dark round centre node (slides.tsx Model), or an emoji in a white disc with its label pill
// under it. Its box is d × (d + label overhang); the disc is centred on x.
const CORE_LABEL = 40;
const coreBoxH = (s: Scene, d: number) => (s.coreEmoji && s.core ? d + CORE_LABEL : d);
function Core({ s, d }: { s: Scene; d: number }) {
  const { k } = useSpring();
  const e = k(s.coreAt ?? 0);
  const show = ghost(e);
  if (s.coreEmoji) {
    return (
      <div style={{ position: "relative", width: d, height: coreBoxH(s, d), flex: "none" }}>
        <div style={{ position: "absolute", left: 0, top: 0, width: d, height: d, ...show }}>
          <div style={{ position: "absolute", inset: 0, borderRadius: "50%", background: P.surfaceSoft, boxShadow: P.shadow }} />
          <Emo name={s.coreEmoji} size={d * 0.66} style={{ position: "absolute", left: d * 0.17, top: s.core ? d * 0.12 : d * 0.17 }} />
        </div>
        {s.core ? (
          <Slot cx={d / 2} cy={d + CORE_LABEL - pillH(34) / 2} style={show}>
            <Pill c={{ text: s.core, color: "navy", at: 0 }} k={1} size={34} maxW={400} box="core" />
          </Slot>
        ) : null}
      </div>
    );
  }
  return (
    <div style={{ width: d, height: d, borderRadius: "50%", background: P.coreBg, boxShadow: P.shadow, display: "flex", alignItems: "center", justifyContent: "center", flex: "none", ...show }}>
      <Line text={s.core ?? ""} w={d * 0.8} size={Math.round(d * 0.21)} color="#fff" box="core" />
    </div>
  );
}

// The core with the dashed orange harness ring around it and the ring's label on its top (ep4
// slide 2), in one box: the ring's diameter wide, room for the label on top.
const RING_PAD = 44;
const ringBox = (s: Scene, d: number) => {
  if (!s.ring) return { w: d, h: coreBoxH(s, d), cy: d / 2 };
  const r = d / 2 + RING_PAD;
  const lab = pillH(40) / 2;
  return { w: 2 * r + 16, h: lab + 2 * r + 8, cy: lab + r };
};
function CoreRing({ s, d }: { s: Scene; d: number }) {
  const { k } = useSpring();
  const box = ringBox(s, d);
  if (!s.ring) return <Core s={s} d={d} />;
  const e = k(s.ringAt, 14, 0.7);
  const r = d / 2 + RING_PAD;
  const rr = r * (0.8 + 0.2 * e);
  const cx = box.w / 2;
  return (
    <Canvas w={box.w} h={box.h}>
      <svg width={box.w} height={box.h} style={{ position: "absolute", left: 0, top: 0, opacity: Math.min(1, e * 2), overflow: "visible" }}>
        <circle cx={cx} cy={box.cy} r={rr} fill="rgba(242,107,29,.10)" stroke={P.orange} strokeWidth={14} strokeDasharray="34 18" />
      </svg>
      <Slot cx={cx} cy={box.cy}>
        <Core s={s} d={d} />
      </Slot>
      <Slot cx={cx} cy={box.cy - r} style={{ opacity: Math.min(1, e * 2) }}>
        <Pill c={{ text: s.ring, color: "orange", at: 0 }} k={1} size={40} maxW={400} box="ring" />
      </Slot>
    </Canvas>
  );
}

// A name of four words or more that does not fit on one line takes two lines instead of shrinking
// (an estimate: Be Vietnam Pro ExtraBold is about 0.52 em a letter).
const wraps = (text: string, size: number, w: number) => text.trim().split(/\s+/).length >= 4 && text.length * size * 0.52 > w;

// A node card (slides.tsx NodeBox / the group cards of ep4 slide 4): white, coloured border, emoji,
// name, optional small lines. Its size is fixed (w × h), so a row of them is even.
// `vertical`: the emoji above the name, both centred (a narrow card keeps its name large).
function NodeCard({ n, i, w, h, k, glow = 0, sub = true, size = 44, shake = 0, vertical = false }: { n: VNode; i: number; w: number; h: number; k: number; glow?: number; sub?: boolean; size?: number; shake?: number; vertical?: boolean }) {
  const color = toneOf(n.color, i);
  const subs = sub && n.sub ? n.sub.split(/\s*[·|]\s*/).filter(Boolean).slice(0, 2) : [];
  const emo = n.emoji ? Math.min(h * 0.5, 76) : 0;
  const subSize = Math.round(size * 0.8);
  return (
    <div
      style={{
        width: w,
        height: h,
        boxSizing: "border-box",
        borderRadius: 28,
        background: P.surface,
        border: `6px solid ${color}`,
        ...ghost(k),
        transform: `translateX(${shake}px) ${ghost(k).transform}`,
        boxShadow: k <= 0.001 ? "none" : glow > 0.05 ? `${P.shadow}, 0 0 ${40 * glow}px ${color}` : P.shadow,
        padding: subs.length ? `${SP.s}px ${SP.m}px` : `0 ${SP.m}px`,
        display: "flex",
        flexDirection: "column",
        alignItems: subs.length ? "flex-start" : "center",
        justifyContent: "center",
        gap: 2,
        flex: "none",
      }}
    >
      {vertical && !subs.length ? (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: SP.xs }}>
          {n.emoji ? <Emo name={n.emoji} size={Math.min(h * 0.4, 72)} shadow={false} /> : null}
          {/* : a longer name wraps to a second line before it shrinks, inside the card. */}
          <FitText w={w - 2 * SP.m - 12} h={h - 12 - SP.s - (n.emoji ? Math.min(h * 0.4, 72) + SP.xs : 0)} max={size} min={MIN_TEXT} color={P.navy} box={`node-${i}`} lineHeight={1.08} align="center" fitKey={n.text}>
            {n.text}
          </FitText>
        </div>
      ) : (
      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
        {n.emoji ? <Emo name={n.emoji} size={subs.length ? 52 : emo} shadow={false} /> : null}
        {subs.length || !wraps(n.text, size, w - 50 - (n.emoji ? emo + 16 : 0)) ? (
          <Line text={subs.length ? n.text.toLocaleUpperCase("vi") : n.text} w={w - 2 * SP.m - 12 - (n.emoji ? (subs.length ? 66 : emo + 14) : 0)} size={size} color={subs.length ? color : P.navy} box={`node-${i}`} />
        ) : (
          // A name alone may take two lines before it shrinks.
          <FitText w={w - 2 * SP.m - 12 - (n.emoji ? emo + 14 : 0)} h={h - 24} max={size} min={Math.round(size * 0.6)} color={P.navy} box={`node-${i}`} lineHeight={1.1} align={n.emoji ? "left" : "center"} fitKey={n.text}>
            {n.text}
          </FitText>
        )}
      </div>
      )}
      {subs.map((t, j) => (
        <Line key={j} text={`· ${t}`} w={w - 2 * SP.m - 12} size={subSize} color={P.navy} box={`node-${i}-sub-${j}`} />
      ))}
    </div>
  );
}
// Text line height inside FitText: line-height 1.18 + 0.06 em padding above and below.
const LH = 1.32;
const cardH = (hasSub: boolean, size: number) => (hasSub ? 2 * SP.s + Math.ceil(size * LH) + 2 * (2 + Math.ceil(Math.round(size * 0.8) * LH)) + 12 : 120);

// A straight arrow drawn with progress p (kitA.tsx Arrow), in the coordinates of its svg.
function Arrow({ x1, y1, x2, y2, p, color = P.navy, width = 9, head = true }: { x1: number; y1: number; x2: number; y2: number; p: number; color?: string; width?: number; head?: boolean }) {
  if (p <= 0.001) return null;
  const ang = Math.atan2(y2 - y1, x2 - x1);
  const ex = x1 + (x2 - x1) * p;
  const ey = y1 + (y2 - y1) * p;
  const bx = ex - Math.cos(ang) * 30;
  const by = ey - Math.sin(ang) * 30;
  const nx = -Math.sin(ang) * 18;
  const ny = Math.cos(ang) * 18;
  const showHead = head && p > 0.15;
  return (
    <>
      <line x1={x1} y1={y1} x2={showHead ? bx : ex} y2={showHead ? by : ey} stroke={color} strokeWidth={width} strokeLinecap="round" />
      {showHead ? <polygon points={`${ex},${ey} ${bx + nx},${by + ny} ${bx - nx},${by - ny}`} fill={color} stroke={color} strokeWidth={4} strokeLinejoin="round" /> : null}
    </>
  );
}

// ---------- hub: a centre node, its satellites on their words, optional harness ring ----------
// ep4 slide 4 (four groups linked to the model) and slide 2 (the harness ring around the model).
// Up to 4 nodes: a row of two equal cards on top, the centre, a row under it (one card centred, or
// two); 5-6 nodes: an orbit. Connectors are drawn in the same box as the cards.
export function HubScene({ s, b }: { s: Scene; b: Box }) {
  const { t, k } = useSpring();
  const nodes = (s.nodes ?? []).slice(0, 6);
  const header = headerOf(s, b);
  const chips = s.chips?.length ? s.chips : undefined;
  const avail = bodyH(b, !!header, false) - (chips ? pillsH(chips.length) + SP.l : 0);
  const hasSub = nodes.some((n) => n.sub);
  const size = 40;
  const nh = nodes.length > 4 ? 128 : cardH(hasSub, size);
  const cell = (b.w - SP.m) / 2;
  const gap = SP.l;
  const cx = b.w / 2;
  const line = (i: number, x: number, y: number, ox: number, oy: number) => {
    const n = nodes[i];
    const p = ease(t, n.at - 0.15, n.at + 0.3);
    if (p <= 0) return null;
    return <line key={i} x1={ox} y1={oy} x2={ox + (x - ox) * p} y2={oy + (y - oy) * p} stroke={toneOf(n.color, i)} strokeWidth={8} strokeDasharray="4 16" strokeLinecap="round" />;
  };
  // An orbit (5-6 nodes) has narrow cards: emoji above the name.
  const card = (i: number, w: number) => <NodeCard key={i} n={nodes[i]} i={i} w={w} h={nh} k={k(nodes[i].at)} size={nodes.length > 4 ? 34 : size} sub={nodes.length <= 4} vertical={nodes.length > 4} />;
  let diagram: React.ReactNode;
  if (nodes.length <= 4) {
    const top = nodes.length <= 2 ? [] : [0, 1];
    const bottom = nodes.length <= 2 ? [] : nodes.length === 3 ? [2] : [2, 3];
    // 1-2 nodes: the centre between them, on one row.
    if (nodes.length <= 2) {
      const d = Math.min(200, avail);
      const w = Math.min(cell, (b.w - d - 2 * gap) / 2);
      diagram = (
        <Row cell={w} gap={b.w - 2 * w} between={<CoreRing s={s} d={d} />}>
          {nodes.map((_, i) => card(i, w))}
        </Row>
      );
    } else {
      const rows = 2 * nh + 2 * gap;
      const d = Math.max(140, Math.min(220, avail - rows - (s.ring ? 2 * RING_PAD + pillH(40) / 2 + 8 : s.coreEmoji && s.core ? CORE_LABEL : 0)));
      const box = ringBox(s, d);
      const H = rows + box.h;
      const oy = nh + gap + box.cy;
      const at = (row: number[], y: number) => row.map((i, j) => [row.length === 1 ? cx : j === 0 ? cell / 2 : b.w - cell / 2, y, i] as const);
      const pts = [...at(top, nh / 2), ...at(bottom, H - nh / 2)];
      diagram = (
        <Canvas w={b.w} h={H}>
          <svg width={b.w} height={H} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
            {pts.map(([x, y, i]) => line(i, x, y, cx, oy))}
          </svg>
          <div style={{ position: "absolute", inset: 0, display: "flex", justifyContent: "center" }}>
            <Stack gap={gap}>
              <Row cell={cell}>{top.map((i) => card(i, cell))}</Row>
              <CoreRing s={s} d={d} />
              <Row cell={cell}>{bottom.map((i) => card(i, cell))}</Row>
            </Stack>
          </div>
        </Canvas>
      );
    }
  } else {
    const nw = 220;
    const r = Math.min((b.w - nw) / 2, (avail - nh) / 2);
    const H = 2 * r + nh;
    const d = Math.min(200, r);
    diagram = (
      <Orbit
        w={b.w}
        h={H}
        r={r}
        under={
          <>
            <svg width={b.w} height={H} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
              {nodes.map((_, i) => {
                const a = -Math.PI / 2 + (i * 2 * Math.PI) / nodes.length;
                return line(i, cx + Math.cos(a) * r, H / 2 + Math.sin(a) * r, cx, H / 2);
              })}
            </svg>
            <Slot cx={cx} cy={H / 2}>
              <CoreRing s={s} d={d} />
            </Slot>
          </>
        }
      >
        {nodes.map((_, i) => card(i, nw))}
      </Orbit>
    );
  }
  return (
    <Page b={b} header={header}>
      <Stack gap={SP.l}>
        {diagram}
        <Pills chips={chips} w={b.w} />
      </Stack>
    </Page>
  );
}

// ---------- loop: steps on a circle around the centre, an orange dot going round ----------
// ep4 slide 5 (think → call a tool → read the result → repeat around the model; the outer loop).
export function LoopScene({ s, b }: { s: Scene; b: Box }) {
  const { t, k } = useSpring();
  const nodes = (s.nodes ?? []).slice(0, 6);
  const header = headerOf(s, b, !s.ring);
  const chips = s.chips?.length ? s.chips : undefined;
  const ringPad = s.ring ? SP.l + 9 : 0;
  const avail = bodyH(b, !!header, false) - (chips ? pillsH(chips.length, 42) + SP.l : 0) - 2 * ringPad - (s.ring ? pillH(36) / 2 : 0);
  const nw = 240;
  const nh = 120;
  const R = Math.max(120, Math.min((b.w - 2 * ringPad - nw) / 2, (avail - nh) / 2, 260));
  const W = b.w - 2 * ringPad;
  const H = 2 * R + nh;
  const cx = W / 2;
  const cy = H / 2;
  const first = nodes.length ? Math.min(...nodes.map((n) => n.at)) : 0;
  const spin = t > first ? (t - first) * 2.2 : 0;
  const ang = -Math.PI / 2 + spin;
  const loopIn = ease(t, first - 0.2, first + 0.15);
  // The step being said: the last one whose word has come.
  const now = nodes.reduce((m, n, i) => (t >= n.at ? i : m), -1);
  const outer = k(s.ringAt, 14, 0.7);
  const orbit = (
    <Orbit
      w={W}
      h={H}
      r={R}
      under={
        <>
          <svg width={W} height={H} style={{ position: "absolute", left: 0, top: 0, opacity: loopIn, overflow: "visible" }}>
            <circle cx={cx} cy={cy} r={R} fill="none" stroke={P.navySoft} strokeWidth={9} strokeDasharray="6 22" strokeLinecap="round" />
            <circle cx={cx + Math.cos(ang) * R} cy={cy + Math.sin(ang) * R} r={20} fill={P.orange} />
          </svg>
          <Slot cx={cx} cy={cy}>
            <Core s={s} d={Math.min(170, R * 0.66)} />
          </Slot>
        </>
      }
    >
      {nodes.map((n, i) => (
        <NodeCard key={i} n={{ ...n, color: n.color ?? "blue" }} i={i} w={nw} h={nh} k={k(n.at)} glow={i === now ? 1 : 0} sub={false} size={34} vertical />
      ))}
    </Orbit>
  );
  const framed = s.ring ? (
    <Canvas w={b.w} h={H + 2 * ringPad + pillH(36) / 2}>
      <div style={{ position: "absolute", left: 0, top: pillH(36) / 2, width: b.w, height: H + 2 * ringPad, boxSizing: "border-box", borderRadius: 60, border: `9px dashed ${P.orange}`, background: "rgba(242,107,29,.06)", opacity: Math.min(1, outer * 2) }} />
      <div style={{ position: "absolute", left: ringPad, top: pillH(36) / 2 + ringPad }}>{orbit}</div>
      <Slot cx={b.w / 2} cy={pillH(36) / 2} style={{ opacity: Math.min(1, outer * 2) }}>
        <Pill c={{ text: s.ring, color: "orange", at: 0 }} k={1} size={36} maxW={b.w - 80} box="ring" />
      </Slot>
    </Canvas>
  ) : (
    orbit
  );
  return (
    <Page b={b} header={header}>
      <Stack gap={SP.l}>
        {framed}
        <Pills chips={chips} w={b.w} size={42} />
      </Stack>
    </Page>
  );
}

// ---------- grid: N copies of an emoji, some marked (ep4 slide 1: 30 robots, collisions) ----------
export function GridScene({ s, b }: { s: Scene; b: Box }) {
  const { frame } = useSec();
  const { k } = useSpring();
  const count = Math.max(1, Math.min(48, s.count ?? 30));
  const cols = Math.max(1, Math.min(8, s.cols ?? 6));
  const rows = Math.ceil(count / cols);
  const header = s.badge ? headerOf(s, b, false) : null;
  const chipsN = s.chips?.length ?? 0;
  const textH = (chipsN ? pillsH(chipsN, 50) + SP.l : 0) + (s.title ? 120 + SP.l : 0);
  const cell = Math.min(b.w / cols, 120);
  const rowH = Math.min(cell * 0.86, (bodyH(b, !!header, false) - textH) / rows);
  const gridW = cell * cols;
  const size = Math.min(cell * 0.68, rowH);
  const hits = new Set(s.hits ?? []);
  const marked = k(s.markAt, 8, 0.4);
  // Restless until the mark: a crowd without rules (slides.tsx Swarm chaos).
  const chaos = s.mark === "collision" || s.mark === "red_question_mark" ? 0.5 + 0.5 * Math.min(1, marked) : 0.15;
  const out: React.ReactNode[] = [];
  for (let i = 0; i < count; i++) {
    const r = Math.floor(i / cols);
    const c = i % cols;
    const e = k(i * 0.02 - 0.3, 12, 0.5);
    const seed = Math.sin(i * 12.9898) * 43758.5453;
    const rnd = seed - Math.floor(seed);
    const jx = Math.sin(frame / 3 + i) * 8 * chaos;
    const jy = Math.cos(frame / 4 + i * 2) * 6 * chaos;
    const rot = (rnd - 0.5) * 40 * chaos;
    // The last row, when short, is centred too.
    const inRow = r === rows - 1 ? count - r * cols : cols;
    const ox = ((cols - inRow) * cell) / 2;
    out.push(
      <div key={i} style={{ position: "absolute", left: ox + c * cell + (cell - size) / 2 + jx, top: r * rowH + (rowH - size) / 2 + jy, width: size, height: size, transform: `scale(${e}) rotate(${rot}deg)`, opacity: Math.min(1, e * 2) }}>
        <Emo name={s.emoji ?? "robot"} size={size} shadow={false} />
        {hits.has(i) && s.mark && marked > 0.001 ? <Emo name={s.mark} size={size * 0.75} style={{ position: "absolute", right: -size * 0.25, top: -size * 0.25, transform: `scale(${marked})` }} /> : null}
      </div>,
    );
  }
  return (
    <Page b={b} header={header}>
      <Stack gap={SP.l}>
        <Canvas w={gridW} h={rows * rowH}>
          {out}
        </Canvas>
        <Pills chips={s.chips} w={b.w} size={50} />
        {s.title ? <Headline text={s.title} hi={s.hi} words={s.words} w={b.w} h={120} max={84} align="center" box="headline" hiColor={hiColor(s)} /> : null}
      </Stack>
    </Page>
  );
}

// ---------- metaphor: a big emoji, its equation pills, its parts (ep4 slide 3: the car) ----------
export function MetaphorScene({ s, b }: { s: Scene; b: Box }) {
  const { frame } = useSec();
  const { k } = useSpring();
  const parts = (s.nodes ?? []).slice(0, 4);
  const pills = s.chips ?? [];
  const header = headerOf(s, b);
  const ph = 112;
  const cell = (b.w - SP.m) / 2;
  const partRows = Math.ceil(parts.length / 2);
  const rest = pillsH(pills.length, 46) + (pills.length ? SP.l : 0) + (partRows ? SP.l + partRows * ph + (partRows - 1) * SP.s : 0);
  const big = Math.max(160, Math.min(parts.length ? 250 : 320, bodyH(b, !!header, false) - rest - 2 * SP.s));
  const e = k(s.coreAt ?? 0, 11, 0.6);
  const drive = Math.sin(frame / 5) * 5;
  const mk = k(s.markAt, 9, 0.5);
  const rowsOf: number[][] = [];
  for (let i = 0; i < parts.length; i += 2) rowsOf.push(parts.slice(i, i + 2).map((_, j) => i + j));
  return (
    <Page b={b} header={header}>
      <Stack gap={SP.l}>
        <Canvas w={big} h={big}>
          <div style={{ position: "absolute", left: 0, top: drive, transform: `scale(${e})`, opacity: Math.min(1, e * 3) }}>
            <Emo name={s.emoji ?? "light_bulb"} size={big} />
          </div>
          {s.mark && mk > 0.001 ? <Emo name={s.mark} size={big * 0.38} style={{ position: "absolute", left: big * 0.92, top: 10, transform: `scale(${mk}) rotate(12deg)` }} /> : null}
        </Canvas>
        <Pills chips={pills} w={b.w} size={46} box="pill" tone={(i) => (i === 0 ? "navy" : "orange")} />
        {rowsOf.length ? (
          <Stack gap={SP.s}>
            {rowsOf.map((row, r) => (
              <Row key={r} cell={cell}>
                {row.map((i) => (
                  <NodeCard key={i} n={parts[i]} i={i} w={cell} h={ph} k={k(parts[i].at)} sub={false} size={42} />
                ))}
              </Row>
            ))}
          </Stack>
        ) : null}
      </Stack>
    </Page>
  );
}

// ---------- equation: A = B + C, each term on its word, the last coloured ----------
// ep4 slide 2 ("Agent = Model + Harness" over the model and its harness ring).
export function EquationScene({ s, b }: { s: Scene; b: Box }) {
  const { k } = useSpring();
  const terms = s.terms ?? [];
  const hasCore = !!(s.core || s.coreEmoji);
  const header = s.badge ? headerOf(s, b, false) : null;
  const footer = s.sourceTag ? <SourcePill s={s} b={b} /> : null;
  const chipsN = s.chips?.length ?? 0;
  const avail = bodyH(b, !!header, !!footer) - 130 - SP.l - (chipsN ? pillsH(chipsN, 46) + SP.l : 0);
  const d = Math.max(140, Math.min(250, avail - (s.ring ? 2 * RING_PAD + pillH(40) / 2 + 8 : 0)));
  // Long terms: when
  // the equation would not fit one line at 64 px (48 px with a core or chips under it), each term takes its own big line, the operator in
  // front ("= Ây giần săn", "+ Cốt tính tiền"), never under 48 px.
  const op = (i: number) => (i === 0 ? "" : i === 1 ? "= " : "+ ");
  const oneLine = terms.map((x, i) => op(i) + x.text).join(" ");
  // With a core / ring / chips under it the line keeps its place unless it would go under 48 px.
  const stacked = textWidth(oneLine, hasCore || chipsN ? 48 : 64) > b.w;
  const lineH = Math.min(124, Math.floor((avail - (hasCore ? d + SP.l : 0) - (terms.length - 1) * SP.s) / Math.max(1, terms.length)));
  if (stacked)
    return (
      <Page b={b} header={header} footer={footer}>
        <Stack gap={SP.l}>
          <Stack gap={SP.s}>
            {terms.map((x, i) => {
              const e = k(x.at, 12, 0.6);
              const last = i === terms.length - 1 && terms.length > 1;
              return (
                <div key={i} style={{ opacity: Math.min(1, GHOST + e * 3), transform: `scale(${0.94 + 0.06 * e})` }}>
                  <FitText w={b.w} h={Math.max(64, lineH)} max={104} min={48} align="center" box={`equation-${i}`} fitKey={x.text} style={{ width: "auto", maxWidth: b.w, whiteSpace: "nowrap" }}>
                    {i ? <span style={{ color: P.navySoft }}>{op(i)}</span> : null}
                    <span style={{ color: last ? hiColor(s) : P.navy }}>{x.text}</span>
                  </FitText>
                </div>
              );
            })}
          </Stack>
          {hasCore ? <CoreRing s={s} d={d} /> : null}
          <Pills chips={s.chips} w={b.w} size={46} />
        </Stack>
      </Page>
    );
  return (
    <Page b={b} header={header} footer={footer}>
      <Stack gap={SP.l}>
        <FitText w={b.w} h={120} max={84} min={48} align="center" box="equation" fitKey={terms.map((x) => x.text).join("|")} style={{ width: "auto", maxWidth: b.w, whiteSpace: "nowrap" }}>
          {terms.map((x, i) => {
            const e = k(x.at, 12, 0.6);
            const last = i === terms.length - 1 && terms.length > 1;
            return (
              <span key={i} style={{ display: "inline-block", opacity: Math.min(1, GHOST + e * 3), transform: `scale(${0.94 + 0.06 * e})`, color: last ? hiColor(s) : P.navy }}>
                {i === 0 ? "" : i === 1 ? " = " : " + "}
                {x.text}
              </span>
            );
          })}
        </FitText>
        {hasCore ? <CoreRing s={s} d={d} /> : null}
        <Pills chips={s.chips} w={b.w} size={46} />
      </Stack>
    </Page>
  );
}

// ---------- compare: two cards and what links them (ep4 slides 8, 9, 12) ----------
// One row of two equal cells (card + its status pill); the link drawn between the cards; the
// agent emoji, when there is one, centred above.
export function CompareScene({ s, b }: { s: Scene; b: Box }) {
  const { frame } = useSec();
  const { t, k } = useSpring();
  const [l, r] = [(s.nodes ?? [])[0], (s.nodes ?? [])[1]];
  const header = headerOf(s, b);
  const linkW = 120;
  const cw = (b.w - linkW) / 2;
  const ch = 176;
  const card = (n: VNode | undefined, i: number) => {
    if (!n) return null;
    const bad = n.bad && n.subAt !== undefined && t >= n.subAt;
    const shake = bad ? Math.sin(frame * 1.7) * 8 * Math.max(0, 1 - (t - n.subAt!) / 0.8) : 0;
    const glow = n.subAt !== undefined && !n.bad ? ease(t, n.subAt - 0.1, n.subAt + 0.3) : 0;
    return (
      <Stack key={i} gap={SP.m} uniform>
        <div style={{ position: "relative" }}>
          <NodeCard n={{ ...n, color: bad ? "red" : n.color }} i={i} w={cw} h={ch} k={k(n.at)} glow={glow} sub={false} size={44} shake={shake} vertical />
          {bad ? <Emo name="collision" size={120} style={{ position: "absolute", right: -24, top: -72, transform: `scale(${k(n.subAt, 8, 0.4)})` }} /> : null}
        </div>
        {/* The status pill is as wide as its card: the two columns stay even. */}
        {n.sub ? <Pill c={{ text: n.sub, color: n.bad ? "red" : "green", at: n.subAt ?? 0 }} k={k(n.subAt)} size={34} maxW={cw} box={`status-${i}`} fill /> : null}
      </Stack>
    );
  };
  const linkAt = r ? Math.max(l?.at ?? 0, r.at) + 0.2 : 0;
  const lp = ease(t, linkAt - 0.1, linkAt + 0.4);
  const neq = s.link === "≠" || s.link === "!=";
  const between = s.link ? (
    <div style={{ position: "absolute", left: -linkW / 2, top: 0, width: linkW, height: ch }}>
      {!neq ? (
        <>
          <svg width={linkW} height={ch} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
            <Arrow x1={linkW - 8} y1={ch / 2 + 18} x2={8} y2={ch / 2 + 18} p={lp} color={P.orange} width={11} />
          </svg>
          <Slot cx={linkW / 2} cy={ch / 2 - 30} style={{ opacity: lp }}>
            <Pill c={{ text: s.link, color: "orange", at: 0 }} k={1} size={32} maxW={linkW + 40} box="link" />
          </Slot>
        </>
      ) : lp > 0 ? (
        <Slot cx={linkW / 2} cy={ch / 2} style={{ transform: `scale(${k(linkAt)})` }}>
          <Line text="≠" w={linkW} size={110} color={P.red} box="link" />
        </Slot>
      ) : null}
    </div>
  ) : null;
  return (
    <Page b={b} header={header}>
      <Stack gap={SP.l}>
        {s.emoji ? (
          <div style={{ transform: `scale(${k(l?.at ?? 0)}) rotate(${l?.sub && t >= (l.subAt ?? 1e9) ? -8 : 0}deg)` }}>
            <Emo name={s.emoji} size={180} />
          </div>
        ) : null}
        <Row cell={cw} gap={linkW} between={between}>
          {card(l, 0)}
          {card(r, 1)}
        </Row>
        <Pills chips={s.chips} w={b.w} size={42} tone={() => "white"} />
      </Stack>
    </Page>
  );
}

// ---------- number, the lighter look: a big count-up, its unit pill, pills, the source ----------
export function SourcePill({ s, b }: { s: Scene; b: Box }) {
  const { t } = useSec();
  return (
    <div style={{ background: P.pillBg, borderRadius: 999, padding: "4px 22px 6px", opacity: ease(t, 0.6, 1.0) }}>
      <Line text={s.sourceTag} w={b.w - 60} size={34} weight={700} color={P.navySoft} box="source-tag" />
    </div>
  );
}

// The width of one line of bold text at `px` (canvas measure; a char estimate outside a page).
function textWidth(text: string, px: number, weight = 800): number {
  const c = typeof document === "undefined" ? null : document.createElement("canvas").getContext("2d");
  if (!c) return text.length * 0.56 * px;
  c.font = `${weight} ${px}px "${SANS}"`;
  return c.measureText(text).width;
}

// The ink of a string is often not centred in its advance box ("1.500": the "1" has a wide left
// bearing, tabular figures widen it more): shift by half the difference so the ink sits on the
// axis (optical centring, docs/reports/channel-layout-system.md rule 9).
function inkShift(text: string, px: number, weight = 800): number {
  if (typeof document === "undefined") return 0;
  const c = document.createElement("canvas").getContext("2d");
  if (!c) return 0;
  c.font = `${weight} ${px}px "${SANS}"`;
  const m = c.measureText(text);
  const left = m.actualBoundingBoxLeft;
  const right = m.actualBoundingBoxRight;
  // Ink spans [-left, right] from the start; the box spans [0, width].
  const inkMid = (right - left) / 2;
  return Math.round(m.width / 2 - inkMid);
}

export function NumberLight({ s, b, shown, before = false }: { s: Scene; b: Box; shown: string; before?: boolean }) {
  const { k } = useSpring();
  const header = s.badge ? headerOf(s, b, false) : null;
  const footer = s.sourceTag ? <SourcePill s={s} b={b} /> : null;
  const e = k(0.05, 12, 0.6);
  const under: ChipT[] = [...(s.unit ? [{ text: s.unit, color: "navy" as Tone, at: 0.3 }] : []), ...(s.chips ?? []).map((c) => ({ ...c, color: c.color ?? ("white" as Tone) }))];
  return (
    <Page b={b} header={header} footer={footer}>
      <Stack gap={SP.l}>
        <div style={{ transform: `scale(${0.7 + 0.3 * e})`, opacity: Math.min(1, e * 3) }}>
          <BigNumber num={s.num ?? ""} shown={before ? (s.num ?? "") : shown} w={b.w} faint={before} />
        </div>
        {s.label ? <Headline text={s.label} hi={s.hi} words={s.words} w={b.w} h={130} max={50} box="label" align="center" hiColor={hiColor(s)} /> : null}
        <Pills chips={under} w={b.w} size={46} />
      </Stack>
    </Page>
  );
}

// The final number sets the size (so the count-up never moves the layout); the counting digits are
// drawn over it at that size, shifted so the ink is optically centred.
// `faint`: before the count-up starts the final number waits as a ghost, so the scene is not a lone
// "178" while the voice is still on the sentence before it (reviewer ).
function BigNumber({ num, shown, w, faint = false }: { num: string; shown: string; w: number; faint?: boolean }) {
  const ref = React.useRef<HTMLDivElement>(null);
  const [px, setPx] = React.useState(0);
  React.useLayoutEffect(() => {
    const sizer = ref.current?.firstElementChild as HTMLElement | null;
    if (sizer) setPx(parseFloat(sizer.style.fontSize || getComputedStyle(sizer).fontSize));
  });
  const dx = px ? inkShift(num, px) : 0;
  return (
    <div ref={ref} style={{ position: "relative" }}>
      <FitText w={w} h={250} max={230} min={60} color="transparent" align="center" box="number" style={{ width: "auto", maxWidth: w, whiteSpace: "nowrap", transform: `translateX(${dx}px)` }}>
        {num}
      </FitText>
      <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", transform: `translateX(${dx}px)`, opacity: faint ? GHOST : 1 }}>
        <span style={{ fontFamily: SANS, fontWeight: 800, fontSize: px || 230, color: P.orange, lineHeight: 1.18, whiteSpace: "nowrap", textShadow: "0 10px 30px rgba(242,107,29,.25)" }}>{shown}</span>
      </div>
    </div>
  );
}

// ---------- call to action, the reference's close (ep4 slide 17) ----------
export function CtaLight({ s, b }: { s: Scene; b: Box }) {
  const { frame } = useSec();
  const { t, k } = useSpring();
  const header = s.badge ? headerOf(s, b, false) : null;
  const follow = (s.chips ?? []).length ? s.chips! : [{ text: "+ Theo dõi", color: "orange" as Tone, at: Math.max(0, (s.to - s.from) * 0.7) }];
  const size = Math.max(160, Math.min(260, bodyH(b, !!header, false) - 220 - pillsH(follow.length, 58) - 2 * SP.l - 80));
  const bob = Math.sin(frame / 9) * size * 0.025;
  const mk = k(s.markAt, 9, 0.5);
  const wob = s.markAt !== undefined && t >= s.markAt ? Math.sin((t - s.markAt) * 7) * 4 : 0;
  return (
    <Page b={b} header={header}>
      <Stack gap={SP.l}>
        <Canvas w={size} h={size}>
          <div style={{ position: "absolute", left: 0, top: bob, width: size, height: size, transform: `scale(${k(0)}) rotate(${wob}deg)`, transformOrigin: "50% 90%" }}>
            <Emo name={s.emoji ?? "robot"} size={size} />
            {s.mark && mk > 0.001 ? (
              <>
                <Emo name={s.mark} size={size * 0.36} style={{ position: "absolute", left: size * 0.78, top: -size * 0.28, transform: `scale(${mk}) rotate(14deg)` }} />
                <Emo name={s.mark} size={size * 0.26} style={{ position: "absolute", left: -size * 0.08, top: -size * 0.2, transform: `scale(${mk}) rotate(-16deg)` }} />
              </>
            ) : null}
          </div>
        </Canvas>
        <Headline text={s.title ?? s.text} hi={s.hi} words={s.words} w={b.w} h={220} max={80} align="center" box="headline" hiColor={hiColor(s)} />
        <Pills chips={follow} w={b.w} size={58} box="follow" tone={() => "orange"} />
      </Stack>
    </Page>
  );
}

// Words of the main caption line with `hi` coloured (the subtitle card's first line).
export function markHi(text: string, hi: string | undefined): { w: string; hi: boolean }[] {
  const words = text.split(/\s+/).filter(Boolean);
  const h = (hi ?? "").split(/\s+/).filter(Boolean).map(norm);
  const out = words.map((w) => ({ w, hi: false }));
  if (!h.length) return out;
  for (let i = 0; i + h.length <= words.length; i++) {
    if (h.every((x, j) => norm(words[i + j]) === x)) {
      for (let j = 0; j < h.length; j++) out[i + j].hi = true;
      break;
    }
  }
  return out;
}

// The theme (props-driven, `theme: "dark"`; light is the default): the palette objects are
// rewritten before the scenes render, so every component reads one palette and none is forked.
// Fills (pill backgrounds, cards) keep white text at 4.5:1 or better; accents used as text on the
// dark page are the lighter variants.
export type ThemeName = "light" | "dark" | "black";
const DARK_P = {
  navy: "#EEF2FF",
  navySoft: "#A9B4D0",
  orange: "#FF8A4C",
  red: "#FF7A7A",
  green: "#4ADE80",
  grey: "#8A93AB",
  shadow: "0 24px 48px rgba(0,0,0,.55), 0 6px 14px rgba(0,0,0,.35)",
  shadowSoft: "0 10px 22px rgba(0,0,0,.45)",
  surface: "#171C29",
  surfaceSoft: "rgba(30,36,52,0.92)",
  pillBg: "rgba(30,36,52,.92)",
  coreBg: "#2A3350",
  badge: "#2F6FE4",
  illBg: "#3A4565",
  greyBg: "#1F2535",
  paleBg: "#16213F",
  greyLine: "#4A546E",
  hair: "rgba(255,255,255,.12)",
  subBg: "rgba(20,24,36,0.97)",
};
const DARK_TONE: Record<Tone, string> = { navy: "#2A3350", orange: "#C74A09", blue: "#2F6FE4", teal: "#0B7F6C", purple: "#7442E0", pink: "#C23870", red: "#D7302F", green: "#1B8A3A", white: "#1E2433" };
export function applyTheme(name: ThemeName | undefined) {
  // black: the dark palette on a pure black page; the subtitle card a shade off black.
  const dark = name === "dark" || name === "black";
  Object.assign(P, LIGHT_P, dark ? DARK_P : {}, name === "black" ? { subBg: "rgba(16,18,24,0.97)", surface: "#14171F" } : {});
  Object.assign(TONE, LIGHT_TONE, dark ? DARK_TONE : {});
}
