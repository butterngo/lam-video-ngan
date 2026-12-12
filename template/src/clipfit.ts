// How a clip fills a scene longer than itself. An image_to_video clip is at most 5 s;
// a narration line is often longer, and holding the last frame for 1-3 s reads as a frozen video.
//   auto (the default): plays as is when it is long enough; up to 1.5x longer it is slowed to fit;
//         longer still it plays forward and back (ping-pong).
//   slow: slowed down to last exactly the scene (any length).
//   loop: starts again from its first frame.
//   pingpong: forward, then backward, then forward again.
//   hold: the old behaviour, the last frame held (for a clip that ends on a still pose).
export type ClipFit = "auto" | "slow" | "loop" | "pingpong" | "hold";

const RENDER_FPS = 30;

// The clip's own time (seconds from its start) at scene time t. `last`: the time of its last frame.
export function clipTime(t: number, sceneSec: number, clipSec: number, last: number, fit: ClipFit | undefined): number {
  if (!(clipSec > 0) || !(last > 0)) return Math.max(0, t);
  const mode = fit && fit !== "auto" ? fit : sceneSec <= clipSec ? "hold" : sceneSec <= 1.5 * clipSec ? "slow" : "pingpong";
  const tt = Math.max(0, t);
  if (mode === "slow") return Math.min(last, tt * Math.min(1, clipSec / Math.max(sceneSec, 1e-6)));
  // Loop and ping-pong count in the render's frames (30 fps; whole numbers, so a float modulo
  // never lands a hair under the period and repeats the last frame): one loop period is the frames
  // 0..last, a ping-pong turns on the last frame, so no frame shows twice in a row.
  const f = Math.round(tt * RENDER_FPS);
  const lf = Math.max(1, Math.round(last * RENDER_FPS));
  if (mode === "loop") return (f % (lf + 1)) / RENDER_FPS;
  if (mode === "pingpong") {
    const p = f % (2 * lf);
    return (p <= lf ? p : 2 * lf - p) / RENDER_FPS;
  }
  return Math.min(last, tt);
}
