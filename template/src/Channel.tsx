import React, { useLayoutEffect, useState } from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame } from "remotion";
import { applyThemeC, C, ease, FitText, norm, SANS, useFonts, useSec } from "./theme";
import { gridOf } from "./layout";
import { contentBox, CtaScene, DiagramScene, ListScene, MediaScene, NumberScene, PlaceholderScene, QuoteScene, SourceScene, TitleScene, type Box } from "./scenes";
import type { ChannelProps, Safe, Scene, Word } from "./types";
import { applyTheme, CompareScene, EquationScene, GridScene, GHOST, HubScene, LoopScene, markHi, MetaphorScene, P, hiColor } from "./visual";
import { PhoneScene } from "./phone";
import { RouteScene } from "./route";
import { WaterfallScene } from "./waterfall";

// The fade at each scene change, in seconds: the next scene starts on its cut (≤ 0.14 s before its
// first word), the one before fades out over its last FADE.
const FADE = 0.2;

export function Background() {
  const { t } = useSec();
  const blob = (x: number, y: number, r: number, k: number) => (
    <div
      style={{
        position: "absolute",
        left: x - r,
        top: y - r,
        width: 2 * r,
        height: 2 * r,
        borderRadius: "50%",
        background: `radial-gradient(circle, ${C.blob} 0%, rgba(0,0,0,0) 70%)`,
        transform: `translate(${Math.sin(t * 0.3 + k) * 60}px, ${Math.cos(t * 0.25 + k) * 50}px)`,
      }}
    />
  );
  return (
    <AbsoluteFill style={{ background: `linear-gradient(170deg, ${C.bg1} 0%, ${C.bg2} 100%)`, overflow: "hidden" }}>
      {blob(180, 380, 420, 0)}
      {blob(900, 1100, 480, 2)}
      {blob(400, 1700, 380, 4)}
    </AbsoluteFill>
  );
}

function SceneBody({ s, b, width, height, subs }: { s: Scene; b: Box; width: number; height: number; subs: boolean }) {
  if (s.asset && (s.kind === "photo" || s.kind === "shot" || s.scene === "still" || s.scene === "clip")) return <MediaScene s={s} b={b} width={width} height={height} subs={subs} />;
  switch (s.kind) {
    case "hub":
      return <HubScene s={s} b={b} />;
    case "loop":
      return <LoopScene s={s} b={b} />;
    case "grid":
      return <GridScene s={s} b={b} />;
    case "metaphor":
      return <MetaphorScene s={s} b={b} />;
    case "equation":
      return <EquationScene s={s} b={b} />;
    case "compare":
      return <CompareScene s={s} b={b} />;
    case "phone":
      return <PhoneScene s={s} b={b} />;
    case "route":
      return <RouteScene s={s} b={b} />;
    case "waterfall":
      return <WaterfallScene s={s} b={b} />;
    case "list":
      return <ListScene s={s} b={b} />;
    case "number":
      return <NumberScene s={s} b={b} />;
    case "quote":
      return <QuoteScene s={s} b={b} />;
    case "diagram":
      return <DiagramScene s={s} b={b} />;
    case "source":
      return <SourceScene s={s} b={b} />;
    case "cta":
      return <CtaScene s={s} b={b} />;
    case "placeholder":
    case "photo":
    case "shot":
      return <PlaceholderScene s={s} b={b} />;
    default:
      return <TitleScene s={s} b={b} />;
  }
}

function SceneFrame({ s, b, width, height, subs }: { s: Scene; b: Box; width: number; height: number; subs: boolean }) {
  const { t } = useSec();
  const dur = s.to - s.from;
  const out = 1 - ease(t, dur - FADE, dur);
  return (
    <AbsoluteFill style={{ opacity: s.index === 0 ? 1 : Math.min(1, out) }}>
      <SceneBody s={s} b={b} width={width} height={height} subs={subs} />
    </AbsoluteFill>
  );
}

