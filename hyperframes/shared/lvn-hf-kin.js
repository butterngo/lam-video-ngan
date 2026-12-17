// Lam-video-ngan hyperframes kit: helpers for the kinetic text and callout templates (wave 1).
// Ideas and the deterministic hash / wobble maths are ported from the hyperframes registry (Apache-2.0, see THIRD_PARTY.md);
// the code is rewritten for this kit (no CDN, Be Vietnam Pro only, 1080x1920, all state a pure function of the timeline time).
window.LvnKin = {
  // "a *b c* d" -> words with an accent flag: [{w:"a",acc:false},{w:"b",acc:true},{w:"c",acc:true},{w:"d",acc:false}]
  words(s) {
    const out = []; let acc = false;
    for (const tok of String(s).split(/(\*|\s+)/)) {
      if (tok === "*") acc = !acc; else if (tok && !/^\s+$/.test(tok)) out.push({ w: tok, acc });
    }
    return out;
  },
  // "a *b c* d" -> {before, mark, after}; no asterisks -> the last word is marked (never throws on odd text)
  split(s) {
    const m = String(s).match(/^([\s\S]*?)\*([^*]+)\*([\s\S]*)$/);
    if (m) return { before: m[1], mark: m[2], after: m[3] };
    const t = String(s).trim(), i = t.lastIndexOf(" ");
    return i < 0 ? { before: "", mark: t, after: "" } : { before: t.slice(0, i + 1), mark: t.slice(i + 1), after: "" };
  },
  // deterministic noise in [-1, 1] (registry hwHash)
  hash(n, seed) { const x = Math.sin(n * 127.1 + (seed || 1) * 311.7) * 43758.5453; return (x - Math.floor(x)) * 2 - 1; },
  // closed hand-drawn ellipse path (registry hwWobbleEllipse)
  wobbleEllipse(cx, cy, rx, ry, seed, pct) {
    const N = 14, p = []; pct = pct === undefined ? 4 : pct;
    for (let i = 0; i < N; i++) { const a = (i / N) * Math.PI * 2, w = 1 + this.hash(i * 13 + 5, seed) * (pct / 100); p.push([cx + Math.cos(a) * rx * w, cy + Math.sin(a) * ry * w]); }
    let d = "M" + ((p[0][0] + p[N - 1][0]) / 2).toFixed(1) + " " + ((p[0][1] + p[N - 1][1]) / 2).toFixed(1);
    for (let j = 0; j < N; j++) { const a = p[j], b = p[(j + 1) % N]; d += " Q" + a[0].toFixed(1) + " " + a[1].toFixed(1) + " " + ((a[0] + b[0]) / 2).toFixed(1) + " " + ((a[1] + b[1]) / 2).toFixed(1); }
    return d;
  },
  // wobbled rounded rectangle, one open stroke that starts and ends at the top left (registry hw-box-label idea)
  wobbleBox(x, y, w, h, seed) {
    const o = (n, r) => this.hash(n, seed) * r, r = Math.min(26, h / 3);
    const a = [x + r + o(1, 3), y + o(2, 3)], b = [x + w + o(3, 3), y + o(4, 3)], c = [x + w + o(5, 3), y + h + o(6, 3)], d = [x + o(7, 3), y + h + o(8, 3)];
    return `M${a[0]} ${a[1]} L${b[0] - r} ${b[1]} Q${b[0]} ${b[1]} ${b[0]} ${b[1] + r} L${c[0]} ${c[1] - r} Q${c[0]} ${c[1]} ${c[0] - r} ${c[1]} L${d[0] + r} ${d[1]} Q${d[0]} ${d[1]} ${d[0]} ${d[1] - r} L${x + o(9, 3)} ${y + r} Q${x + o(10, 2)} ${y + o(11, 2)} ${a[0] + 4} ${a[1] + o(12, 2)}`;
  },
  // marks of registry hw-underline: "underline" (squiggle) | "strike" (double pass) | "bracket" (left bracket), w x h box
  markPath(w, h, style, seed) {
    const o = (n, r) => this.hash(n, seed) * (r === undefined ? 4 : r), mid = h / 2;
    if (style === "bracket") return `M ${w - 2 + o(1, 2)} ${2 + o(2, 2)} Q ${o(3, 3)} ${2 + o(4)} ${4 + o(5, 2)} ${h * 0.5 + o(6)} Q ${o(7, 3)} ${h - 2 + o(8)} ${w - 2 + o(9, 2)} ${h - 2 + o(10, 2)}`;
    if (style === "strike") return `M ${2 + o(1, 3)} ${mid + o(2)} L ${w - 4 + o(3, 3)} ${mid - 3 + o(4)} M ${w - 10 + o(5)} ${mid + 7 + o(6)} L ${8 + o(7)} ${mid + 3 + o(8)}`;
    let d = `M 2 ${mid + o(1)}`; const n = Math.max(3, Math.round(w / 38)), step = (w - 4) / n; // squiggle
    for (let i = 0; i < n; i++) d += ` Q ${(2 + step * (i + 0.5)).toFixed(1)} ${(mid + (i % 2 ? 7 : -7) + o(i + 2, 2)).toFixed(1)} ${(2 + step * (i + 1)).toFixed(1)} ${(mid + o(i + 20, 2)).toFixed(1)}`;
    return d;
  },
  // rectangle of el in page coordinates (the page is 1080x1920 at scale 1)
  rect(el) { const r = el.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height, cx: r.left + r.width / 2, cy: r.top + r.height / 2, r: r.right, b: r.bottom }; },
  // run layout work now and again once the font file is in (measurements before that use the fallback face)
  relayout(fn) { fn(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(fn); },
  // SVG path element with pathLength 1, hidden until its draw starts (dash trick, seek-safe both ways)
  stroke(svg, cls) {
    const p = document.createElementNS("http://www.w3.org/2000/svg", "path");
    p.setAttribute("pathLength", "1"); p.setAttribute("fill", "none"); p.setAttribute("stroke-linecap", "round"); p.setAttribute("stroke-linejoin", "round");
    p.setAttribute("class", cls || "stk"); p.style.strokeDasharray = "1 1"; p.style.strokeDashoffset = "1"; p.style.opacity = "0";
    svg.appendChild(p); return p;
  },
  // timeline: draw the path on between at and at+dur (opacity switched on at `at`, so no dot shows before the draw)
  draw(tl, p, at, dur, ease) {
    tl.set(p, { opacity: 1 }, at);
    tl.fromTo(p, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: dur, ease: ease || "power2.inOut", immediateRender: false }, at);
  },
  // optional kicker line (small label above the content, visible at frame 0 = the thumbnail)
  kicker(V) { const k = document.getElementById("kick"); if (!k) return; if (V.kicker) { k.textContent = V.kicker; window.LvnHF.fit(k, 28); } else k.style.display = "none"; },
};
