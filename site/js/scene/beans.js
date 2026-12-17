// The swarm of beans (photographs, see photo.js), whose every position is a function of T (scroll) plus a little ambient time, and the chaff.
import * as THREE from '../../vendor/three.js';
import { clamp, lerp, rng, smooth, sstep, win } from '../util.js';
import { beanRgb } from '../roast.js';
import { BeanSprites } from './photo.js';
import { BAG, CUP, DRUM, LAB, TRAY } from './layout.js';

const linear = (v) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)), END = [25, 205].map((t) => beanRgb(t).map(linear));   // the roast colour of the two photographs
const TAU = Math.PI * 2, stag = (T, a, b, d, k) => smooth((((T - a) / (b - a)) - d * k) / (1 - k));
const UP = new THREE.Vector3(0, 1, 0), RIGHT = new THREE.Vector3(1, 0, 0);

export class Swarm {
  constructor(tier) {
    this.n = tier.beans; this.sprites = new BeanSprites(tier);
    const g = new THREE.PlaneGeometry(1, 1); g.setAttribute('aCell', new THREE.InstancedBufferAttribute(Float32Array.from({ length: this.n }, (_, i) => (i * 7) % 16), 1));   // each bean is one of 16 photographs
    this.angle = new THREE.InstancedBufferAttribute(new Float32Array(this.n), 1); this.angle.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aAngle', this.angle);
    const m = this.mesh = new THREE.InstancedMesh(g, this.sprites.mat, this.n); m.customDepthMaterial = this.sprites.depth;
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.castShadow = false;
    m.setColorAt(0, new THREE.Color(1, 1, 1)); m.instanceColor.setUsage(THREE.DynamicDrawUsage);
    this.shop = Math.min(150, this.n);
    this.phase = 0; this.tray = 0; this.orbit = 0; this.colorKey = '';
    const r = rng(11); this.b = [];
    for (let i = 0; i < this.n; i++) {
      const b = { s: r.range(0.78, 1.18), d1: r(), d2: r(), d3: r(), j: r.range(-1, 1), o: r(), k: r() };
      // cloud: an open ellipsoid of beans that keeps clear of the hero bean and the lens
      let x, y, z; do { x = r.range(-15, 15); y = r.range(-8.5, 8.5); z = r.range(-12, 7); } while (Math.hypot(x / 1.5, y) < 3.4 || (z > 2 && Math.hypot(x, y) < 6.5) || (y < -1.5 && z > -7));   // the low foreground stays free for the headline
      b.c = [x, y, z];
      b.dr = r.range(3.7, 6.25); b.dz = r.range(DRUM.back + 1.2, DRUM.front - 1.2); b.sp = r.range(0.85, 1.2); b.zb = r.range(DRUM.back + 1, -23.4);
      const rr = 1.5 + 5.2 * Math.sqrt((i + 0.5) / this.n); b.tr = rr; b.ta = i * 2.399963; b.ty = 0.32 + (this.n > 300 ? r() ** 2 * 0.5 : r() * 0.2);
      b.jx = r.range(-1.5, 1.5); b.jz = r.range(-0.45, 0.45);
      b.oa = r() * TAU; b.ox = r.range(5.4, 10.5); b.oz = r.range(3.5, 8); b.oy = r.range(-6, 6.4);
      const [i0, n0, sh] = i < 16 ? [0, 16, 0.36] : i < 60 ? [16, 44, 0.68] : [60, 90, 1], ph = Math.acos(clamp(1 - (2 * (i - i0 + 0.5)) / n0, -1, 1)), la = i * 2.399963;   // three shells of evenly spaced beans
      b.l = [Math.sin(ph) * Math.cos(la) * LAB.r * sh, Math.cos(ph) * LAB.r * sh, Math.sin(ph) * Math.sin(la) * LAB.r * sh];
      const ta = r() * TAU, tr = r.range(6.4, 15); b.t = [Math.cos(ta) * tr, 0.26, Math.sin(ta) * tr * 0.8 - 1];
      b.q = new THREE.Quaternion().setFromEuler(new THREE.Euler(r() * TAU, r() * TAU, r() * TAU));
      b.ax = new THREE.Vector3(r.range(-1, 1), r.range(-1, 1), r.range(-1, 1)).normalize(); b.w = r.range(0.4, 1.1);
      b.rest = new THREE.Quaternion().setFromAxisAngle(UP, r() * TAU).multiply(new THREE.Quaternion().setFromAxisAngle(RIGHT, r() < 0.55 ? Math.PI + r.range(-0.25, 0.25) : r.range(-0.25, 0.25)));
      this.b.push(b);
    }
    this.P = new THREE.Vector3(); this.Q = new THREE.Quaternion(); this.q2 = new THREE.Quaternion(); this.S = new THREE.Vector3(); this.M = new THREE.Matrix4(); this.col = new THREE.Color(); this.rgb = [0, 0, 0];
  }
  drum(b, out, clear = 0) {                                                          // riding up the wall, then cascading back down
    const f = (this.phase * b.sp + b.o) % 1, A0 = -1.95, A1 = 0.62, z = lerp(b.dz, b.zb, clear);
    if (f < 0.62) { const a = lerp(A0, A1, f / 0.62); out.set(Math.cos(a) * b.dr, Math.sin(a) * b.dr, z); }
    else { const u = (f - 0.62) / 0.38; out.set(lerp(Math.cos(A1), Math.cos(A0), u) * b.dr, lerp(Math.sin(A1), Math.sin(A0), u * u * 0.6 + u * 0.4) * b.dr + 2.4 * u * (1 - u), z); }
  }
  /** st: { temp, crackle, labTemp, labScale, textSide } */
  update(T, time, dt, st) {
    this.phase += dt * 0.3 * st.spin; this.tray += dt * 0.35; this.orbit += dt * 0.05;
    const { P, Q, q2, S, M } = this, film = T < 5.74, count = film ? this.n : this.shop;
    this.mesh.count = count;
    const D = this._D ||= new THREE.Vector3();
    for (let i = 0; i < count; i++) {
      const b = this.b[i]; let sc = b.s, spin = time * b.w * 0.5, rest = 0;
      if (film) {
        const w1 = stag(T, 0.45, 1.9, b.d1, 0.5), w2 = T > 3.9 ? stag(T, 3.96, 4.74, b.d2, 0.62) : 0, w3 = T > 4.95 ? stag(T, 5.0, 5.62, b.d3, 0.64) : 0;
        if (w1 < 1) {
          P.set(b.c[0], b.c[1] + Math.sin(time * 0.5 + b.o * 9) * 0.22, b.c[2]);
          if (w1 > 0) {
            this.drum(b, D); const wx = smooth(Math.min(1, w1 * 1.7)), x = lerp(P.x, D.x, wx), y = lerp(P.y, D.y, wx), a = 3.1 * Math.sin(Math.PI * w1) * (1 - w1 * 0.4), c = Math.cos(a), s = Math.sin(a);
            P.set(x * c - y * s, x * s + y * c, lerp(P.z, D.z, w1));
          }
        } else this.drum(b, P, st.clear);
        spin += w1 * this.phase * 9 * b.w;
        if (st.crackle > 0 && w1 >= 1 && w2 === 0) { const f = (time * 0.42 + b.k * 7) % 1; if (f < 0.12) { const p = Math.sin((f / 0.12) * Math.PI) * st.crackle; P.x -= P.x * 0.16 * p; P.y -= P.y * 0.16 * p - 0.5 * p; sc *= 1 + 0.18 * p; } }
        if (w2 > 0) {
          const a = b.ta + this.tray * 0.5, rx = Math.cos(a) * b.tr, rz = TRAY.z + Math.sin(a) * b.tr, ry = TRAY.y + b.ty, lx = clamp(P.x * 0.45, -2.6, 2.6), ly = -6.5, lz = DRUM.front + 1.9;
          if (w2 < 0.34) { const u = smooth(w2 / 0.34); P.set(lerp(P.x, lx, u), lerp(P.y, ly, u), lerp(P.z, lz, u)); }
          else { const v = (w2 - 0.34) / 0.66, f = Math.pow(v, 1.75); P.set(lerp(lx, rx, v), lerp(ly, ry, f) + (v > 0.9 ? Math.sin(((v - 0.9) / 0.1) * Math.PI) * 0.35 : 0), lerp(lz, rz, smooth(v))); rest = smooth((v - 0.86) / 0.14); }
        }
        if (w3 > 0) {
          if (w3 < 0.4) { const u = smooth(w3 / 0.4); P.set(lerp(P.x, b.jx * 0.5, u), lerp(P.y, TRAY.y - 0.6, u * u), lerp(P.z, TRAY.z + b.jz, u)); }
          else { const v = (w3 - 0.4) / 0.6; P.set(lerp(b.jx * 0.5, b.jx, v), lerp(TRAY.y - 0.6, BAG.y - 0.6, Math.pow(v, 1.7)), BAG.z + b.jz); if (v > 0.94) sc *= 1 - smooth((v - 0.94) / 0.06); }
          rest *= 1 - smooth(w3 / 0.3); spin += w3 * 5;
        }
        sc *= 1 + 0.16 * sstep(150, 206, st.temp);                                // beans really do swell in the roast
      } else {
        const fall = stag(T, 7.0, 7.36, b.d1, 0.5), land = T > 7.6 ? stag(T, 7.7, 8.3, b.d2, 0.5) : 0, orbiting = i < 84;
        const a = b.oa + this.orbit * (0.7 + b.k * 0.6) + st.kick * 2.4, ox = Math.cos(a) * b.ox, oz = Math.sin(a) * b.oz;
        P.set(ox, BAG.y + b.oy + Math.sin(time * 0.5 + b.o * 9) * 0.25, BAG.z + oz);
        let o = orbiting ? sstep(5.78 + b.d3 * 0.12, 5.98 + b.d3 * 0.12, T) : 0;
        if (oz > 0) o *= 1 - win(ox, -5, -3.6, 3.6, 5) * sstep(0, 1.2, oz);             // never in front of the label
        if (st.textSide < 0) o *= sstep(st.left - 0.9, st.left + 0.5, ox); else o *= sstep(-5.6, -4, b.oy) * (1 - sstep(4, 5, b.oy));       // nor behind the words
        sc *= lerp(o, 0.98, smooth(fall * 1.6)) * (orbiting ? 1 : sstep(0, 0.4, fall));
        if (fall > 0) {
          // cracking beans pop now and then, one at a time, like the real thing: a short soft hop every few seconds, never a buzz
          const ry = time * 0.16, c = Math.cos(ry), s = Math.sin(ry), k = st.labScale, pop = st.labShake * Math.pow(Math.max(0, Math.sin(time * 1.6 + b.o * 37)), 24);
          const lx = (b.l[0] * c - b.l[2] * s) * k + pop * 0.018 * Math.sin(b.o * 91), lz = (b.l[0] * s + b.l[2] * c) * k, ly = LAB.y + b.l[1] * k + pop * 0.06;
          P.set(lerp(P.x, lx, smooth(fall)), lerp(P.y, ly, Math.pow(fall, 1.7)), lerp(P.z, LAB.z + lz, smooth(fall)));
          sc *= lerp(1, k, smooth(fall)) * (1 + 0.16 * sstep(150, 206, st.labTemp) * smooth(fall));
        }
        if (land > 0) {
          const v = land; P.set(lerp(P.x, b.t[0], smooth(v)), lerp(P.y, CUP.y + b.t[1], Math.pow(v, 1.7)), lerp(P.z, CUP.z + b.t[2], smooth(v)));
          rest = smooth((v - 0.85) / 0.15); if (i > 74 || (st.textSide < 0 && b.t[0] < -7.4)) sc *= 1 - smooth(v * 2.2);
        }
      }
      // a photograph faces the camera, so the tumble becomes a turn in its own plane, which settles when the bean comes to rest
      this.angle.array[i] = lerp(b.o * 43.98 + spin * 0.4, b.k * TAU + (film ? -this.tray * 0.5 : 0), rest);
      Q.identity(); S.setScalar(Math.max(sc, 0.0001)); M.compose(P, Q, S); this.mesh.setMatrixAt(i, M);
    }
    this.mesh.instanceMatrix.needsUpdate = true; this.angle.needsUpdate = true;
    this.paint(st.beanTemp, st.spread, count);
  }
  /** The green and the roasted photographs are blended by temperature; each bean's colour shift then follows the roast colour curve,
   *  measured against the same blend of its two ends, so a bean is exactly the photograph at 25° and at 205°. */
  paint(temp, spread, count) {
    const key = `${temp.toFixed(1)}|${spread}|${count}`; if (key === this.colorKey) return; this.colorKey = key;
    const k = sstep(120, 200, temp), D = [0, 1, 2].map((c) => lerp(END[0][c], END[1][c], k)); this.sprites.u.uMix.value = k;
    for (let i = 0; i < count; i++) {
      const b = this.b[i], t = temp + b.j * spread * sstep(60, 150, temp); beanRgb(t, this.rgb);
      const l = 1 + b.j * 0.09, f = (c) => clamp((linear(this.rgb[c]) * l) / D[c], 0.04, 2.2); this.col.setRGB(f(0), f(1), f(2)); this.mesh.setColorAt(i, this.col);
    }
    this.mesh.instanceColor.needsUpdate = true;
  }
}

