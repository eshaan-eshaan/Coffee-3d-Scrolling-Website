// The film's score sheet. Every line is [T, value]: T runs 0..9 down the page (see acts.js).
import { clamp, lerp, smooth, sstep, track } from '../util.js';
import { beanRgb } from '../roast.js';
import { BAG, CUP, LAB, TRAY } from './layout.js';

const lin = (v) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
export const hex = (s) => [1, 3, 5].map((i) => lin(parseInt(s.slice(i, i + 2), 16) / 255));
const C = (keys) => track(keys.map(([t, c]) => [t, hex(c)]));

/** What the beans have been through (never goes back down) and what the number on the wall says. */
export const roastAt = track([[0, 25], [0.5, 34], [1, 72], [1.6, 124], [2, 150], [2.6, 178], [3, 194.5], [3.28, 199], [3.62, 205], [9, 205]]);
const cooling = track([[4.15, 205], [4.4, 168], [4.7, 84], [4.95, 30], [5, 25]]);
export const shownAt = (T) => (T < 4.15 ? roastAt(T) : cooling(T));

const env = {
  top: C([[0, '#eef2e4'], [0.8, '#e6e3c2'], [1.3, '#a87c48'], [1.65, '#3a2012'], [2.1, '#1d0e07'], [3, '#150905'], [4.12, '#150905'], [4.45, '#43382e'], [4.85, '#6a5c4b'], [5.25, '#e6dccb'], [5.6, '#f1e8d8']]),
  bot: C([[0, '#c2d0ae'], [0.8, '#b9b07e'], [1.3, '#643a1c'], [1.65, '#1c0d06'], [2.1, '#120704'], [3, '#0d0503'], [4.12, '#0d0503'], [4.45, '#231c17'], [4.85, '#51463a'], [5.25, '#cbbda4'], [5.6, '#ddceb6']]),
  glow: C([[0, '#5a5f4c'], [0.8, '#5f5434'], [1.3, '#5a2c10'], [1.7, '#4a1c08'], [2.2, '#3d1406'], [4.1, '#3a1406'], [4.5, '#3a3128'], [5.3, '#2c261c'], [6, '#2c261c']]),
  fog: C([[0, '#dbe3cf'], [0.8, '#d3cda2'], [1.3, '#8a6036'], [1.65, '#2a170c'], [2.1, '#170b05'], [4.12, '#120704'], [4.5, '#352c24'], [5.25, '#ddd2be'], [9, '#e9ddc8']]),
  near: track([[0, 11], [0.8, 9], [1.4, 16], [2, 26], [4, 26], [5, 60], [9, 60]]), far: track([[0, 33], [0.8, 44], [1.4, 60], [2, 110], [4, 110], [5, 190], [9, 190]]),
  key: C([[0, '#fff7e4'], [1, '#ffeac2'], [1.6, '#ffcf9e'], [4, '#ffd9b0'], [4.5, '#fff1de'], [9, '#fff3e0']]),
  keyI: track([[0, 3.1], [1, 2.4], [1.7, 1.2], [2.4, 1.15], [3.2, 1.6], [4.1, 1.2], [4.6, 2.5], [5.4, 2.3], [9, 2.6]]),
  hemi: track([[0, 1.15], [1, 0.8], [1.8, 0.16], [4.1, 0.14], [4.7, 0.6], [5.5, 0.8], [9, 0.9]]),
  envI: track([[0, 0.72], [1, 0.6], [1.8, 0.3], [3, 0.42], [4.1, 0.34], [4.7, 0.85], [5.5, 0.8], [9, 0.8]]),
  heat: track([[0, 0], [0.7, 0.1], [1.2, 0.55], [2, 0.9], [3, 1.15], [4.1, 1.1], [4.6, 0.5], [5, 0]]),
  bloom: track([[0, 0.05], [1, 0.16], [1.8, 0.3], [3, 0.3], [4.1, 0.26], [4.6, 0.08], [5.3, 0], [9, 0]]),
  num: C([[0, '#a3b68c'], [0.8, '#a79b5c'], [1.3, '#e08a44'], [2, '#ff9a4c'], [3, '#ffb070'], [4.1, '#ffb070'], [4.5, '#f3e6d4'], [5, '#f3e6d4'], [5.6, '#7d4b30']]),
  numA: track([[0, 0.85], [1, 0.8], [1.5, 0.55], [2, 0.5], [2.9, 0.55], [3.3, 0.4], [4, 0.34], [4.14, 0], [4.42, 0.95], [4.98, 0.95], [5.12, 0], [5.8, 0], [6, 0.9], [9, 0.9]]),
  numD: track([[0, 17.5], [1, 20], [1.5, 31], [2, 22.5], [2.6, 17.4], [3, 15.8], [3.45, 13.6], [4, 17], [4.4, 13], [4.7, 8.5], [5.1, 8.5], [5.7, 27], [9, 27]]),
  numH: track([[0, 0.56], [1, 0.5], [1.5, 0.34], [2, 0.5], [3, 0.62], [3.5, 0.74], [4, 0.6], [4.14, 0.3], [4.6, 0.28], [5.1, 0.28], [5.7, 0.5], [9, 0.5]]),
};
const heroPos = track([[0, [0, 0, 2]], [0.6, [0, -0.1, 0.4]], [1, [0, 0, -4]], [1.6, [0, 0.2, -15]], [2, [0.2, -0.8, -20.5]], [2.5, [1.5, 0.9, -21.5]], [3, [0, 0, -20]], [3.85, [0, 0, -20]], [4.08, [0, -5.4, -15.4]], [4.2, [0, -8.6, -13.4]], [4.58, [1.7, TRAY.y + 0.7, -8.6]], [5, [1.9, TRAY.y + 0.7, -8.8]], [5.15, [0.2, TRAY.y - 1.2, TRAY.z]], [5.5, [0, BAG.y + 5, BAG.z]], [5.58, [0, BAG.y - 1, BAG.z]]]);
const heroRot = track([[0, [-1.22, 0.28, -0.5]], [1, [-2.6, 1.2, -0.9]], [2, [-7.2, 2.4, -2.2]], [2.6, [-11, 1.4, -1.2]], [3, [-14.05, 0.12, -0.34]], [3.8, [-14.3, -0.1, -0.2]], [4.3, [-17, 1.4, 0.8]], [4.6, [-18.85, 2.2, 0]], [5, [-18.85, 2.6, 0]], [5.6, [-22, 4, 1]]]);
const heroScale = track([[0, 4.1], [1, 3], [1.6, 2.4], [2.5, 2.3], [3, 2.9], [3.8, 2.9], [4.2, 2], [4.6, 1.7], [5.1, 1.5], [5.5, 1.1]]);
export const crackAt = (T) => sstep(3.26, 3.44, T) * 0.72 + sstep(3.44, 3.9, T) * 0.28;
export const chaffAt = (T) => clamp((T - 3.3) / 0.62);
export const flashAt = (T) => Math.exp(-(((T - 3.345) / 0.045) ** 2));

