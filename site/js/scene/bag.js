// The coffee bag: one soft pouch that can be open (being filled) or sealed, with a label drawn from site.config.js.
import * as THREE from '../../vendor/three.js';
import { lerp, rng, smooth, sstep } from '../util.js';
import { BAG } from './layout.js';

const sp = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e);
function pouch(open, nu, nv) {
  const pos = [], uv = [], idx = [], groups = [], W = BAG.w / 2, H = BAG.h;
  for (let half = 0; half < 2; half++) {                                        // 0 = front (label), 1 = back
    const base = pos.length / 3, start = idx.length;
    for (let j = 0; j <= nv; j++) {
      const v = j / nv, y = (v - 0.5) * H;
      const round = v < 0.05 ? Math.sqrt(Math.max(0, 1 - ((0.05 - v) / 0.05) ** 2)) : 1;
      let d = 1.72 * (1 - sstep(0.16, open ? 1.35 : 0.91, v) * (open ? 0.5 : 0.972)) * lerp(0.82, 1, round) * (0.86 + 0.14 * sstep(0, 0.14, v));
      let w = W * (lerp(0.955, 1, round) - 0.022 * Math.sin(v * Math.PI)); if (open) w *= 1 - 0.15 * sstep(0.45, 1, v);
      const e = lerp(0.6, 1.05, sstep(0, 0.8, v));
      for (let i = 0; i <= nu; i++) {
        const a = Math.PI * (1 - i / nu), c = Math.cos(a), s = Math.sin(a); let x = w * sp(c, 0.82), z = d * Math.pow(s, e);
        const edge = 1 - Math.abs(c), soft = sstep(0, 0.35, edge) * (1 - sstep(0.86, 0.94, v));
        z += soft * (0.055 * Math.sin(x * 1.7 + y * 2.3) * Math.sin(y * 1.1 - x * 0.7 + half * 2) + 0.05 * sstep(0.45, 0.82, v) * Math.sin(x * 4.6 + Math.sin(y * 1.6) * 1.4) + 0.07 * (1 - sstep(0.02, 0.2, v)) * Math.sin(x * 3.1 + 1));
        if (half) { x = -x; z = -z; }
        pos.push(x, y, z); uv.push(half ? 1 - (1 - (x / BAG.w + 0.5)) : x / BAG.w + 0.5, v);
        if (half) uv[uv.length - 2] = 1 - (x / BAG.w + 0.5);
      }
    }
    const n = nu + 1; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = base + j * n + i; idx.push(a, a + 1, a + n, a + 1, a + n + 1, a + n); }
    groups.push([start, idx.length - start, half]);
  }
  // the base
  const base = pos.length / 3, start = idx.length, first = [0, (nu + 1) * (nv + 1)]; pos.push(0, -H / 2, 0); uv.push(0.5, 0.01);
  for (const f of first) for (let i = 0; i <= nu; i++) { pos.push(pos[(f + i) * 3], pos[(f + i) * 3 + 1], pos[(f + i) * 3 + 2]); uv.push(0.5, 0.01); }
  for (let i = 0; i < 2 * (nu + 1) - 1; i++) idx.push(base, base + 2 + i, base + 1 + i); groups.push([start, idx.length - start, 1]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  for (const [s, c, m] of groups) g.addGroup(s, c, m); return g;
}

function film(ctx, W, H) {                                                        // the bare, matte cream film both sides share
  ctx.fillStyle = '#eae3d4'; ctx.fillRect(0, 0, W, H); const r = rng(8);
  for (let i = 0; i < 5000; i++) { ctx.fillStyle = `rgba(90,70,45,${r.range(0, 0.035)})`; ctx.fillRect(r() * W, r() * H, 2, 2); }
  for (let i = 0; i < 9; i++) { ctx.fillStyle = i % 2 ? 'rgba(80,62,42,.10)' : 'rgba(255,255,255,.35)'; ctx.fillRect(0, H * (0.012 + i * 0.0085), W, H * 0.0045); }
  ctx.fillStyle = 'rgba(70,54,38,.2)'; ctx.fillRect(0, H * 0.098, W, 2); ctx.fillRect(0, H * 0.052, W * 0.028, H * 0.006); ctx.fillRect(W * 0.972, H * 0.052, W * 0.028, H * 0.006);
}
const spaced = (c, t, x, y, gap, align = 'left') => { const w = [...t].reduce((a, ch) => a + c.measureText(ch).width + gap, -gap); let X = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x; c.textAlign = 'left'; for (const ch of t) { c.fillText(ch, X, y); X += c.measureText(ch).width + gap; } return w; };
const beanMark = (c, x, y, s, ink, cut) => { c.save(); c.translate(x, y); c.rotate(-0.38); c.fillStyle = ink; c.beginPath(); c.ellipse(0, 0, s * 0.72, s, 0, 0, 7); c.fill(); c.strokeStyle = cut; c.lineWidth = s * 0.2; c.lineCap = 'round'; c.beginPath(); c.moveTo(-s * 0.1, -s * 0.86); c.bezierCurveTo(s * 0.34, -s * 0.3, -s * 0.34, s * 0.3, s * 0.1, s * 0.86); c.stroke(); c.restore(); };