// The words said around now, a short phrase at a time; the word being said is orange.
function chunks(words: Word[], max = 5): Word[][] {
  const out: Word[][] = [];
  let cur: Word[] = [];
  for (const w of words) {
    cur.push(w);
    if (cur.length >= max || /[.,!?;:…]$/.test(w.text)) {
      out.push(cur);
      cur = [];
    }
  }
  if (cur.length) out.push(cur);
  return out;
}

// When a scene's caption should light up, seconds from the scene's start: once at least half of
// its words have been said (so "Harness = cả chiếc xe" waits for "cả chiếc xe", not the first
// "harness" of "Câu trả lời: harness", reviewer ); before that it waits as a ghost. 0 when
// the caption shares no word with the line.
export function captionAt(caption: string, words: Word[]): number {
  const mine = new Set(caption.split(/\s+/).map(norm).filter((w) => /[\p{L}\p{N}]/u.test(w)));
  if (!mine.size) return 0;
  const said = new Set<string>();
  for (const w of words) {
    const n = norm(w.text);
    if (!mine.has(n)) continue;
    said.add(n);
    if (said.size * 2 >= mine.size) return w.t;
  }
  return 0;
}

// The subtitle card (ep4 kitA.tsx Cap): the scene's main line (`caption`, `hi` coloured) in bold,
// a hairline, then the words being said a phrase at a time, the word being said orange, the ones
// said navy, the ones to come grey. Without a caption the spoken line is the card's only, larger, line.
// : a phrase never runs across a scene change (the next line's first words no longer show
// under this one), and the words still to come are hidden (their place kept, so nothing shifts)
// unless `lookahead` shows them grey.
export function Subtitles({ scenes, safe, width, height, lookahead = false }: { scenes: Scene[]; safe: Safe; width: number; height: number; lookahead?: boolean }) {
  const { t } = useSec();
  const groups = scenes.flatMap((s) => chunks(s.words.map((w) => ({ ...w, t: w.t + s.from }))));
  let g = groups.findIndex((c) => t >= c[0].t - 0.05 && t < c[c.length - 1].t + c[c.length - 1].d + 0.35);
  if (g < 0) {
    // In a pause: the last phrase stays until the next one starts.
    const past = groups.filter((c) => c[0].t - 0.05 <= t);
    g = past.length ? groups.indexOf(past[past.length - 1]) : -1;
  }
  const scene = scenes.find((s) => t >= s.from && t < s.to) ?? scenes[scenes.length - 1];
  const caption = scene?.caption;
  if (g < 0 && !caption) return null;
  const words = g >= 0 ? groups[g] : [];
  // The card is a slot of the grid: the column's x and width, a fixed height.
  const { x, y, w, h } = gridOf(safe, width, height, true).sub;
  const capH = caption ? 78 : 0;
  const lineH = caption ? 62 : 92;
  const capAt = scene && caption ? scene.from + captionAt(caption, scene.words) : (scene?.from ?? 0);
  const k = scene ? ease(t, capAt - 0.05, capAt + 0.3) : 1;
  return (
    <div data-layout="subcard" style={{ position: "absolute", left: x, top: y, width: w, height: h, background: P.subBg, border: `2px solid ${P.hair}`, borderRadius: 36, boxShadow: P.shadow, padding: "16px 28px", boxSizing: "border-box", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
      {caption ? (
        <>
          <div style={{ height: capH, display: "flex", alignItems: "center", opacity: GHOST + (1 - GHOST) * k, transform: `translateY(${(1 - k) * 8}px)` }}>
            <FitText w={w - 56} h={capH - 6} max={56} min={34} weight={800} align="center" box="caption" fitKey={caption} style={{ width: "auto", maxWidth: w - 56, whiteSpace: "nowrap" }}>
              {markHi(caption, scene.hi).map((p, i) => (
                <React.Fragment key={i}>
                  <span style={{ color: p.hi ? hiColor(scene) : P.navy }}>{p.w}</span>{" "}
                </React.Fragment>
              ))}
            </FitText>
          </div>
          <div style={{ width: w - 120, height: 3, borderRadius: 2, background: P.hair, margin: "6px 0 8px" }} />
        </>
      ) : null}
      {scene?.illustration ? (
        // "minh họa" / "giả lập": a made-up example, always at the same place (the card's top right).
        <div style={{ position: "absolute", right: 28, top: -24, height: 44, padding: "0 18px", borderRadius: 999, background: P.illBg, display: "flex", alignItems: "center", boxShadow: P.shadowSoft }}>
          <FitText w={460} h={40} max={28} min={28} weight={800} color="#fff" box="illustration" style={{ width: "auto", whiteSpace: "nowrap" }}>
            {scene.illustration.toLocaleUpperCase("vi")}
          </FitText>
        </div>
      ) : null}
      <div style={{ height: lineH, display: "flex", alignItems: "center" }}>
        {words.length ? (
          <FitText w={w - 56} h={lineH - 4} max={caption ? 44 : 52} min={30} weight={700} align="center" box="subtitle" fitKey={words.map((x) => x.text).join(" ")} style={{ width: "auto", maxWidth: w - 56, whiteSpace: "nowrap" }}>
            {words.map((wd, i) => {
              const said = t >= wd.t - 0.03;
              const now = said && t < wd.t + Math.max(wd.d, 0.12);
              return (
                <React.Fragment key={i}>
                  <span style={{ color: now ? C.orange : said ? P.navy : lookahead ? P.grey : "transparent" }}>{wd.text}</span>{" "}
                </React.Fragment>
              );
            })}
          </FitText>
        ) : null}
      </div>
    </div>
  );
}

// ---------- frame check: the TikTok / Reels UI over the frame, the safe box, every text box ----------
export interface CheckBox {
  box: string;
  x: number;
  y: number;
  w: number;
  h: number;
  layout?: boolean;
  // The text's font size in px.
  px?: number;
}

type R = { x: number; y: number; w: number; h: number };
const r1 = (v: number) => Math.round(v * 10) / 10;
function rectOf(el: Element): R {
  const r = el.getBoundingClientRect();
  return { x: r1(r.left), y: r1(r.top), w: r1(r.width), h: r1(r.height) };
}
// A group's item: its wrapper (the layout box, never moved by motion); a point wrapper (orbit) is
// measured by what it centres.
function itemRect(el: Element): R {
  const r = rectOf(el);
  return r.w < 1 && el.firstElementChild ? rectOf(el.firstElementChild) : r;
}

// The layout the frame check tests: the grid (axis, column, free area, subtitle card),
// every page's body block and the free area it is centred in, every stack / row / orbit with its
// items.
function layoutData(width: number, height: number, safe: Safe) {
  const grid = gridOf(safe, width, height, true);
  const blocks = Array.from(document.querySelectorAll('[data-layout="block"]')).map((el) => ({ block: rectOf(el), free: rectOf(el.parentElement!) }));
  const groups = Array.from(document.querySelectorAll('[data-layout="stack"],[data-layout="row"],[data-layout="orbit"]')).map((el) => ({
    type: el.getAttribute("data-layout"),
    uniform: el.getAttribute("data-uniform") === "1",
    r: el.hasAttribute("data-r") ? Number(el.getAttribute("data-r")) : undefined,
    rect: rectOf(el),
    items: Array.from(el.children).filter((c) => c.hasAttribute("data-item")).map(itemRect),
  }));
  const sub = document.querySelector('[data-layout="subcard"]');
  return { axis: grid.axis, column: { x: grid.free.x, w: grid.free.w }, subcard: sub ? rectOf(sub) : null, blocks, groups };
}

function textRect(el: Element): DOMRect {
  // The glyphs themselves, so text that overflows its box is caught.
  const r = document.createRange();
  r.selectNodeContents(el);
  const a = r.getBoundingClientRect();
  const b = el.getBoundingClientRect();
  return a.width > 0 ? a : b;
}

function Probe({ safe, width, height }: { safe: Safe; width: number; height: number }) {
  const frame = useCurrentFrame();
  const [boxes, setBoxes] = useState<CheckBox[]>([]);
  useLayoutEffect(() => {
    const found: CheckBox[] = [];
    document.querySelectorAll("[data-box]").forEach((el) => {
      const r = textRect(el);
      if (r.width < 1 || r.height < 1) return;
      // Invisible text (not said yet) still counts: it will be there in a moment. `layout`: the
      // text sits inside a layout primitive, not at a scene's own x / y.
      found.push({ box: el.getAttribute("data-box") ?? "?", x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height), layout: !!el.parentElement?.closest("[data-layout]"), px: Math.round(parseFloat(getComputedStyle(el).fontSize) || 0) });
    });
    console.log(`SHORTSMITH_BOXES ${JSON.stringify({ frame, width, height, safe, boxes: found, layout: layoutData(width, height, safe) })}`);
    setBoxes(found);
  }, [frame]);
  const inside = (b: CheckBox) => b.x >= safe.left && b.y >= safe.top && b.x + b.w <= width - safe.right && b.y + b.h <= height - safe.bottom;
  return (
    <>
      {boxes.map((b, i) => (
        <div key={i} style={{ position: "absolute", left: b.x, top: b.y, width: b.w, height: b.h, border: `3px solid ${inside(b) ? "#00B8D9" : "#FF0033"}`, boxSizing: "border-box" }} />
      ))}
    </>
  );
}

export function UiMock({ safe, width, height }: { safe: Safe; width: number; height: number }) {
  const shade = "rgba(0,0,0,0.38)";
  const label = (text: string, style: React.CSSProperties) => <div style={{ position: "absolute", fontFamily: SANS, fontWeight: 700, color: "#fff", ...style }}>{text}</div>;
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 0, top: 0, width, height: safe.top, background: shade }} />
      {label("Đang theo dõi   |   Dành cho bạn        🔍", { left: 150, top: 120, fontSize: 40 })}
      <div style={{ position: "absolute", left: width - safe.right, top: safe.top, width: safe.right, height: height - safe.top - safe.bottom, background: shade }} />
      {["♥ 12K", "💬 340", "🔖 1K", "↗ 98"].map((s, i) => label(s, { left: width - safe.right + 14, top: 820 + i * 150, fontSize: 34 }))}
      <div style={{ position: "absolute", left: 0, top: height - safe.bottom, width, height: safe.bottom, background: shade }} />
      {label("@yourhandle · shortsmith", { left: 40, top: height - safe.bottom + 40, fontSize: 38 })}
      {label("Chú thích bài đăng… #caption #hashtags", { left: 40, top: height - safe.bottom + 100, fontSize: 34, fontWeight: 500 })}
      {label("♫ âm thanh gốc", { left: 40, top: height - safe.bottom + 170, fontSize: 30, fontWeight: 500 })}
      {label("Tìm kiếm · Quảng bá", { left: 40, top: height - 110, fontSize: 30, fontWeight: 500 })}
      <div style={{ position: "absolute", left: safe.left, top: safe.top, width: width - safe.left - safe.right, height: height - safe.top - safe.bottom, border: "4px dashed #00E676", boxSizing: "border-box" }} />
    </AbsoluteFill>
  );
}

export const Channel: React.FC<ChannelProps> = (p) => {
  applyThemeC(p.theme);
  applyTheme(p.theme);
  const fonts = useFonts();
  const subs = p.subtitles !== false;
  const b = contentBox(p.safe, p.width, p.height, subs);
  if (!fonts) return <Background />;
  return (
    <AbsoluteFill style={{ fontFamily: SANS }}>
      <Background />
      {p.scenes.map((s) => (
        <Sequence key={s.index} from={Math.round(s.from * p.fps)} durationInFrames={Math.max(1, Math.round((s.to - s.from) * p.fps))} layout="none">
          <SceneFrame s={s} b={b} width={p.width} height={p.height} subs={subs} />
        </Sequence>
      ))}
      {subs ? <Subtitles scenes={p.scenes} safe={p.safe} width={p.width} height={p.height} lookahead={p.lookahead === true} /> : null}
      {p.audio ? <Audio src={staticFile(p.audio)} /> : null}
      {p.check ? <UiMock safe={p.safe} width={p.width} height={p.height} /> : null}
      {p.check ? <Probe safe={p.safe} width={p.width} height={p.height} /> : null}
    </AbsoluteFill>
  );
};
