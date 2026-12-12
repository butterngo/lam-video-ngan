import React from "react";
import { AbsoluteFill, Freeze, Img, interpolate, OffthreadVideo, staticFile } from "remotion";
import { gridOf, HEADER_H, Orbit, Page, SP, Slot, Stack, bodyH, type Box } from "./layout";
import { ACCENTS, C, ease, FitText, Icon, norm, SANS, SERIF, useEnter, useSec } from "./theme";
import type { Item, Safe, Scene, Word } from "./types";
import { clipTime } from "./clipfit";
import { CtaLight, GHOST, headerOf, NumberLight, Pills, pillsH, SourcePill } from "./visual";

// The text scene kinds, on the channel grid: a header slot, the body
// block centred in the free area, cards in the flow at the column's width.
export type { Box };

// The free area of the channel grid (the column from the top margin to the subtitle card).
export function contentBox(safe: Safe, width: number, height: number, subtitles: boolean): Box {
  return gridOf(safe, width, height, subtitles).free;
}

// When each shown word appears: on the spoken word it matches, else just after the one before.
export function cueWords(shown: string[], spoken: Word[], step = 0.12): number[] {
  let k = 0;
  let last = -step;
  return shown.map((w) => {
    const n = norm(w);
    for (let j = k; j < spoken.length && n; j++) {
      if (norm(spoken[j].text) === n) {
        k = j + 1;
        last = spoken[j].t;
        return last;
      }
    }
    last += step;
    return Math.max(0, last);
  });
}

