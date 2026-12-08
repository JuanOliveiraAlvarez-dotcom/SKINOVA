// Generates the jungle backdrop art (original shapes drawn in code) into public/jungle/*.svg.
// Run: node scripts/jungle-art.cjs
const fs = require("fs");
const path = require("path");
const out = path.join(__dirname, "..", "public", "jungle");
fs.mkdirSync(out, { recursive: true });

function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
const lerp = (a, b, t) => a + (b - a) * t;
const n1 = (v) => (Math.round(v * 10) / 10).toString();
function quad(p0, c, p1, t) {
  const u = 1 - t;
  return { p: [u * u * p0[0] + 2 * u * t * c[0] + t * t * p1[0], u * u * p0[1] + 2 * u * t * c[1] + t * t * p1[1]], d: [2 * u * (c[0] - p0[0]) + 2 * t * (p1[0] - c[0]), 2 * u * (c[1] - p0[1]) + 2 * t * (p1[1] - c[1])] };
}
function leafPath(a, dir, len, w, droop = 0) {
  const cos = Math.cos(dir), sin = Math.sin(dir);
  const at = (x, y) => `${n1(a[0] + x * cos - y * sin)} ${n1(a[1] + x * sin + y * cos)}`;
  return `M${at(0, 0)}C${at(len * 0.3, -w)} ${at(len * 0.75, -w * 0.7 + droop * 0.6)} ${at(len, droop)}C${at(len * 0.75, w * 0.7 + droop * 0.6)} ${at(len * 0.3, w)} ${at(0, 0)}Z`;
}
/** Palm frond: curved stem, leaflets on both sides; one path for all leaflets. */
function frond({ base, ctrl, tip, seed, n = 22, maxLen = 120, color, rim, cls }) {
  const r = rng(seed);
  let d = "";
  for (let i = 1; i <= n; i++) {
    const t = i / (n + 1);
    const { p, d: dd } = quad(base, ctrl, tip, t);
    const ang = Math.atan2(dd[1], dd[0]);
    const len = maxLen * Math.sin(Math.PI * lerp(0.15, 1, t)) * lerp(0.85, 1.1, r());
    const spread = lerp(0.55, 0.95, r());
    d += leafPath(p, ang - spread, len, len * 0.09, len * 0.18) + leafPath(p, ang + spread, len, len * 0.09, -len * 0.18);
  }
  return `<g class="${cls}" style="transform-origin:${base[0]}px ${base[1]}px"><path d="M${base[0]} ${base[1]}Q${ctrl[0]} ${ctrl[1]} ${tip[0]} ${tip[1]}" stroke="${color}" stroke-width="4" fill="none" stroke-linecap="round"/><path d="${d}" fill="${color}"${rim ? ` stroke="${rim}" stroke-width=".8"` : ""}/></g>`;
}
/** Broad split leaf with a midrib and side cuts. */
function broad(cx, cy, s, rot, fill, rib) {
  const ks = [-0.55, -0.25, 0.05, 0.35];
  const cuts = ks.map((k) => `M${n1(s * k)} ${n1(-s * 0.05)}L${n1(s * (k + 0.18))} ${n1(-s * 0.62)}M${n1(s * k)} ${n1(s * 0.05)}L${n1(s * (k + 0.18))} ${n1(s * 0.62)}`).join("");
  return `<g transform="translate(${cx} ${cy}) rotate(${rot})"><path d="M${-s} 0C${n1(-s * 0.6)} ${n1(-s * 0.9)} ${n1(s * 0.6)} ${n1(-s * 0.8)} ${s} 0C${n1(s * 0.6)} ${n1(s * 0.8)} ${n1(-s * 0.6)} ${n1(s * 0.9)} ${-s} 0Z" fill="${fill}"/><path d="M${-s} 0L${n1(s * 0.95)} 0" stroke="${rib}" stroke-width="${n1(s * 0.03)}"/><path d="${cuts}" stroke="#07100a" stroke-width="${n1(s * 0.05)}" stroke-linecap="round"/></g>`;
}
function vine(x, len, seed, delay) {
  const r = rng(seed);
  const pts = [];
  for (let i = 0; i <= 10; i++) pts.push([x + Math.sin(i * 0.9 + seed) * 9, (len * i) / 10]);
  const stem = pts.map((p, i) => `${i ? "L" : "M"}${n1(p[0])} ${n1(p[1])}`).join("");
  let a = "", b = "";
  pts.slice(1).forEach((p, i) => { const l = leafPath(p, (i % 2 ? 0.5 : Math.PI - 0.5) + (r() - 0.5) * 0.4, 16 + r() * 10, 5, 3); if (i % 3) a += l; else b += l; });
  return `<g class="v" style="transform-origin:${x}px 0;animation-delay:${delay}s"><path d="${stem}" stroke="#1d4a2a" stroke-width="2.5" fill="none"/><path d="${a}" fill="#1f5530"/><path d="${b}" fill="#2a6a3a"/></g>`;
}
const style = `<style>@keyframes s{0%,100%{transform:rotate(-1.6deg)}50%{transform:rotate(1.8deg)}}@keyframes v{0%,100%{transform:rotate(1.4deg)}50%{transform:rotate(-1.4deg)}}.s{animation:s 9s ease-in-out infinite}.slow{animation-duration:13s}.rev{animation-direction:reverse}.v{animation:v 7s ease-in-out infinite}@media(prefers-reduced-motion:reduce){.s,.v{animation:none}}</style>`;
const svg = (vb, body, par = "") => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}"${par}>${style}${body}</svg>`;

const files = {
  "left.svg": svg("0 0 520 760",
    frond({ base: [40, 760], ctrl: [120, 420], tip: [420, 160], seed: 3, color: "#174a2b", cls: "s" }) +
    frond({ base: [0, 760], ctrl: [60, 520], tip: [330, 380], seed: 9, n: 18, maxLen: 100, color: "#1c5532", rim: "#1f5a33", cls: "s slow" }) +
    broad(120, 640, 120, -35, "#185030", "#2a7444") + broad(60, 520, 90, -70, "#123d22", "#22603a")),
  "right.svg": svg("0 0 520 760",
    frond({ base: [480, 760], ctrl: [400, 440], tip: [90, 200], seed: 5, color: "#174a2b", cls: "s rev" }) +
    frond({ base: [520, 760], ctrl: [470, 540], tip: [200, 420], seed: 11, n: 18, maxLen: 95, color: "#1c5532", rim: "#1f5a33", cls: "s rev slow" }) +
    broad(420, 650, 115, 210, "#185030", "#2a7444")),
  "top-left.svg": svg("0 0 600 300",
    frond({ base: [0, 0], ctrl: [220, 40], tip: [560, 180], seed: 21, n: 20, maxLen: 70, color: "#143b23", cls: "s slow" }) +
    frond({ base: [0, 40], ctrl: [160, 120], tip: [380, 280], seed: 23, n: 16, maxLen: 60, color: "#184a2b", cls: "s" })),
  "top-right.svg": svg("0 0 600 300",
    frond({ base: [600, 0], ctrl: [380, 40], tip: [40, 200], seed: 25, n: 20, maxLen: 70, color: "#143b23", cls: "s rev" })),
  "vines-left.svg": svg("0 0 300 420", vine(60, 380, 1, 0) + vine(200, 240, 2, -2)),
  "vines-right.svg": svg("0 0 300 420", vine(100, 300, 4, -1) + vine(240, 410, 6, -3))
};
for (const [name, body] of Object.entries(files)) { fs.writeFileSync(path.join(out, name), body); console.log(name, body.length); }
