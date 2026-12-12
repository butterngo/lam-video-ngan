import React from "react";
import { Canvas, Page, SP, Stack, type Box } from "./layout";
import { Emo, ghost, hiColor, P, Pill, pillH, Pills, pillsH, toneOf, useSpring } from "./visual";
import { Headline } from "./scenes";
import { FitText, MIN_TEXT, SANS, useSec } from "./theme";
import type { PhoneMsg, Scene, Tone } from "./types";

// The phone kind (bot-handoff draft): one chat on a phone mock inside the layout column. Bubbles
// left (the machine / the shop) and right (the customer) pop in on their word, a card, centred
// pills, a pinned button, a stamp. Every part keeps its place before its word as a faint ghost
// (the layout never moves), text is never below 28 px, and every text box is named for the frame
// check. Data only: the slide's `phone` object (template.ts PhoneIn); no scene code per video.

const PW = 720;
const BUB = 30;
const TXT = 40;
const LH = 1.18;

// How many lines `text` takes at `size` in a box `w` wide (words wrap; Be Vietnam Pro Bold is
// about 0.56 em a letter), so a bubble can be given its height before it is drawn.
function lines(text: string, size: number, w: number): number {
  const cap = Math.max(4, Math.floor(w / (size * 0.58)));
  let n = 1;
  let cur = 0;
  for (const word of text.split(/\s+/)) {
    const len = word.length;
    if (cur === 0) cur = len;
    else if (cur + 1 + len <= cap) cur += 1 + len;
    else {
      n++;
      cur = len;
    }
  }
  return n;
}
const textH = (n: number, size: number) => Math.ceil(n * size * LH + size * 0.12) + 2;

