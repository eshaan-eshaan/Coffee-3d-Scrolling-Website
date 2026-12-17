export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const inv = (a, b, v) => (a === b ? Number(v >= a) : clamp((v - a) / (b - a)));
export const smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
export const sstep = (a, b, v) => smooth(inv(a, b, v));
/** 0 → 1 over [a,b], holds, 1 → 0 over [c,d] */
export const win = (v, a, b, c, d) => sstep(a, b, v) * (1 - sstep(c, d, v));
export const damp = (c, t, l, dt) => lerp(c, t, 1 - Math.exp(-l * dt));
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches && !new URLSearchParams(location.search).has('motion');
export function rng(seed = 1) {
  let s = seed >>> 0;
  const n = () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  n.range = (a, b) => a + (b - a) * n();
  return n;
}
/** Small element builder: h('button', {class:'x', onclick:fn}, 'text', node) */
export function h(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'html') e.innerHTML = v; else e.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat()) if (c != null && c !== false) e.append(c.nodeType ? c : document.createTextNode(c));
  return e;
}
export const money = (n) => `$${Number.isInteger(n) ? n : n.toFixed(2)}`;
export const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.round(s) % 60).padStart(2, '0')}`;

/**
 * A value that changes along the journey. keys: [[T, number | number[]], ...]
 * Monotone cubic interpolation: passes through every key, never overshoots, and eases through without stopping dead.
 */
export function track(keys) {
  const t = keys.map((k) => k[0]), v = keys.map((k) => (Array.isArray(k[1]) ? k[1] : [k[1]]));
  const n = t.length, dim = v[0].length, scalar = !Array.isArray(keys[0][1]);
  const m = Array.from({ length: n }, () => new Float64Array(dim));
  for (let d = 0; d < dim; d++) {
    const s = []; for (let i = 0; i < n - 1; i++) s[i] = (v[i + 1][d] - v[i][d]) / Math.max(1e-6, t[i + 1] - t[i]);
    for (let i = 1; i < n - 1; i++) m[i][d] = s[i - 1] * s[i] <= 0 ? 0 : (2 * s[i - 1] * s[i]) / (s[i - 1] + s[i]);
  }
  const out = new Array(dim);
  return (T) => {
    if (T <= t[0]) { for (let d = 0; d < dim; d++) out[d] = v[0][d]; return scalar ? out[0] : out; }
    if (T >= t[n - 1]) { for (let d = 0; d < dim; d++) out[d] = v[n - 1][d]; return scalar ? out[0] : out; }
    let i = 0; while (T > t[i + 1]) i++;
    const w = t[i + 1] - t[i], u = (T - t[i]) / w, u2 = u * u, u3 = u2 * u;
    for (let d = 0; d < dim; d++) out[d] = (2 * u3 - 3 * u2 + 1) * v[i][d] + (u3 - 2 * u2 + u) * w * m[i][d] + (-2 * u3 + 3 * u2) * v[i + 1][d] + (u3 - u2) * w * m[i + 1][d];
    return scalar ? out[0] : out;
  };
}
