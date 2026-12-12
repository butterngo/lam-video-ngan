import React from "react";
import type { Safe } from "./types";

// The layout system of the channel template.
// One centre axis (the frame's), one content column symmetric about it, an 8 px spacing scale,
// fixed slots (header, footer, subtitle card) and a body block centred in the free area. Scenes
// compose these primitives; they never place text with their own absolute x / y. Every primitive
// marks itself with data-layout so the frame check can read the layout and test the rules.

// The spacing scale, 8 px base.
export const SP = { xs: 8, s: 16, m: 24, l: 32, xl: 48, xxl: 64, xxxl: 96 } as const;
export const HEADER_H = 96;
export const FOOTER_H = 56;
export const SUB_H = 208;

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Grid {
  // The centre axis (x) every scene is centred on: the frame's centre.
  axis: number;
  // The free area: the content column (symmetric about the axis) from the top margin to the
  // subtitle card.
  free: Box;
  // The subtitle card: same x and width as the column.
  sub: Box;
}

const snap = (v: number) => Math.floor(v / SP.xs) * SP.xs;

export function gridOf(safe: Safe, width: number, height: number, subtitles: boolean): Grid {
  // Symmetric margin: the wider of left / right (TikTok's right rail), plus a 10 px gutter, so the
  // column is centred on the frame and inside the safe box on both sides.
  const margin = Math.max(safe.left, safe.right) + 10;
  const w = Math.min(snap(width - 2 * margin), 1280);
  const x = (width - w) / 2;
  const subBottom = height - safe.bottom - SP.m;
  const sub = { x, y: subBottom - SUB_H, w, h: SUB_H };
  const top = safe.top + SP.m;
  const bottom = subtitles ? sub.y - SP.l : height - safe.bottom - SP.m;
  return { axis: width / 2, free: { x, y: top, w, h: bottom - top }, sub };
}

// The height a scene's body may use: the free area less its header and footer slots.
export const bodyH = (b: Box, header: boolean, footer: boolean) => b.h - (header ? HEADER_H + SP.m : 0) - (footer ? FOOTER_H + SP.s : 0);

// The page of a scene: header slot on top, footer slot at the bottom, the body block centred
// (both ways) in what is left.
export function Page({ b, header, footer, children }: { b: Box; header?: React.ReactNode; footer?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div data-layout="page" style={{ position: "absolute", left: b.x, top: b.y, width: b.w, height: b.h, display: "flex", flexDirection: "column", alignItems: "center" }}>
      {header ? (
        <div data-layout="header" style={{ height: HEADER_H, width: "100%", flex: "none", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: SP.m }}>
          {header}
        </div>
      ) : null}
      <div data-layout="free" style={{ flex: "1 1 0", minHeight: 0, width: "100%", display: "flex", alignItems: "center", justifyContent: "center" }}>
        {children ? (
          <div data-layout="block" style={{ display: "flex", flexDirection: "column", alignItems: "center", flex: "none" }}>
            {children}
          </div>
        ) : null}
      </div>
      {footer ? (
        <div data-layout="footer" style={{ height: FOOTER_H, width: "100%", flex: "none", display: "flex", alignItems: "center", justifyContent: "center", marginTop: SP.s }}>
          {footer}
        </div>
      ) : null}
    </div>
  );
}

const items = (children: React.ReactNode) => React.Children.toArray(children).filter((c) => c !== null && c !== undefined && c !== false);

// A vertical stack centred on its axis. `uniform`: every item takes the widest item's width (a
// column of pills reads as one block, not a ragged edge). Items are wrapped: motion runs inside the
// wrapper, so the layout (what the check measures) never moves.
export function Stack({ gap = SP.m, uniform = false, children, style }: { gap?: number; uniform?: boolean; children: React.ReactNode; style?: React.CSSProperties }) {
  const list = items(children);
  if (!list.length) return null;
  return (
    <div data-layout="stack" data-uniform={uniform ? "1" : undefined} style={{ display: uniform ? "inline-flex" : "flex", flexDirection: "column", alignItems: uniform ? "stretch" : "center", gap, flex: "none", ...style }}>
      {list.map((c, i) => (
        <div key={i} data-item="" style={{ display: "flex", justifyContent: "center", alignItems: "center", flex: "none" }}>
          {c}
        </div>
      ))}
    </div>
  );
}

// A row of n equal cells (CSS grid): same width, same top; fewer children than n are centred.
// `between`: something drawn centred on the row (a link arrow between two cards).
export function Row({ cell, gap = SP.m, children, between, under }: { cell: number; gap?: number; children: React.ReactNode; between?: React.ReactNode; under?: React.ReactNode }) {
  const list = items(children);
  if (!list.length) return null;
  return (
    <div data-layout="row" style={{ position: "relative", display: "grid", gridTemplateColumns: `repeat(${list.length}, ${cell}px)`, columnGap: gap, alignItems: "start", flex: "none" }}>
      {under}
      {list.map((c, i) => (
        <div key={i} data-item="" style={{ width: cell, display: "flex", flexDirection: "column", alignItems: "center", position: "relative" }}>
          {c}
        </div>
      ))}
      {between ? <div style={{ position: "absolute", left: "50%", top: 0, bottom: 0, transform: "translateX(-50%)", display: "flex", alignItems: "center", justifyContent: "center" }}>{between}</div> : null}
    </div>
  );
}

// A fixed-size box for a drawing (lines, rings, a grid of emoji) in its own local coordinates,
// centred like any other item. `layers` are absolutely placed inside it by the drawing; text
// that sits in a drawing goes in `Slot`s (placed by centre), never at a corner x / y.
export function Canvas({ w, h, children }: { w: number; h: number; children: React.ReactNode }) {
  return (
    <div data-layout="canvas" style={{ position: "relative", width: w, height: h, flex: "none" }}>
      {children}
    </div>
  );
}

// Something centred on a point of a Canvas (cx, cy in the canvas' coordinates).
export function Slot({ cx, cy, children, style }: { cx: number; cy: number; children: React.ReactNode; style?: React.CSSProperties }) {
  return (
    <div data-layout="slot" style={{ position: "absolute", left: cx, top: cy, width: 0, height: 0, display: "flex", alignItems: "center", justifyContent: "center", overflow: "visible", ...style }}>
      <div style={{ flex: "none" }}>{children}</div>
    </div>
  );
}

// Items on a circle of radius r around the centre of a w × h box, at exact angles (the first on
// top, clockwise). Never clamped: the caller picks r so every item fits.
export function Orbit({ w, h, r, children, under }: { w: number; h: number; r: number; children: React.ReactNode; under?: React.ReactNode }) {
  const list = items(children);
  const cx = w / 2;
  const cy = h / 2;
  return (
    <div data-layout="orbit" data-r={r} style={{ position: "relative", width: w, height: h, flex: "none" }}>
      {under}
      {list.map((c, i) => {
        const a = -Math.PI / 2 + (i * 2 * Math.PI) / list.length;
        return (
          <div key={i} data-item="" style={{ position: "absolute", left: cx + Math.cos(a) * r, top: cy + Math.sin(a) * r, width: 0, height: 0, display: "flex", alignItems: "center", justifyContent: "center", overflow: "visible" }}>
            <div style={{ flex: "none" }}>{c}</div>
          </div>
        );
      })}
    </div>
  );
}