// `text` with the strings of `hl` teal and underlined.
function marked(text: string, hl: string[] | undefined): React.ReactNode {
  if (!hl?.length) return text;
  const esc = hl.map((h) => h.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const parts = text.split(new RegExp(`(${esc.join("|")})`));
  return parts.map((p, i) => (hl.includes(p) ? (
    <span key={i} style={{ color: P.teal, textDecoration: "underline", textDecorationThickness: 4, textUnderlineOffset: 6 }}>{p}</span>
  ) : (
    <React.Fragment key={i}>{p}</React.Fragment>
  )));
}

const BUBBLE_W = 604;
const PAD_X = 22;
const PAD_Y = 14;
const EMO = 52;

interface Look {
  bg: string;
  fg: string;
  border?: string;
}
function look(m: PhoneMsg): Look {
  if (m.tone === "grey" || (!m.tone && m.side === "l")) return { bg: "#D9DEE8", fg: "#141B33" };
  if (!m.tone && m.side === "r") return { bg: "#fff", fg: "#141B33", border: P.navySoft };
  if (m.tone === "white" || (!m.tone && m.side === "c")) return { bg: "#fff", fg: "#141B33", border: P.navySoft };
  return { bg: toneOf(m.tone as Tone), fg: "#fff" };
}

function msgSize(m: PhoneMsg) {
  const card = !!m.card;
  const size = card ? 40 : TXT;
  const extra = 2 * PAD_X + (m.emoji ? EMO + 12 : 0) + 6;
  const full = card ? PW - 2 * 18 - 8 : BUBBLE_W;
  // A bubble hugs a one-line text; a longer text fills the bubble width.
  const longest = Math.max(m.text.length, m.to ? m.to.text.length : 0);
  const hug = Math.ceil(longest * size * 0.6) + extra + 12;
  const w = card ? full : Math.min(full, Math.max(hug, m.tag ? 300 : 160));
  const innerW = w - 2 * PAD_X - (m.emoji ? EMO + 12 : 0);
  const n = Math.max(lines(m.text, size, innerW), m.to ? lines(m.to.text, size, innerW) : 0);
  const footer = m.tag || m.stamp ? pillH(BUB) + 14 : 0;
  const h = Math.max(textH(n, size), m.emoji ? (card ? 88 : EMO) : 0) + 2 * PAD_Y + footer + (card ? 8 : 0);
  return { w, innerW, size, n, h, textBoxH: textH(n, size), footer };
}

function Bubble({ m, i }: { m: PhoneMsg; i: number }) {
  const { k, t } = useSpring();
  const kk = m.pre ? 1 : k(m.at);
  const sz = msgSize(m);
  const lk = look(m);
  const shown = m.to && t >= m.to.at ? m.to.text : m.text;
  const sk = m.stamp ? k(m.stamp.at, 9, 0.5) : 0;
  const side = m.side === "r" ? "flex-end" : m.side === "c" ? "center" : "flex-start";
  const card = !!m.card;
  return (
    <div style={{ width: "100%", display: "flex", justifyContent: side, flex: "none" }}>
      <div
        style={{
          width: sz.w,
          height: sz.h,
          boxSizing: "border-box",
          padding: `${PAD_Y}px ${PAD_X}px`,
          borderRadius: card ? 32 : 30,
          borderBottomLeftRadius: !card && m.side === "l" ? 8 : undefined,
          borderBottomRightRadius: !card && m.side === "r" ? 8 : undefined,
          background: lk.bg,
          border: lk.border ? `3px solid ${lk.border}` : card ? `4px solid ${P.navySoft}` : undefined,
          boxShadow: kk > 0.001 ? P.shadowSoft : "none",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          flex: "none",
          ...ghost(kk),
          transformOrigin: m.side === "r" ? "right bottom" : m.side === "l" ? "left bottom" : "center",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          {m.emoji ? <Emo name={m.emoji} size={card ? 88 : EMO} shadow={false} /> : null}
          <FitText w={sz.innerW - (card && m.emoji ? 40 : 0)} h={sz.textBoxH} max={sz.size} min={MIN_TEXT} weight={card ? 800 : 700} color={lk.fg} box={`msg-${i}`} fitKey={shown} align={card ? "center" : "left"} lineHeight={LH}>
            {marked(shown, m.hl)}
          </FitText>
        </div>
        {m.tag || m.stamp ? (
          <div style={{ display: "flex", alignItems: "center", justifyContent: m.stamp && m.tag ? "space-between" : card ? "center" : "flex-start", height: pillH(BUB), flex: "none" }}>
            {m.tag ? <Pill c={{ text: m.tag.text, color: m.tag.color ?? "navy", at: 0 }} k={1} size={BUB} maxW={sz.innerW} box={`tag-${i}`} /> : null}
            {m.stamp ? (
              <div style={{ opacity: Math.min(1, sk * 2.5), transform: `rotate(-6deg) scale(${1 + (1 - Math.min(1, sk)) * 0.9})`, border: `5px solid ${toneOf(m.stamp.color ?? "red")}`, borderRadius: 14, padding: "0 14px", height: pillH(BUB) - 4, display: "flex", alignItems: "center", flex: "none" }}>
                <FitText w={260} h={BUB * 1.4} max={BUB} min={BUB} weight={800} color={toneOf(m.stamp.color ?? "red")} box={`stamp-${i}`} fitKey={m.stamp.text} style={{ width: "auto", whiteSpace: "nowrap" }}>
                  {m.stamp.text}
                </FitText>
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}

// Consecutive centred pills share one wrapped row.
function Chips({ ms, from }: { ms: PhoneMsg[]; from: number }) {
  const { k } = useSpring();
  return (
    <div style={{ width: "100%", display: "flex", justifyContent: "center", gap: 12, flex: "none" }}>
      {ms.map((m, j) => (
        <Pill key={j} c={{ text: m.text, color: (m.tone as Tone) && m.tone !== "grey" ? (m.tone as Tone) : "orange", emoji: m.emoji, at: m.at }} k={m.pre ? 1 : k(m.at)} size={32} maxW={300} box={`msg-${from + j}`} />
      ))}
    </div>
  );
}

const HEAD_H = 96;
const PIN_H = 104;
const GAP = 12;

function Header({ p }: { p: NonNullable<Scene["phone"]> }) {
  const { t } = useSec();
  return (
    <div style={{ height: HEAD_H, flex: "none", background: "#141B33", display: "flex", alignItems: "center", gap: 16, padding: "0 24px", boxSizing: "border-box" }}>
      <div style={{ width: 64, height: 64, borderRadius: "50%", background: p.statusBad ? "#8A93A8" : "#fff", display: "flex", alignItems: "center", justifyContent: "center", flex: "none", border: p.statusBad ? `4px solid ${P.red}` : undefined, boxSizing: "border-box" }}>
        {p.emoji ? <Emo name={p.emoji} size={44} shadow={false} /> : null}
      </div>
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", flex: "1 1 0", minWidth: 0 }}>
        <FitText w={400} h={40 * LH + 6} max={36} min={MIN_TEXT} weight={800} color="#fff" box="phone-name" fitKey={p.name}>
          {p.name}
        </FitText>
        {p.status ? (
          <FitText w={400} h={MIN_TEXT * LH + 6} max={MIN_TEXT} min={MIN_TEXT} weight={700} color={p.statusBad ? "#FF8A8A" : "#BFE9DF"} box="phone-status" fitKey={p.status}>
            {p.status}
          </FitText>
        ) : null}
      </div>
    </div>
  );
}

export function PhoneScene({ s, b }: { s: Scene; b: Box }) {
  const { t } = useSec();
  const { k } = useSpring();
  const p = s.phone;
  if (!p) return null;
  const hasTitle = !!s.title;
  const titleN = hasTitle ? Math.min(2, lines(s.title!, 50, b.w)) : 0;
  const titleH = hasTitle ? textH(titleN, 50) + 6 : 0;
  const badgeH = s.badge ? pillH(36) : 0;
  const chipsH = s.chips?.length ? pillsH(s.chips.length, 38) : 0;
  const parts = [badgeH, titleH, chipsH].filter((x) => x > 0).length + 1;
  const PH = Math.min(760, Math.floor((b.h - badgeH - titleH - chipsH - (parts - 1) * SP.m - 8) / 8) * 8);
  const bodyH = PH - HEAD_H - (p.pin ? PIN_H : 0);

  // Group consecutive centred pills into one row.
  const rows: ({ one: PhoneMsg; i: number } | { many: PhoneMsg[]; from: number })[] = [];
  p.msgs.forEach((m, i) => {
    const last = rows[rows.length - 1];
    if (m.side === "c" && !m.card) {
      if (last && "many" in last) last.many.push(m);
      else rows.push({ many: [m], from: i });
    } else rows.push({ one: m, i });
  });

  const pin = p.pin;
  const pk = pin ? (pin.pre ? 1 : k(pin.at)) : 0;
  const spin = p.spin ? t * 140 : 0;
  return (
    <Page b={b}>
      <Stack gap={SP.m}>
        {s.badge ? <Pill c={s.badge} k={k(s.badge.at)} size={36} maxW={b.w} box="badge" /> : null}
        {hasTitle ? <Headline text={s.title!} hi={s.hi} words={s.words} w={b.w} h={titleH} max={50} align="center" box="headline" hiColor={hiColor(s)} /> : null}
        <Canvas w={PW} h={PH}>
          <div style={{ position: "absolute", left: 0, top: 0, width: PW, height: PH, borderRadius: 52, border: `10px solid ${P.navy}`, background: "#EEF2F8", boxShadow: P.shadow, overflow: "hidden", boxSizing: "border-box", display: "flex", flexDirection: "column" }}>
            <Header p={p} />
            <div style={{ height: bodyH - 20, padding: "16px 18px 0", display: "flex", flexDirection: "column", gap: GAP, overflow: "hidden", flex: "none", boxSizing: "content-box" }}>
              {rows.map((r, n) => ("many" in r ? <Chips key={n} ms={r.many} from={r.from} /> : <Bubble key={n} m={r.one} i={r.i} />))}
            </div>
            {pin ? (
              <div style={{ height: PIN_H - 20, marginTop: "auto", flex: "none", display: "flex", alignItems: "center", justifyContent: "center", borderTop: "3px solid #D3D9E6", background: "#F8FAFD" }}>
                <div style={{ width: 520, height: pillH(40), borderRadius: 999, background: toneOf(pin.color ?? "green"), display: "flex", alignItems: "center", justifyContent: "center", gap: 14, boxShadow: pk > 0.001 ? P.shadowSoft : "none", ...ghost(pk) }}>
                  {pin.emoji ? <Emo name={pin.emoji} size={52} shadow={false} /> : null}
                  <FitText w={380} h={40 * LH + 6} max={40} min={MIN_TEXT} weight={800} color="#fff" box="pin" fitKey={pin.text} style={{ width: "auto", whiteSpace: "nowrap" }}>
                    {pin.text}
                  </FitText>
                </div>
              </div>
            ) : null}
          </div>
          {s.emoji ? (
            <div style={{ position: "absolute", right: 14, top: -34, width: 136, height: 136, transform: `rotate(${p.spin ? spin : -8}deg) scale(${0.85 + 0.15 * k(0)})` }}>
              <Emo name={s.emoji} size={136} />
            </div>
          ) : null}
        </Canvas>
        {s.chips?.length ? <Pills chips={s.chips} w={b.w} size={38} /> : null}
      </Stack>
    </Page>
  );
}