/** The label artwork. bare: ink only, on a transparent canvas, for printing onto the photographed pouch. */
export function label(o, W, bare = false) {
  const H = Math.round(W * BAG.h / BAG.w), c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), k = W / 1120, L = 130 * k, R = W - L, t = o.theme;
  if (!bare) film(x, W, H);
  x.fillStyle = t.banner; x.fillRect(L, 430 * k, R - L, 178 * k); x.fillStyle = t.bannerInk;
  x.font = `700 ${52 * k}px "Plus Jakarta Sans", sans-serif`; const w = spaced(x, 'BREWERS COFFEE', W / 2 + 34 * k, 524 * k, 9 * k, 'center'); beanMark(x, W / 2 + 34 * k - w / 2 - 44 * k, 505 * k, 25 * k, t.bannerInk, t.banner);
  x.globalAlpha = 0.85; x.font = `400 ${21 * k}px "IBM Plex Mono", monospace`; spaced(x, 'SINGLE ORIGIN · ROASTED TO THE SECOND', W / 2, 572 * k, 3 * k, 'center'); x.globalAlpha = 1;
  x.fillStyle = '#231a13'; x.font = `600 ${116 * k}px "Playfair Display", serif`; x.textAlign = 'left'; x.fillText(o.country, L, 756 * k); const cw = x.measureText(o.country).width;
  x.fillStyle = '#4a3a2c'; x.font = `italic 400 ${72 * k}px "Playfair Display", serif`; x.fillText(o.region, L + cw + 24 * k, 756 * k);
  x.fillStyle = '#3a2c20'; x.font = `600 ${31 * k}px "IBM Plex Mono", monospace`; spaced(x, `${o.process} · ${o.altitude} · arabica`.toUpperCase(), L, 818 * k, 2.6 * k);
  x.fillStyle = '#362b22'; x.font = `italic 400 ${48 * k}px "Playfair Display", serif`; x.fillText(o.notes.join(' · '), L, 892 * k);
  x.fillStyle = 'rgba(35,26,19,.2)'; x.fillRect(L, 946 * k, R - L, 2 * k); x.fillStyle = '#4a3a2c'; x.font = `600 ${26 * k}px "IBM Plex Mono", monospace`; spaced(x, 'ROAST CURVE', L, 996 * k, 3 * k); spaced(x, `DROP ${o.drop}°`, R, 996 * k, 3 * k, 'right');
  const X0 = L + 34 * k, X1 = R, Y0 = 1262 * k, Y1 = 1040 * k, curve = (u) => [X0 + (X1 - X0) * u, Y0 - (Y0 - Y1) * (0.04 + Math.pow(u, 0.62) * 0.94)];
  x.strokeStyle = 'rgba(35,26,19,.35)'; x.lineWidth = 3 * k; x.beginPath(); x.moveTo(X0, Y1); x.lineTo(X0, Y0); x.lineTo(X1, Y0); x.stroke();
  x.setLineDash([8 * k, 8 * k]); x.beginPath(); const yc = Y0 - (Y0 - Y1) * ((196 - 25) / 215); x.moveTo(X0, yc); x.lineTo(X1, yc); x.stroke(); x.setLineDash([]);
  x.strokeStyle = '#231a13'; x.lineWidth = 7 * k; x.beginPath(); for (let i = 0; i <= 60; i++) { const [a, b] = curve(i / 60); i ? x.lineTo(a, b) : x.moveTo(a, b); } x.stroke();
  const [dx, dy] = curve(Math.pow((o.drop - 25) / 215 / 0.94 - 0.04, 1 / 0.62)); x.fillStyle = t.banner; x.beginPath(); x.arc(dx, dy, 17 * k, 0, 7); x.fill(); x.strokeStyle = '#eae3d4'; x.lineWidth = 5 * k; x.stroke();
  x.fillStyle = '#2a2018'; x.font = `600 ${46 * k}px "IBM Plex Mono", monospace`; x.textAlign = 'left'; x.fillText(`${o.grams} g`, L, 1420 * k); x.fillStyle = '#6a5a4b'; x.font = `400 ${24 * k}px "IBM Plex Mono", monospace`; spaced(x, 'WHOLE BEAN', R, 1416 * k, 3 * k, 'right');
  return c;
}
function backArt(W) { const H = Math.round(W * BAG.h / BAG.w), c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); film(x, W, H); beanMark(x, W / 2, H * 0.45, W * 0.1, '#3a2c20', '#eae3d4'); x.fillStyle = '#3a2c20'; x.font = `700 ${W * 0.05}px "Plus Jakarta Sans", sans-serif`; spaced(x, 'BREWERS COFFEE', W / 2, H * 0.62, W * 0.01, 'center'); return c; }

