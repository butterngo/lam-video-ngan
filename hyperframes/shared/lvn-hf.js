// Hyperframes runtime helpers (classic script, no imports). Every template reads its variables
// through LvnHF.vars(); lists travel as JSON strings (hyperframes has no array/object variable type).
window.LvnHF = {
  STAGE: { x0: 180, x1: 900, y0: 244, y1: 1176, w: 720, minPx: 28 },
  // variables with defaults (hyperframes merges the file over data-composition-variables). jsonKeys are parsed.
  vars(jsonKeys) {
    const V = Object.assign({}, window.__hyperframes.getVariables());
    for (const k of jsonKeys || []) if (typeof V[k] === "string") V[k] = JSON.parse(V[k]);
    V.cues = typeof V.cues === "string" && V.cues ? JSON.parse(V.cues) : (V.cues || {});
    document.documentElement.dataset.theme = V.theme || "dark";
    return V;
  },
  // seconds (from the slide start) when the spoken cue word is said; fallback = even spacing chosen by the template
  cue(V, text, fallback) {
    const t = V.cues && text != null ? V.cues[text] : undefined;
    return typeof t === "number" && isFinite(t) ? t : fallback;
  },
  dur() { return parseFloat(document.querySelector("[data-composition-id]").dataset.duration); },
  // number -> "19,8" (vi-VN decimal comma)
  fmt(v, d) { return v.toFixed(d || 0).replace(".", ","); },
  // "Repo *AI* hot" -> html with <span class="acc">AI</span> (text escaped first)
  accent(s) {
    const esc = String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
    return esc.replace(/\*([^*]+)\*/g, '<span class="acc">$1</span>');
  },
  // shrink font-size until the text fits its box width, never below minPx (28)
  fit(el, minPx) {
    let px = parseFloat(getComputedStyle(el).fontSize);
    while (el.scrollWidth > el.clientWidth + 1 && px > (minPx || 28)) { px -= 1; el.style.fontSize = px + "px"; }
  },
  // shrink until the wrapped text fits maxH (and the width), never below minPx
  fitBox(el, maxH, minPx) {
    let px = parseFloat(getComputedStyle(el).fontSize);
    while ((el.scrollHeight > maxH + 1 || el.scrollWidth > el.clientWidth + 1) && px > (minPx || 28)) { px -= 1; el.style.fontSize = px + "px"; }
  },
  // count el's text from 0 to `to` between at and at+dur on timeline tl; f(v) formats the text
  counter(tl, el, to, at, dur, f) {
    const o = { v: 0 };
    el.textContent = f(0);
    tl.to(o, { v: to, duration: dur, ease: "power3.out", onUpdate: () => { el.textContent = f(o.v); } }, at);
  },
  // NOTE: register the timeline in the template itself (window.__timelines["main"] = tl): hyperframes lint wants it visible there.
  // WebGL setup for 3D templates (needs shared/three.min.js): alpha, preserveDrawingBuffer, PCFShadowMap,
  // one draw bound to the timeline (no requestAnimationFrame). draw() is called on every timeline update.
  three(canvas, w, h, tl, draw) {
    const R = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
    R.setPixelRatio(1); R.setSize(w, h, false); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap;
    tl.eventCallback("onUpdate", draw); draw();
    return R;
  },
  // world point -> [x, y] in canvas pixels (to place HTML labels on 3D objects)
  project(cam, x, y, z, w, h) {
    const v = new THREE.Vector3(x, y, z).project(cam);
    return [(v.x * 0.5 + 0.5) * w, (-v.y * 0.5 + 0.5) * h];
  },
  // palette of the active theme (read from the CSS tokens, same values as remotion theme.tsx)
  theme() {
    const s = getComputedStyle(document.documentElement), g = (n) => s.getPropertyValue(n).trim();
    return { bg1: g("--bg1"), bg2: g("--bg2"), ink: g("--ink"), ink2: g("--ink2"), accent: g("--accent"), paper: g("--paper"), blue: g("--blue"), green: g("--green"), purple: g("--purple"), red: g("--red") };
  },
};
