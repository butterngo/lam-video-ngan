import React, { useLayoutEffect, useRef } from "react";
import { continueRender, delayRender, Easing, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { LUCIDE } from "./icons";

// The default look: warm peach paper,
// navy ink, orange accent, cards with coloured borders, Be Vietnam Pro. Motion: transform,
// opacity and stroke-dashoffset only.
export const C = {
  bg1: "#FFF4EA",
  bg2: "#FDE3CC",
  blob: "rgba(255, 186, 140, 0.45)",
  ink: "#1B2440",
  ink2: "#4A5270",
  orange: "#F26B1D",
  paper: "#FFFFFF",
  blue: "#2F6FDB",
  green: "#1E9E6A",
  purple: "#7B4FD6",
  red: "#E0413A",
  shadow: "0 10px 30px rgba(120, 60, 20, 0.16)",
};
export const ACCENTS = [C.blue, C.green, C.purple, C.red];
export const LIGHT_C = { ...C };
// light (the default), dark (near-black navy page) or black.
export function applyThemeC(theme: "light" | "dark" | "black" | boolean | undefined) {
  const name = theme === true ? "dark" : theme === false || theme === undefined ? "light" : theme;
  const dark = { bg1: "#0B0D12", bg2: "#141826", blob: "rgba(60,100,255,0.20)", ink: "#EEF2FF", ink2: "#A9B4D0", orange: "#FF8A4C", paper: "#171C29", shadow: "0 10px 30px rgba(0,0,0,0.5)" };
  Object.assign(C, LIGHT_C, name === "dark" ? dark : name === "black" ? { ...dark, bg1: "#000000", bg2: "#000000", blob: "rgba(0,0,0,0)" } : {});
}
export const SANS = "Be Vietnam Pro";
export const SERIF = "Noto Serif";

const FONTS: [string, string, number][] = [
  [SANS, "fonts/BeVietnamPro-Medium.ttf", 500],
  [SANS, "fonts/BeVietnamPro-SemiBold.ttf", 600],
  [SANS, "fonts/BeVietnamPro-Bold.ttf", 700],
  [SANS, "fonts/BeVietnamPro-ExtraBold.ttf", 800],
  [SERIF, "fonts/NotoSerif-ExtraBold.ttf", 800],
];

// Loaded once per page: every frame waits for it, so text is never measured in a fallback font.
let fontsLoaded: Promise<void> | null = null;
export function loadFonts(): Promise<void> {
  fontsLoaded ??= Promise.all(
    FONTS.map(async ([family, file, weight]) => {
      const face = new FontFace(family, `url(${staticFile(file)})`, { weight: String(weight) });
      await face.load();
      document.fonts.add(face);
    }),
  ).then(() => undefined);
  return fontsLoaded;
}

// true once the fonts are in: render the text only then, so FitText measures the real glyphs.
export function useFonts(): boolean {
  const [handle] = React.useState(() => delayRender("fonts"));
  const [ready, setReady] = React.useState(false);
  React.useEffect(() => {
    loadFonts().then(
      () => setReady(true),
      (err) => {
        console.error("font load failed", err);
        setReady(true);
      },
    );
  }, []);
  React.useEffect(() => {
    if (ready) continueRender(handle);
  }, [ready, handle]);
  return ready;
}

// Seconds → frames on the composition's clock.
export function useSec() {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return { t: frame / fps, frame, fps };
}

// 0 → 1 as a spring from `at` seconds (from the scene's start).
export function useEnter(at: number, damping = 14): number {
  const { frame, fps } = useSec();
  return spring({ frame: frame - Math.round(at * fps), fps, config: { damping, mass: 0.7 } });
}

export const ease = (t: number, from: number, to: number) =>
  interpolate(t, [from, to], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.bezier(0.33, 1, 0.68, 1) });

export function Icon({ name, size, color, stroke = 2 }: { name: string; size: number; color: string; stroke?: number }) {
  const d = LUCIDE[name] ?? LUCIDE["sparkles"];
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}>
      <path d={d} />
    </svg>
  );
}

// The smallest text on screen, px on 1080 wide (about 10 pt on a phone): FitText never shrinks
// below it, so a line too long for its box overflows and the frame check fails instead of the
// text turning unreadable.
export const MIN_TEXT = 28;

// Text that shrinks until it fits its box (width × height): never wraps a word mid-way, never
// overflows unless one word alone is wider than the box at `min` (the frame check then fails).
// The size is found by measuring in the page, before the frame is drawn.
export function FitText({
  children,
  w,
  h,
  max,
  min = 22,
  weight = 800,
  family = SANS,
  lineHeight = 1.18,
  align = "left",
  color = C.ink,
  style,
  box,
  fitKey,
}: {
  children: React.ReactNode;
  w: number;
  h: number;
  max: number;
  min?: number;
  weight?: number;
  family?: string;
  lineHeight?: number;
  align?: "left" | "center";
  color?: string;
  style?: React.CSSProperties;
  // Name of the box for the frame check.
  box: string;
  // What decides the size (default: the text); the size is measured again when it changes.
  fitKey?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const key = fitKey ?? (typeof children === "string" ? children : JSON.stringify(React.Children.map(children, (c) => (typeof c === "string" ? c : (c as React.ReactElement)?.key))));
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fits = (size: number) => {
      el.style.fontSize = `${size}px`;
      return el.scrollWidth <= w + 0.5 && el.scrollHeight <= h + 0.5;
    };
    let lo = Math.min(max, Math.max(min, MIN_TEXT));
    let hi = max;
    if (fits(hi)) return;
    while (hi - lo > 1) {
      const mid = Math.floor((lo + hi) / 2);
      if (fits(mid)) lo = mid;
      else hi = mid;
    }
    el.style.fontSize = `${lo}px`;
  }, [key, w, h, max, min]);
  return (
    <div
      ref={ref}
      data-box={box}
      style={{
        width: w,
        maxHeight: h,
        fontFamily: family,
        fontWeight: weight,
        fontSize: max,
        lineHeight,
        color,
        textAlign: align,
        overflowWrap: "normal",
        wordBreak: "keep-all",
        // Room above and below for stacked Vietnamese marks (ệ, ẫ) so none is clipped.
        paddingTop: "0.06em",
        paddingBottom: "0.06em",
        boxSizing: "content-box",
        flex: "none",
        ...style,
      }}
    >
      {children}
    </div>
  );
}

// Normalised word for matching what is shown to what is said.
export const norm = (s: string) =>
  s
    .toLocaleLowerCase("vi")
    .normalize("NFC")
    .replace(/[.,!?;:"“”'‘’()…«»\-–—]/g, "")
    .trim();
