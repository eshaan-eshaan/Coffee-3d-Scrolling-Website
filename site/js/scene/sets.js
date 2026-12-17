// The sets the beans fall through: roaster drum and cooling tray, modelled in code. (The cup is a photograph: see photo.js.)
import * as THREE from '../../vendor/three.js';
import { rng } from '../util.js';
import { DRUM, TRAY } from './layout.js';

const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
export function tex(c, { srgb = true, repeat } = {}) {
  const t = new THREE.CanvasTexture(c); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); } return t;
}
const lathe = (pts, seg = 96) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg);

/** Perforated steel. Returns colour and glow maps for one tile of staggered holes. */
function perf(size = 128, hole = 0.2) {
  const [a, x] = canvas(size, size), [b, y] = canvas(size, size);
  x.fillStyle = '#b9afa6'; x.fillRect(0, 0, size, size); y.fillStyle = '#000'; y.fillRect(0, 0, size, size);
  for (const [u, v] of [[0.25, 0.25], [0.75, 0.75]]) {
    const cx = u * size, cy = v * size, r = hole * size;
    let g = x.createRadialGradient(cx, cy, r * 0.8, cx, cy, r * 1.25); g.addColorStop(0, '#14100d'); g.addColorStop(0.5, '#3b332d'); g.addColorStop(1, 'rgba(185,175,166,0)'); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r * 1.25, 0, 7); x.fill();
    g = y.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, '#fff'); g.addColorStop(0.6, '#ffb066'); g.addColorStop(1, '#000'); y.fillStyle = g; y.beginPath(); y.arc(cx, cy, r, 0, 7); y.fill();
  }
  return [a, b];
}
/** Makes a material's glow stronger toward the floor of the drum, where the burner is. */
function burner(m) {
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <project_vertex>', '#include <project_vertex>\nvW = (modelMatrix * vec4(transformed, 1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= mix(.22, 1.5, smoothstep(6.5, -7., vW.y)) * mix(.5, 1.15, smoothstep(-16., -29., vW.z));');
  };
  return m;
}

export class Drum {
  constructor(tier) {
    const G = this.group = new THREE.Group(), R = DRUM.r, len = DRUM.front - DRUM.back, seg = tier.name === 'low' ? 64 : 120;
    const [pc, pe] = perf();
    const spin = this.spin = new THREE.Group(); G.add(spin);
    this.wallMat = burner(new THREE.MeshStandardMaterial({ side: THREE.BackSide, color: 0x8d7a6c, metalness: 0.75, roughness: 0.46, map: tex(pc, { repeat: [44, 14] }), emissiveMap: tex(pe, { repeat: [44, 14] }), emissive: 0xff5a14, emissiveIntensity: 0 }));
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(R, R, len, seg, 1, true), this.wallMat); wall.rotation.x = Math.PI / 2; wall.position.z = (DRUM.front + DRUM.back) / 2; spin.add(wall);
    // back plate: the hottest thing in the film
    const [bc, b] = canvas(1024, 1024), C = 512;
    b.fillStyle = '#000'; b.fillRect(0, 0, 1024, 1024);
    let g = b.createRadialGradient(C, C, 20, C, C, 512); g.addColorStop(0, '#5a2a10'); g.addColorStop(0.45, '#2a1006'); g.addColorStop(1, '#0a0402'); b.fillStyle = g; b.fillRect(0, 0, 1024, 1024);
    for (let ring = 2; ring < 13; ring++) { const n = Math.round(ring * 7.2), rr = ring * 37; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + ring * 0.21, x = C + Math.cos(a) * rr, y = C + Math.sin(a) * rr; g = b.createRadialGradient(x, y, 0, x, y, 12); g.addColorStop(0, '#ffe2b8'); g.addColorStop(0.45, '#ff9a48'); g.addColorStop(1, 'rgba(120,30,0,0)'); b.fillStyle = g; b.fillRect(x - 13, y - 13, 26, 26); } }
    this.backMat = new THREE.MeshStandardMaterial({ color: 0x2a211b, metalness: 0.7, roughness: 0.5, emissive: 0xff7a2c, emissiveMap: tex(bc), emissiveIntensity: 0 });
    const back = new THREE.Mesh(new THREE.CircleGeometry(R, seg), this.backMat); back.position.z = DRUM.back + 0.05; spin.add(back);
    const steel = this.steel = new THREE.MeshStandardMaterial({ color: 0x6f645b, metalness: 0.85, roughness: 0.38 });
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2, f = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.16, len - 0.6), steel); f.position.set(Math.cos(a) * (R - 0.42), Math.sin(a) * (R - 0.42), wall.position.z); f.rotation.z = a; spin.add(f); }
    // faceplate with the brand lettered around the mouth
    const S = tier.name === 'low' ? 1024 : 2048, [fc, f] = canvas(S, S), [fb, fbx] = canvas(S, S), k = S / 2048;
    f.fillStyle = '#23241f'; f.fillRect(0, 0, S, S); fbx.fillStyle = '#888'; fbx.fillRect(0, 0, S, S);
    const r0 = rng(4); for (let i = 0; i < 9000; i++) { const v = r0.range(-1, 1); f.fillStyle = v > 0 ? `rgba(255,255,255,${v * 0.035})` : `rgba(0,0,0,${-v * 0.1})`; f.fillRect(r0() * S, r0() * S, 3, 3); }
    const ringText = (ctx, text, rad, px, weight, color, gap, top) => {
      ctx.save(); ctx.translate(S / 2, S / 2); ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `${weight} ${px * k}px "Plus Jakarta Sans", sans-serif`;
      const w = [...text].map((ch) => ctx.measureText(ch).width + gap * k), tot = w.reduce((a, c) => a + c, 0); let a = -tot / 2 / (rad * k);
      [...text].forEach((ch, i) => { const half = w[i] / 2 / (rad * k); a += half; ctx.save(); ctx.rotate(top ? a : -a); ctx.translate(0, (top ? -1 : 1) * rad * k); ctx.fillText(ch, 0, 0); ctx.restore(); a += half; }); ctx.restore();
    };
    const mid = 1024 * ((R + DRUM.outer) / 2 / DRUM.outer);
    for (const [ctx, c1, c2] of [[f, '#d9a071', '#a58a72'], [fbx, '#fff', '#ddd']]) { ringText(ctx, 'BREWERS COFFEE', mid, 168, 800, c1, 34, true); ringText(ctx, 'ROASTED TO THE SECOND', mid, 78, 600, c2, 30, false); }
    const face = new THREE.Mesh(new THREE.RingGeometry(R, DRUM.outer, seg, 1), new THREE.MeshStandardMaterial({ map: tex(fc), bumpMap: tex(fb, { srgb: false }), bumpScale: 3, metalness: 0.35, roughness: 0.55 })); face.position.z = DRUM.front; G.add(face);
    const copper = this.copper = new THREE.MeshStandardMaterial({ color: 0xc47a4a, metalness: 1, roughness: 0.28 });
    const lip = new THREE.Mesh(new THREE.TorusGeometry(R + 0.02, 0.26, 20, seg), copper), rim = new THREE.Mesh(new THREE.TorusGeometry(DRUM.outer, 0.2, 16, seg), copper); lip.position.z = rim.position.z = DRUM.front + 0.02; G.add(lip, rim);
    const bolts = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.17, 0.17, 0.22, 6), steel, 24), M = new THREE.Matrix4(), q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2), one = new THREE.Vector3(1, 1, 1);
    for (let i = 0; i < 24; i++) { const a = ((i + 0.5) / 24) * Math.PI * 2; bolts.setMatrixAt(i, M.compose(new THREE.Vector3(Math.cos(a) * (DRUM.outer - 0.5), Math.sin(a) * (DRUM.outer - 0.5), DRUM.front + 0.08), q, one)); } G.add(bolts);
    const shell = new THREE.Mesh(new THREE.CylinderGeometry(DRUM.outer - 0.1, DRUM.outer - 0.1, len + 1, seg, 1, true), new THREE.MeshStandardMaterial({ color: 0x1d1e1a, metalness: 0.4, roughness: 0.6 })); shell.rotation.x = Math.PI / 2; shell.position.z = wall.position.z - 0.5; G.add(shell);
  }
  update(phase, heat, flash) { this.spin.rotation.z = phase * 2.6; this.wallMat.emissiveIntensity = heat * 0.95 + flash; this.backMat.emissiveIntensity = heat * 1.05 + flash; }
}