export class Bag {
  constructor(tier, origins) {
    const G = this.group = new THREE.Group(); G.position.set(0, BAG.y, BAG.z); this.origins = origins; this.tier = tier; this.maps = [];
    const lo = tier.name === 'low', nu = lo ? 40 : 72, nv = lo ? 48 : 96, g = pouch(false, nu, nv), o = pouch(true, nu, nv);
    g.morphAttributes.position = [o.attributes.position]; g.morphAttributes.normal = [o.attributes.normal];
    const mat = (map) => tier.physical ? new THREE.MeshPhysicalMaterial({ map, roughness: 0.74, clearcoat: 0.14, clearcoatRoughness: 0.5, envMapIntensity: 0.55, specularIntensity: 0.5, color: 0xf2eee8, side: THREE.DoubleSide }) : new THREE.MeshStandardMaterial({ map, roughness: 0.75, envMapIntensity: 0.55, side: THREE.DoubleSide });
    this.front = mat(this.map(0)); const b = new THREE.CanvasTexture(backArt(lo ? 320 : 640)); b.colorSpace = THREE.SRGBColorSpace; this.back = mat(b);
    this.mesh = new THREE.Mesh(g, [this.front, this.back]); this.mesh.morphTargetInfluences = [1]; this.mesh.castShadow = this.mesh.receiveShadow = true; G.add(this.mesh);
    const copper = new THREE.MeshStandardMaterial({ color: 0xc07a4e, metalness: 0.9, roughness: 0.35, side: THREE.DoubleSide }); this.valve = new THREE.Mesh(new THREE.LatheGeometry([[0, 0.1], [0.1, 0.1], [0.13, 0.05], [0.2, 0.06], [0.3, 0.1], [0.36, 0.06], [0.38, 0]].map(([a, c]) => new THREE.Vector2(a, c)), 40), copper); this.valve.rotation.x = Math.PI / 2 - 0.24; this.valve.castShadow = true; G.add(this.valve);
    this.floor = new THREE.Mesh(new THREE.PlaneGeometry(70, 70), new THREE.ShadowMaterial({ opacity: 0.3 })); this.floor.rotation.x = -Math.PI / 2; this.floor.position.set(0, BAG.y - BAG.h / 2 - 0.02, BAG.z); this.floor.receiveShadow = true;
    this.shown = 0;
  }
  map(i) { if (!this.maps[i]) { const t = new THREE.CanvasTexture(label(this.origins[i], this.tier.label)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 12; this.maps[i] = t; } return this.maps[i]; }
  /** index of the label facing front, spin in radians, open 0..1, fill bulge */
  update(i, spin, open, lift) {
    if (i !== this.shown) { this.shown = i; this.front.map = this.map(i); }
    this.group.rotation.y = spin; this.group.position.y = BAG.y + lift; this.mesh.morphTargetInfluences[0] = smooth(open);
    this.valve.position.set(0, 2.72, lerp(0.3, 1.34, smooth(open))); this.valve.rotation.x = Math.PI / 2 - lerp(0.26, 0.08, smooth(open));
  }
}