// The words of `text` with the ones of `hi` (consecutive, case-insensitive) marked.
function marked(text: string, hi?: string): { w: string; hi: boolean }[] {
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

function Underline({ at, color }: { at: number; color: string }) {
  const { t } = useSec();
  const p = ease(t, at + 0.1, at + 0.45);
  return (
    <svg viewBox="0 0 100 10" preserveAspectRatio="none" style={{ position: "absolute", left: 0, right: 0, bottom: "-0.02em", width: "100%", height: "0.16em", overflow: "visible" }}>
      <path d="M1 6 Q 50 2 99 6" stroke={color} strokeWidth={6} fill="none" strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

// A headline whose words come in as they are said; `hi` words orange and underlined.
export function Headline({ text, hi, words, w, h, max, align = "left", box, family = SANS, hiColor = C.orange }: { text: string; hi?: string; words: Word[]; w: number; h: number; max: number; align?: "left" | "center"; box: string; family?: string; hiColor?: string }) {
  const { t } = useSec();
  const parts = marked(text, hi);
  const at = cueWords(
    parts.map((p) => p.w),
    words,
  );
  return (
    <FitText w={w} h={h} max={max} min={30} align={align} box={box} family={family} fitKey={text}>
      {parts.map((p, i) => {
        const o = ease(t, at[i] - 0.05, at[i] + 0.15);
        return (
          <React.Fragment key={i}>
            <span style={{ display: "inline-block", position: "relative", opacity: GHOST + (1 - GHOST) * o, transform: `translateY(${(1 - o) * 0.08}em)`, color: p.hi ? hiColor : undefined }}>
              {p.w}
              {p.hi ? <Underline at={at[i]} color={hiColor} /> : null}
            </span>{" "}
          </React.Fragment>
        );
      })}
    </FitText>
  );
}


// The dark kicker pill of the text kinds, for the header slot.
export function Kicker({ text, w, at = 0 }: { text: string; w: number; at?: number }) {
  const e = useEnter(at);
  return (
    <div style={{ background: C.ink, borderRadius: 999, padding: "10px 26px", opacity: e, transform: `translateY(${(1 - e) * 20}px)` }}>
      <FitText w={w - 52} h={56} max={40} min={18} weight={700} color="#fff" box="kicker" style={{ width: "auto", maxWidth: w - 52, whiteSpace: "nowrap" }}>
        {text}
      </FitText>
    </div>
  );
}

// A bordered white card in the flow (the  look), w × h, entering on `at`.
function Card({ children, w, h, color = C.ink, at, style }: { children: React.ReactNode; w: number; h?: number; color?: string; at: number; style?: React.CSSProperties }) {
  const e = useEnter(at, 12);
  return (
    <div
      style={{
        position: "relative",
        width: w,
        height: h,
        background: C.paper,
        border: `5px solid ${color}`,
        borderRadius: 26,
        boxShadow: C.shadow,
        opacity: Math.min(1, e * 1.5),
        transform: `translateY(${(1 - e) * 40}px) scale(${0.92 + 0.08 * e})`,
        boxSizing: "border-box",
        flex: "none",
        ...style,
      }}
    >
      {children}
    </div>
  );
}

const kicker = (s: Scene, b: Box) => (s.kicker ? <Kicker text={s.kicker} w={b.w} /> : null);

// ---------- title ----------
export function TitleScene({ s, b }: { s: Scene; b: Box }) {
  return (
    <Page b={b} header={kicker(s, b)}>
      <Headline text={s.title ?? s.text} hi={s.hi} words={s.words} w={b.w} h={bodyH(b, !!s.kicker, false) - 40} max={112} box="headline" align="center" />
    </Page>
  );
}

// ---------- list ----------
function ListRow({ item, i, w, h }: { item: Item; i: number; w: number; h: number }) {
  const color = ACCENTS[i % ACCENTS.length];
  const { t } = useSec();
  const tick = ease(t, item.at + 0.15, item.at + 0.45);
  return (
    <Card w={w} h={h} color={color} at={item.at} style={{ display: "flex", alignItems: "center", gap: SP.m, padding: `0 ${SP.l}px` }}>
      <div style={{ width: 88, height: 88, borderRadius: 22, background: `${color}1A`, display: "flex", alignItems: "center", justifyContent: "center", flex: "none" }}>
        <Icon name={item.icon} size={56} color={color} stroke={2.2} />
      </div>
      <FitText w={w - 88 - 2 * SP.m - 2 * SP.l - 54 - 10} h={h - 24} max={54} min={24} weight={700} box={`item-${i}`}>
        {item.text}
      </FitText>
      <svg width={54} height={54} viewBox="0 0 24 24" style={{ flex: "none", marginLeft: "auto" }}>
        <circle cx={12} cy={12} r={10} fill={color} opacity={tick} />
        <path d="M7 12.5l3.2 3.2L17 9" stroke="#fff" strokeWidth={2.6} fill="none" strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - tick} />
      </svg>
    </Card>
  );
}

export function ListScene({ s, b }: { s: Scene; b: Box }) {
  const items = s.items ?? [];
  const headH = 200;
  const gap = SP.m;
  const rowH = Math.min(144, (bodyH(b, false, false) - headH - SP.l - gap * (items.length - 1)) / Math.max(1, items.length));
  return (
    <Page b={b}>
      <Stack gap={SP.l}>
        <Headline text={s.title ?? s.text} hi={s.hi} words={s.words} w={b.w} h={headH} max={84} box="headline" align="center" />
        <Stack gap={gap}>
          {items.map((it, i) => (
            <ListRow key={i} item={it} i={i} w={b.w} h={rowH} />
          ))}
        </Stack>
      </Stack>
    </Page>
  );
}

// ---------- number ----------
// "1.500" → 1 500 shown with the dot again; "~5", "30/100", "56%" keep their prefix and suffix.
export function parseNum(num: string): { pre: string; value: number; post: string; dot: boolean; decimals: number } | null {
  const m = /^(\D*?)(\d{1,3}(?:[.,\s]\d{3})+|\d+(?:[.,]\d+)?)(.*)$/.exec(num.trim());
  if (!m) return null;
  const raw = m[2];
  const grouped = /^\d{1,3}([.,\s]\d{3})+$/.test(raw);
  const value = grouped ? Number(raw.replace(/[.,\s]/g, "")) : Number(raw.replace(",", "."));
  const decimals = grouped ? 0 : (raw.split(/[.,]/)[1]?.length ?? 0);
  return { pre: m[1], value, post: m[3], dot: grouped, decimals };
}

const fmt = (v: number, p: NonNullable<ReturnType<typeof parseNum>>) => {
  const n = p.decimals ? v.toFixed(p.decimals).replace(".", ",") : String(Math.round(v));
  return p.dot ? n.replace(/\B(?=(\d{3})+(?!\d))/g, ".") : n;
};


// A short unit is part of the number ("67%"), not a pill
// under it; a longer one ("tiếng", "nghìn đ") stays a pill.
export const inlineUnit = (unit: string | undefined) => !!unit && /^(%|‰|°|°C|k|K|đ|₫|x|×|\+)$/.test(unit.trim());

export function NumberScene({ s: s0, b }: { s: Scene; b: Box }) {
  const s: Scene = inlineUnit(s0.unit) && s0.num ? { ...s0, num: `${s0.num}${s0.unit!.trim()}`, unit: undefined } : s0;
  const { t } = useSec();
  const parsed = s.num ? parseNum(s.num) : null;
  const end = Math.max(0.9, s.numberAt ?? 1.1);
  // The count-up runs over the last 0.9 s before the number is said, not from the scene's start.
  const start = Math.max(0.15, end - 0.9);
  const p = ease(t, start, end);
  const shown = parsed ? `${parsed.pre}${fmt(parsed.value * p, parsed)}${parsed.post}` : (s.num ?? "");
  // : the reference's lighter look (no bordered card); the kicker becomes the top pill.
  if (s.light !== false) return <NumberLight s={s.kicker && !s.badge ? { ...s, badge: { text: s.kicker, color: "white", at: 0 } } : s} b={b} shown={shown} before={t < start} />;
  const footer = s.sourceTag ? <SourcePill s={s} b={b} /> : null;
  const cardH = Math.min(520, bodyH(b, !!s.kicker, !!footer) - 150 - SP.l);
  return (
    <Page b={b} header={kicker(s, b)} footer={footer}>
      <Stack gap={SP.l}>
        <Card w={b.w} h={cardH} color={C.orange} at={0} style={{ padding: "30px 40px", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center" }}>
          {/* The final number sets the size, so the count-up never changes the layout. */}
          <div style={{ position: "relative" }}>
            <FitText w={b.w - 90} h={cardH * 0.52} max={230} min={40} weight={800} color={C.orange} align="center" box="number" style={{ fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>
              <span style={{ visibility: "hidden" }}>{s.num}</span>
            </FitText>
            <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <NumberOverlay text={shown} />
            </div>
          </div>
          {s.unit ? (
            <FitText w={b.w - 90} h={cardH * 0.28} max={80} min={28} weight={800} align="center" box="unit">
              {s.unit}
            </FitText>
          ) : null}
        </Card>
        <Headline text={s.label ?? s.text} hi={s.hi} words={s.words} w={b.w} h={150} max={56} box="label" align="center" />
      </Stack>
    </Page>
  );
}

// The counting digits drawn over the hidden final number, at the size FitText found for it.
function NumberOverlay({ text }: { text: string }) {
  const ref = React.useRef<HTMLSpanElement>(null);
  React.useLayoutEffect(() => {
    const el = ref.current;
    const sizer = el?.parentElement?.previousElementSibling as HTMLElement | null;
    if (el && sizer) el.style.fontSize = sizer.style.fontSize || getComputedStyle(sizer).fontSize;
  });
  return (
    <span ref={ref} style={{ fontFamily: SANS, fontWeight: 800, color: C.orange, lineHeight: 1.18, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>
      {text}
    </span>
  );
}

// ---------- quote ----------
export function QuoteScene({ s, b }: { s: Scene; b: Box }) {
  const cardH = Math.min(700, bodyH(b, !!s.kicker, false) - 40);
  const e = useEnter(0.1);
  return (
    <Page b={b} header={kicker(s, b)}>
      <Card w={b.w} h={cardH} color={C.orange} at={0} style={{ padding: "70px 44px 40px", display: "flex", flexDirection: "column", justifyContent: "center" }}>
        <div style={{ position: "absolute", left: 30, top: -20, fontFamily: SERIF, fontWeight: 800, fontSize: 200, lineHeight: 1, color: C.orange, opacity: e, transform: `scale(${0.6 + 0.4 * e})`, transformOrigin: "left top" }}>“</div>
        <Headline text={s.quote ?? s.text} hi={s.hi} words={s.words} w={b.w - 98} h={cardH - (s.by ? 210 : 120)} max={84} box="quote" family={SERIF} />
        {s.by ? (
          <div style={{ marginTop: SP.m }}>
            <FitText w={b.w - 98} h={60} max={38} min={20} weight={700} color={C.orange} box="by">
              {`— ${s.by}${s.label ? `, ${s.label}` : ""}`}
            </FitText>
          </div>
        ) : null}
      </Card>
    </Page>
  );
}

// ---------- diagram: a centre node and its parts around a turning loop ----------
export function DiagramScene({ s, b }: { s: Scene; b: Box }) {
  const { t } = useSec();
  const items = s.items ?? [];
  const headH = 180;
  const nw = 240;
  const nh = 112;
  const avail = bodyH(b, false, false) - headH - SP.l;
  const r = Math.max(120, Math.min((b.w - nw) / 2, (avail - nh) / 2));
  const W = b.w;
  const H = 2 * r + nh;
  const core = useEnter(0.05);
  const spin = (t * 18) % 360;
  return (
    <Page b={b}>
      <Stack gap={SP.l}>
        <Headline text={s.title ?? s.text} hi={s.hi} words={s.words} w={b.w} h={headH} max={80} box="headline" align="center" />
        <Orbit
          w={W}
          h={H}
          r={r}
          under={
            <>
              <svg width={W} height={H} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
                <circle cx={W / 2} cy={H / 2} r={r} stroke={C.orange} strokeWidth={6} strokeDasharray="18 16" fill="none" transform={`rotate(${spin} ${W / 2} ${H / 2})`} opacity={core} />
              </svg>
              <Slot cx={W / 2} cy={H / 2}>
                <div style={{ width: 160, height: 160, borderRadius: "50%", background: C.ink, display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${core})` }}>
                  <FitText w={128} h={100} max={48} min={20} weight={800} color="#fff" align="center" box="diagram-core">
                    {s.label ?? s.kicker ?? "AI"}
                  </FitText>
                </div>
              </Slot>
            </>
          }
        >
          {items.map((it, i) => {
            const color = ACCENTS[i % ACCENTS.length];
            return (
              <Card key={i} w={nw} h={nh} color={color} at={it.at} style={{ display: "flex", alignItems: "center", gap: 14, padding: "0 18px" }}>
                <Icon name={it.icon} size={46} color={color} />
                <FitText w={nw - 46 - 14 - 46} h={nh - 20} max={40} min={18} weight={700} box={`node-${i}`}>
                  {it.text}
                </FitText>
              </Card>
            );
          })}
        </Orbit>
      </Stack>
    </Page>
  );
}

// ---------- source card ----------
export function SourceScene({ s, b }: { s: Scene; b: Box }) {
  const cardH = Math.min(720, bodyH(b, false, false) - 80);
  const badge = useEnter(0.4);
  return (
    <Page b={b}>
      <Card w={b.w} h={cardH} color={C.ink} at={0} style={{ overflow: "visible" }}>
        <div style={{ background: C.ink, padding: "26px 36px", borderRadius: "20px 20px 0 0" }}>
          <FitText w={b.w - 82 - 200} h={70} max={50} min={22} weight={800} color="#fff" box="outlet">
            {s.outlet ?? ""}
          </FitText>
        </div>
        {s.date ? (
          <div style={{ position: "absolute", right: 24, top: -26, background: C.orange, color: "#fff", borderRadius: 12, padding: "8px 18px", transform: `rotate(${4 * badge}deg) scale(${badge})` }}>
            <FitText w={200} h={50} max={34} min={18} weight={800} color="#fff" box="date" style={{ width: "auto", whiteSpace: "nowrap" }}>
              {s.date}
            </FitText>
          </div>
        ) : null}
        <div style={{ padding: "34px 36px" }}>
          <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 30, letterSpacing: 4, color: C.orange, marginBottom: 16 }}>NGUỒN</div>
          <Headline text={s.title ?? s.text} hi={s.hi} words={s.words} w={b.w - 82} h={cardH * 0.42} max={66} box="source-title" family={SERIF} />
          {s.quote ? (
            <div style={{ marginTop: 24, borderLeft: `6px solid ${C.orange}`, paddingLeft: 22 }}>
              <FitText w={b.w - 82 - 28} h={cardH * 0.22} max={40} min={20} weight={600} color={C.ink2} box="source-quote">
                {`“${s.quote}”`}
              </FitText>
            </div>
          ) : null}
        </div>
      </Card>
    </Page>
  );
}

// ---------- call to action ----------
export function CtaScene({ s, b }: { s: Scene; b: Box }) {
  const { t } = useSec();
  // : the reference's close (an emoji, the question, the follow pill).
  if (s.light !== false) return <CtaLight s={s} b={b} />;
  const e = useEnter(0.05, 10);
  const pulse = 1 + 0.06 * Math.sin(t * 5);
  return (
    <Page b={b}>
      <Stack gap={SP.xl}>
        <div style={{ width: 220, height: 220, borderRadius: "50%", background: C.orange, display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${e * pulse})`, boxShadow: "0 0 0 18px rgba(242,107,29,0.18)" }}>
          <Icon name="share-2" size={110} color="#fff" stroke={2.2} />
        </div>
        <Headline text={s.title ?? s.text} hi={s.hi} words={s.words} w={b.w} h={bodyH(b, false, false) - 220 - 70 - 2 * SP.xl} max={92} align="center" box="headline" />
        <div style={{ opacity: ease(t, 0.6, 1.0) }}>
          <FitText w={b.w} h={70} max={44} min={22} weight={800} color={C.orange} align="center" box="cta-sub">
            {s.sub ?? "Theo dõi để xem tập sau"}
          </FitText>
        </div>
      </Stack>
    </Page>
  );
}

// ---------- a picture or a clip full frame (photo, shot, still/clip with an asset) ----------
// A still picture fills the 9:16 frame (cover crop, centre) and moves by its motion: a
// slow Ken Burns zoom (the default) or none. A clip plays from its start; longer than its scene, the
// scene's end trims it; shorter, it fills the scene by its `fit` (, clipfit.ts: slowed, looped
// or ping-ponged, never a frozen last frame unless fit is hold). The text stays on top, inside the safe box.
// A generated still or clip scene (scene still / clip, ) with the subtitle card on: the
// card already carries the line (and its caption), so no text card is stacked above it; the badge
// (or an explicit title) sits in the header slot and the chips at the bottom of the free area.
// A photo / shot frame, or any media scene without subtitles, keeps its caption card.
export function MediaScene({ s, b, width, height, subs = true }: { s: Scene; b: Box; width: number; height: number; subs?: boolean }) {
  const { t, fps } = useSec();
  const dur = Math.max(0.5, s.to - s.from);
  const a = s.asset!;
  const still = a.type === "image";
  const zoom = still && s.motion !== "none" ? interpolate(t, [0, dur], [1.0, 1.12], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : 1;
  // The clip's last usable time, snapped to the render's frame grid so a ping-pong turns on a frame
  // and no two frames in a row show the same source frame.
  const last = a.durationSec ? Math.max(0, Math.floor((a.durationSec - 0.02) * fps)) : null;
  const video = <OffthreadVideo src={staticFile(a.src)} muted style={{ width, height, objectFit: "cover" }} />;
  // Fractional frames: a slowed clip samples its own time exactly, not rounded to 1/30 s (which
  // repeated frames); OffthreadVideo picks the source frame at that time.
  const srcFrame = last !== null ? Math.min(last, clipTime(t, dur, a.durationSec!, last / fps, s.fit) * fps) : null;
  return (
    <>
      <AbsoluteFill style={{ overflow: "hidden" }}>
        {a.type === "video" ? (
          srcFrame !== null ? <Freeze frame={srcFrame}>{video}</Freeze> : video
        ) : (
          <Img src={staticFile(a.src)} style={{ width, height, objectFit: "cover", transform: `scale(${zoom})` }} />
        )}
        <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(20,16,30,0.25) 0%, rgba(20,16,30,0) 35%, rgba(20,16,30,0) 55%, rgba(20,16,30,0.55) 100%)" }} />
      </AbsoluteFill>
      {subs && (s.scene === "still" || s.scene === "clip") ? (
        <>
          {s.badge || s.title ? <Page b={{ ...b, h: HEADER_H }}>{headerOf(s, { ...b, h: HEADER_H })}</Page> : null}
          {s.chips?.length ? (
            <Page b={{ ...b, y: b.y + b.h - pillsH(s.chips.length, 44), h: pillsH(s.chips.length, 44) }}>
              <Pills chips={s.chips} w={b.w} size={44} tone={() => "white"} />
            </Page>
          ) : null}
        </>
      ) : (
        <Page b={{ ...b, y: b.y + b.h - 210, h: 210 }}>
          <Card w={b.w} h={210} at={0.1} color={C.orange} style={{ padding: "20px 30px", display: "flex", alignItems: "center" }}>
            <Headline text={s.title ?? s.text} hi={s.hi} words={s.words} w={b.w - 70} h={160} max={64} box="media-caption" />
          </Card>
        </Page>
      )}
    </>
  );
}

// ---------- placeholder: a scene kind not built yet, or an asset that is missing ----------
const SCENE_ICON: Record<string, string> = { still: "image", clip: "film", talking: "user-round", "3d": "box", hero: "sparkles", slide: "type" };
const SCENE_NAME: Record<string, string> = { still: "ẢNH", clip: "CLIP", talking: "NHÂN VẬT NÓI", "3d": "CẢNH 3D", hero: "CẢNH CHÍNH", slide: "SLIDE" };

export function PlaceholderScene({ s, b }: { s: Scene; b: Box }) {
  const { t } = useSec();
  const e = useEnter(0);
  const dash = (t * 40) % 40;
  const cardH = Math.min(820, bodyH(b, false, false) - 40);
  return (
    <Page b={b}>
      <div style={{ position: "relative", width: b.w, height: cardH, opacity: e }}>
        <svg width={b.w} height={cardH} style={{ position: "absolute", inset: 0 }}>
          <rect x={4} y={4} width={b.w - 8} height={cardH - 8} rx={30} fill="rgba(255,255,255,0.7)" stroke={C.ink2} strokeWidth={5} strokeDasharray="22 18" strokeDashoffset={dash} />
        </svg>
        <div style={{ position: "absolute", inset: 0, padding: "60px 46px", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 30 }}>
          <Stack gap={SP.l}>
            <div style={{ width: 170, height: 170, borderRadius: 40, background: `${C.ink}12`, display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${0.8 + 0.2 * e})` }}>
              <Icon name={SCENE_ICON[s.scene] ?? "sparkles"} size={100} color={C.ink2} />
            </div>
            <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 34, letterSpacing: 5, color: C.orange }}>{SCENE_NAME[s.scene] ?? "CẢNH"}</div>
            <Headline text={s.title ?? s.text} hi={s.hi} words={s.words} w={b.w - 92} h={cardH - 420} max={72} align="center" box="placeholder-text" />
            {s.placeholder ? (
              <FitText w={b.w - 92} h={70} max={30} min={18} weight={600} color={C.ink2} align="center" box="placeholder-note">
                {s.placeholder}
              </FitText>
            ) : null}
          </Stack>
        </div>
      </div>
    </Page>
  );
}