export class Tray {
  constructor(tier) {
    const G = this.group = new THREE.Group(); G.position.set(0, TRAY.y, TRAY.z); const R = TRAY.r, seg = tier.name === 'low' ? 64 : 120;
    const [pc] = perf(128, 0.17), steel = new THREE.MeshStandardMaterial({ color: 0xd2ccc4, metalness: 0.9, roughness: 0.34 });
    const plate = new THREE.Mesh(new THREE.CircleGeometry(R, seg), new THREE.MeshStandardMaterial({ color: 0xe6e0d8, map: tex(pc, { repeat: [26, 26] }), metalness: 0.75, roughness: 0.42, side: THREE.DoubleSide })); plate.rotation.x = -Math.PI / 2; plate.receiveShadow = true; G.add(plate);
    const rim = new THREE.Mesh(lathe([[R, -0.5], [R, 1.2], [R + 0.16, 1.36], [R + 0.42, 1.36], [R + 0.55, 1.2], [R + 0.55, -0.9], [R - 0.2, -0.9], [R - 0.2, -0.5]], seg), steel); rim.material.side = THREE.DoubleSide; rim.castShadow = rim.receiveShadow = true; G.add(rim);
    const copper = new THREE.MeshStandardMaterial({ color: 0xc47a4a, metalness: 0.95, roughness: 0.3, side: THREE.DoubleSide });
    const arms = this.arms = new THREE.Group(); G.add(arms);
    const hub = new THREE.Mesh(lathe([[0, 1.5], [0.35, 1.48], [0.6, 1.3], [0.72, 0.95], [0.78, 0.1], [0.9, 0.02]], 48), copper); hub.castShadow = true; arms.add(hub);
    for (let i = 0; i < 3; i++) { const a = new THREE.Group(); a.rotation.y = (i / 3) * Math.PI * 2; const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, R - 0.7, 16), copper); bar.rotation.z = Math.PI / 2; bar.position.set((R - 0.7) / 2 + 0.3, 0.98, 0); bar.castShadow = true; a.add(bar); for (let j = 0; j < 3; j++) { const p = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.8, 0.09), steel); p.position.set(2 + j * 1.9, 0.5, 0); p.rotation.y = 0.5; p.castShadow = true; a.add(p); } arms.add(a); }
  }
  update(angle) { this.arms.rotation.y = -angle; }
}