/** Chaff: the papery skin that bursts off at first crack. Frozen mid-air by the scroll, so it plays forwards and backwards. */
export class Chaff {
  constructor(n = 90) {
    const g = new THREE.PlaneGeometry(0.2, 0.085, 5, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.05 * Math.cos(p.getX(i) * 15) + p.getY(i) * p.getY(i) * 6); g.computeVertexNormals();
    // a torn, papery flake rather than a rectangle: a ragged outline cut out of the plane
    const c = document.createElement('canvas'); c.width = 128; c.height = 64; const x = c.getContext('2d'), rr = rng(41); x.fillStyle = '#000'; x.fillRect(0, 0, 128, 64); x.fillStyle = '#fff'; x.beginPath();
    for (let i = 0; i < 28; i++) { const a = (i / 28) * TAU, j = rr.range(0.55, 1); x.lineTo(64 + Math.cos(a) * 60 * j * (0.75 + 0.25 * Math.cos(a * 3)), 32 + Math.sin(a) * 28 * rr.range(0.6, 1)); } x.closePath(); x.fill();
    const cut = new THREE.CanvasTexture(c); cut.colorSpace = THREE.NoColorSpace;
    this.mesh = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: 0xe9d7b3, roughness: 0.95, side: THREE.DoubleSide, alphaMap: cut, alphaTest: 0.5, emissive: 0x5a2a0c, emissiveIntensity: 0.12 }), n);
    this.mesh.frustumCulled = false; const r = rng(23);
    this.f = Array.from({ length: n }, () => { const a = r() * TAU, e = r.range(0.15, 1); return { d: new THREE.Vector3(Math.cos(a) * e, Math.sin(a) * e, r.range(-0.5, 0.75)).normalize(), v: r.range(1.2, 4.6), s: r.range(0.4, 1.15), ax: new THREE.Vector3(r.range(-1, 1), r.range(-1, 1), r.range(-1, 1)).normalize(), w: r.range(-9, 9), x0: r.range(-1, 1) }; });
    this.P = new THREE.Vector3(); this.Q = new THREE.Quaternion(); this.S = new THREE.Vector3(); this.M = new THREE.Matrix4();
  }
  update(e, origin, time) {
    this.mesh.visible = e > 0.001 && e < 0.999; if (!this.mesh.visible) return;
    const k = 1 - Math.exp(-3.4 * e), fade = smooth(e * 14) * (1 - sstep(0.72, 1, e));
    this.f.forEach((f, i) => {
      this.P.copy(f.d).multiplyScalar(f.v * k); this.P.x += f.x0; this.P.y -= 2.2 * e * e - Math.sin(time + i) * 0.05; this.P.add(origin);
      this.Q.setFromAxisAngle(f.ax, f.w * k + time * 0.25 * f.s); this.S.setScalar(f.s * 0.75 * fade + 1e-4); this.mesh.setMatrixAt(i, this.M.compose(this.P, this.Q, this.S));
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