export class Director {
  constructor() { this.out = { env: {} }; this.layout({ w: 16, h: 9, slots: {} }); }
  /** Slots are the empty boxes the page leaves for the bag, the bean cluster and the cup; the camera frames the 3D to fit them. */
  layout({ w, h, slots }) {
    const asp = this.asp = w / h, tall = this.tall = asp < 0.95, off = (s) => (s ? [(s.x + s.w / 2) / w - 0.5, 0.5 - (s.y + s.h / 2) / h] : [0, 0]);
    const bf = 34, tan = Math.tan((bf * Math.PI) / 360), fit = (s, oh, ow) => Math.max(oh / (2 * tan * (s.h / h)), ow / (2 * tan * (s.w / h)));
    const cs = slots.coffees || { x: 0, y: 0, w, h }, bd = this.bagDist = fit(cs, BAG.h * 1.06, BAG.w * 1.12) + 1.5, co = off(cs); this.leftEdge = -(cs.w / h) * tan * bd - 0.2; const lo = off(slots.lab), br = off(slots.brew);
    const cd = this.cupDist = slots.brew ? fit(slots.brew, 10.5, 11.4) : 20, cy = 0.5, cz = Math.sqrt(1 - cy * cy);
    this.labScale = slots.lab ? clamp(((slots.lab.w * 0.386) / (h / 2)) * 22 * tan / 4.15, 0.5, 1.4) : 1;
    const wide = tall ? 1.22 : 1, far = tall ? 1.36 : 1, side = tall ? 0 : 1;
    const B = [0, BAG.y, BAG.z];
    this.cam = track([
      [0, [0, 0.3, 15.5 * far, 0, 0, 0, 34 * 1]], [0.6, [0.9, 0.1, 13 * far, 0, 0, -1.5, 35]], [1, [0.5, 0.2, 10 * far, 0, 0, -8, 40 * wide]], [1.5, [0, 0.2, 3.4 * far, 0, 0, -18, 46 * wide]],
      [2, [0, 0, -5.4, 0, 0, -26, 56 * wide]], [2.55, [-1.5, -0.9, -10.8, 0.5, 0.3, -26, 58 * wide]], [3, [-0.8, -0.3, -12.6, 0, 0, -20, 50 * wide]], [3.4, [0.7, 0.45, -14.6, 0, 0, -20, 42 * wide * (tall ? 1.15 : 1)]], [3.8, [1.6, 0.8, -14.2, 0, 0, -20, 42 * wide * (tall ? 1.15 : 1)]],
      [4.08, [0.4, -1.5, -5.5, 0, -4, -18, 50 * wide]], [4.36, [0, -10, 3, 0, -14.5, -13, 50 * wide]], [4.7, [0, tall ? -8.5 : -13, tall ? 3 : 1.5, 0, TRAY.y, TRAY.z, 45 * wide]], [4.95, [0, tall ? -4 : -9.5, -5, 0, TRAY.y, TRAY.z, 46 * wide]],
      [5.14, [0, -17, 5.5, 0, -30, -12, 44 * wide]], [5.36, [0, -37, 8, 0, -44.5, -12, 42]], [5.6, [0, BAG.y + 3.4, BAG.z + bd * 0.98, ...B.slice(0, 1), BAG.y + 0.4, BAG.z, bf]], [5.84, [0, BAG.y + 0.9, BAG.z + bd, ...B, bf]],
      [6.9, [0, BAG.y + 0.9, BAG.z + bd, ...B, bf]], [7.3, [0, LAB.y, LAB.z + 22, 0, LAB.y, LAB.z, bf]], [7.67, [0, LAB.y, LAB.z + 22, 0, LAB.y, LAB.z, bf]],
      [8.06, [0, CUP.y + 2 + cd * cy, CUP.z + cd * cz, 0, CUP.y + 2, CUP.z, bf]], [8.5, [side * 1.2, CUP.y + 2 + cd * (cy + 0.06), CUP.z + cd * cz, 0, CUP.y + 2, CUP.z, bf]], [9, [side * 2, CUP.y + 2 + cd * (cy + 0.1), CUP.z + cd * cz, 0, CUP.y + 2, CUP.z, bf]],
    ]);
    const short = tall && h < 720, f = tall ? [[0, [0, short ? 0.2 : 0.11]], [1, [0, 0.06]], [2, [0, 0.08]], [3, [0, 0.12]], [4, [0, 0.1]], [4.7, [0, 0.12]], [5.3, [0, 0.06]]] : [[0, [0, 0.035]], [1, [0, 0]], [2, [0.06, 0]], [3, [0.15, 0]], [3.8, [0.17, 0]], [4.3, [0.15, 0]], [4.9, [0.2, 0]], [5.3, [0.14, 0]]];
    this.off = track([...f, [5.84, co], [6.95, co], [7.28, lo], [7.66, lo], [8.06, br], [9, br]]);
  }
  /** q: coffee position 0..4 (fractional while turning); ui: { labTemp, themes } */
  sample(T, ui) {
    const o = this.out, e = o.env; for (const k in env) { const v = env[k](T); e[k] = Array.isArray(v) ? (e[k] ||= []) && v.slice() : v; }
    o.cam = this.cam(T); o.off = this.off(T); o.hero = heroPos(T); o.rot = heroRot(T); o.scale = heroScale(T);
    // the world takes each coffee's colour; in the lab it takes the colour of the heat
    const inC = sstep(5.72, 5.95, T) * (1 - sstep(6.98, 7.2, T)), inL = sstep(6.98, 7.2, T) * (1 - sstep(7.7, 8, T)), inB = sstep(7.7, 8, T);
    const mix = (k, c, w) => { for (let i = 0; i < 3; i++) e[k][i] = lerp(e[k][i], c[i], w); };
    if (inC > 0) { const a = Math.floor(ui.q), b = Math.min(a + 1, ui.themes.length - 1), u = ui.q - a, A = ui.themes[a], Z = ui.themes[b]; for (const k of ['top', 'bot', 'fog', 'num', 'glow']) mix(k, A[k].map((v, i) => lerp(v, Z[k][i], u)), inC); }
    if (inL > 0) { const L = heatWorld(ui.labTemp); for (const k of ['top', 'bot', 'fog', 'num', 'glow']) mix(k, L[k], inL); e.bloom = lerp(e.bloom, 0.04 + 0.4 * sstep(170, 225, ui.labTemp), inL); e.keyI = lerp(e.keyI, lerp(3.2, 2, sstep(170, 230, ui.labTemp)), inL); }
    if (inB > 0) { for (const k of ['top', 'bot', 'fog', 'num', 'glow']) mix(k, BREW[k], inB); e.numA = lerp(e.numA, 0.55, inB); }
    return o;
  }
}
const BREW = { top: hex('#f4ece0'), bot: hex('#e2d3bb'), fog: hex('#ebdfcb'), num: hex('#d3bd9b'), glow: hex('#2c261c') };
const ht = C([[25, '#e6ecda'], [150, '#e3dcae'], [185, '#c08a4e'], [200, '#6b3517'], [212, '#3a1a0c'], [240, '#130807']]), hb = C([[25, '#bccaa6'], [150, '#b5a868'], [185, '#85532a'], [200, '#3d1b0b'], [212, '#1d0c06'], [240, '#090403']]), hn = C([[25, '#9db184'], [150, '#a8984f'], [185, '#6d3d18'], [200, '#e58a4a'], [224, '#e0602c'], [240, '#8c2c16']]), hg = C([[25, '#3a3d30'], [185, '#4a2a10'], [205, '#4c1e0a'], [228, '#5a1a08'], [240, '#3a0c04']]);
export const heatWorld = (t) => ({ top: ht(t).slice(), bot: hb(t).slice(), fog: ht(t).slice(), num: hn(t).slice(), glow: hg(t).slice() });
export const themeWorld = (t) => { const c = hex(t.bg), n = hex(t.number); return { top: c.map((v) => v * (t.dark ? 1.12 : 1.05)), bot: c.map((v) => v * (t.dark ? 0.72 : 0.83)), fog: c, num: n, glow: c.map((v) => v * (t.dark ? 0.35 : 0.05)) }; };
export { beanRgb, smooth };
