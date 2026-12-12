// The input of the ShortsmithChannel composition. scripts/build_props.mjs builds it from a script
// (the agent never writes TSX).
// Times are seconds on the video's clock unless a field says "from the scene's start".

export type SceneKind = "slide" | "still" | "clip" | "talking" | "3d" | "hero";
export type FrameKind = "title" | "list" | "number" | "quote" | "diagram" | "source" | "cta" | "photo" | "shot" | "placeholder" | VisualKind;
// The diagram-first kinds, ported from hand-built episodes: a picture
// that builds on the words, few words on screen, the line itself in the subtitle card.
export type VisualKind = "hub" | "loop" | "grid" | "metaphor" | "equation" | "compare" | "phone" | "route" | "waterfall";
// Accent names a slide may use for a node or a chip.
export type Tone = "navy" | "orange" | "blue" | "teal" | "purple" | "pink" | "red" | "green" | "white";

// A node of a hub / loop / compare, a part of a metaphor. `at`: when it appears, seconds from the
// scene's start (the word that names it, or its `cue`).
export interface VNode {
  text: string;
  emoji?: string;
  color?: Tone;
  // hub: one or two small lines under the name; compare: the status chip under the card.
  sub?: string;
  // compare: the card goes red and shakes when its status appears.
  bad?: boolean;
  at: number;
  // compare: when the status chip appears.
  subAt?: number;
}

// The phone kind: one chat on a phone mock.
export interface PhoneMsg {
  side: "l" | "r" | "c";
  text: string;
  emoji?: string;
  tone?: Tone | "grey";
  tag?: { text: string; color?: Tone };
  stamp?: { text: string; color?: Tone; at: number };
  hl?: string[];
  to?: { text: string; at: number };
  pre?: boolean;
  card?: boolean;
  at: number;
}
export interface Phone {
  name: string;
  emoji?: string;
  status?: string;
  statusBad?: boolean;
  spin?: boolean;
  msgs: PhoneMsg[];
  pin?: { text: string; emoji?: string; color?: Tone; at: number; pre?: boolean };
}

// The route kind: a vertical stack of station boxes.
export type RouteTone = Tone | "grey";
export interface RouteChip {
  text: string;
  tone?: RouteTone;
  mark?: "ok" | "no";
  strike?: boolean;
  full?: boolean;
  eq?: boolean;
  eqLen?: number;
  to?: { text: string; tone?: RouteTone; mark?: "ok" | "no"; at: number };
  at: number;
}
export interface RouteStation {
  id?: string;
  label: string;
  sub?: string;
  look?: "white" | "cobalt" | "grey" | "pale" | "red" | "green";
  emoji?: string;
  chips?: RouteChip[];
  at: number;
}
// The waterfall kind: a value stepping down deduction by deduction.
// One unit for the whole chart: % (percentage points) or đ (VND); every `at` is seconds from the scene start.
export interface Waterfall {
  unit: "%" | "đ";
  start: { label: string; value: number; at: number };
  steps: { label: string; amount: number; note?: string; at: number }[];
  end: { label: string; value: number; at: number; tone: "warn" | "good" };
}

export interface Route {
  stations: RouteStation[];
  mini?: boolean;
  left?: { tone?: Tone; at: number };
  right?: { tone?: Tone; at: number };
  token?: { emoji: string; steps: { station: number; at: number }[] };
  panel?: RouteChip[];
  dim?: { at: number };
}

export interface Chip {
  text: string;
  color?: Tone;
  emoji?: string;
  at: number;
}

export interface Word {
  text: string;
  // Start and length in seconds (from the scene's start inside a scene, absolute in `words`).
  t: number;
  d: number;
}

export interface Item {
  text: string;
  icon: string;
  // When the item appears, seconds from the scene's start: the word that names it.
  at: number;
}

export interface Scene {
  index: number;
  from: number;
  to: number;
  scene: SceneKind;
  kind: FrameKind;
  text: string;
  kicker?: string;
  hi?: string;
  num?: string;
  unit?: string;
  label?: string;
  by?: string;
  sub?: string;
  // "Nguồn: X", exactly once (build_props.mjs normalises it).
  sourceTag?: string;
  outlet?: string;
  date?: string;
  title?: string;
  quote?: string;
  items?: Item[];
  // When a number slide's count-up ends, seconds from the scene's start.
  numberAt?: number;
  // A picture or clip in the render's public folder (staticFile name). durationSec: a clip's own
  // length: a clip shorter than its scene holds its last frame; a longer one is trimmed.
  asset?: { src: string; type: "image" | "video"; durationSec?: number };
  // How a still picture moves: a slow Ken Burns zoom (the default) or not at all.
  motion?: "kenburns" | "none";
  // How a clip shorter than its scene fills it: auto (default), slow, loop,
  // pingpong or hold.
  fit?: import("./clipfit").ClipFit;
  // Why a scene shows the placeholder slide (a kind not built yet, a missing asset).
  placeholder?: string;
  // ---- diagram-first kinds ----
  // The main line of the subtitle card (short; `hi` coloured), the spoken words under it.
  caption?: string;
  // hi colour: orange (default), red for a problem, green for a fix.
  tone?: "warn" | "good";
  // hub / loop: the centre node, a word ("model") or an emoji ("brain"), and when it appears.
  core?: string;
  coreEmoji?: string;
  coreAt?: number;
  // hub: a dashed orange ring around the centre with this label; loop: the outer dashed loop.
  ring?: string;
  ringAt?: number;
  nodes?: VNode[];
  chips?: Chip[];
  // A chip on top of the scene (kicker-like), with its emoji.
  badge?: Chip;
  // grid: `count` copies of `emoji` in `cols` columns; `hits` (0-based) get `mark` at `markAt`.
  // metaphor / cta: the big emoji (`mark`: small emojis popping around it at `markAt`).
  emoji?: string;
  count?: number;
  cols?: number;
  hits?: number[];
  mark?: string;
  markAt?: number;
  // equation: A = B + C ..., each term on its word, the last one coloured.
  terms?: { text: string; at: number }[];
  // compare: what links the two cards ("dùng" arrow, or "≠").
  link?: string;
  // number / cta: false keeps the  bordered-card look.
  light?: boolean;
  phone?: Phone;
  route?: Route;
  waterfall?: Waterfall;
  // A small "minh họa" / "giả lập" pill on the subtitle card: the scene is a made-up example.
  illustration?: string;
  // The scene's spoken words, from the scene's start.
  words: Word[];
}

export interface Safe {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

export interface ChannelProps {
  // "dark": the near-black theme (visual.tsx applyTheme); "black": a pure black page with the dark
  // palette; light is the default.
  theme?: "light" | "dark" | "black";
  width: number;
  height: number;
  fps: number;
  durationSec: number;
  // The narration in the public folder (staticFile name), or null for a silent render.
  audio: string | null;
  safe: Safe;
  scenes: Scene[];
  // Show the word subtitles (default true).
  subtitles?: boolean;
  // Show the phrase's words still to come in grey.
  lookahead?: boolean;
  // Frame-check mode: draws the TikTok / Reels UI mock and the safe box, outlines every text box,
  // and logs the boxes ("SHORTSMITH_BOXES <json>") for tools/frame-check.mjs.
  check?: boolean;
}

export const SAFE_916: Safe = { top: 220, bottom: 480, left: 60, right: 170 };
