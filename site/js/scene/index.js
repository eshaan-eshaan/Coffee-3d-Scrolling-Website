// Builds the 3D and runs it. The first frame needs only the beans, so it arrives fast; drum, tray, bag and cup are built and
// compiled straight after it, long before the visitor can scroll to them.
import * as THREE from '../../vendor/three.js';
import { clamp, damp, lerp, sstep } from '../util.js';
import { Governor, openContext } from './quality.js';
import { Chaff, Swarm } from './beans.js';
import { PhotoBag, PhotoBean, PhotoCup, beanLight, photo, turnAt } from './photo.js';
import { Drum, Tray } from './sets.js';
import { Bag, label } from './bag.js';
import { Backdrop, Numeral, Steam } from './air.js';
import { Director, chaffAt, crackAt, flashAt, roastAt, shownAt, themeWorld } from './director.js';
import { BAG, CUP, LAB, TRAY } from './layout.js';

const idle = () => new Promise((r) => (document.hidden ? setTimeout(r, 0) : requestAnimationFrame(() => setTimeout(r, 0))));     // give the page a frame between heavy steps

function softboxes(renderer) {                                                     // a small photo studio for reflections
  const s = new THREE.Scene(), box = (w, h, c, i, p, look = [0, 0, 0]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(...p); m.lookAt(...look); s.add(m); };
  s.add(new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.MeshBasicMaterial({ color: 0x6b6258, side: THREE.BackSide })));
  box(14, 8, 0xfff4e4, 7, [0, 12, 3]); box(5, 13, 0xffe6c8, 5, [-12, 3, 5]); box(3, 13, 0xe6eeff, 4, [12, 2, 4]); box(16, 5, 0xffffff, 1.4, [0, 2, 14]); box(30, 30, 0x2a211a, 1, [0, -10, 0]);
  const p = new THREE.PMREMGenerator(renderer), rt = p.fromScene(s, 0.035); p.dispose(); return rt.texture;
}
const Grade = { uniforms: { tDiffuse: { value: null }, uT: { value: 0 }, uV: { value: 0.3 } }, vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: 'varying vec2 vUv; uniform sampler2D tDiffuse; uniform float uT,uV; float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233))+uT)*43758.5453); } void main(){ vec4 c=texture2D(tDiffuse,vUv); vec2 d=vUv-.5; c.rgb*=1.-uV*smoothstep(.22,.95,dot(d,d)*2.1); c.rgb+=(h(gl_FragCoord.xy)-.5)*.022; gl_FragColor=c; }' };

export async function createScene({ canvas, acts, origins, ui, reduced, slots }) {
  const mark = (n) => { if (new URLSearchParams(location.search).has('timing')) console.warn(`[3d] ${Math.round(performance.now())} ms ${n}`); }; mark('start');
  const { gl, tier } = openContext(canvas), renderer = new THREE.WebGLRenderer({ canvas, context: gl }); mark('graphics context'); await idle();
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(34, 1, 0.2, 400); scene.add(cam); scene.fog = new THREE.Fog(0xffffff, 10, 40); scene.environment = softboxes(renderer);
  mark('renderer + reflections'); await idle(); const dir = new Director(), themes = origins.map((o) => themeWorld(o.theme));
  const back = new Backdrop(); scene.add(back.mesh);
  const key = new THREE.DirectionalLight(0xffffff, 3); key.castShadow = true; key.shadow.mapSize.setScalar(tier.shadow); Object.assign(key.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 60 }); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.05; key.shadow.radius = 5; scene.add(key, key.target);
  const hemi = new THREE.HemisphereLight(0xffffff, 0xb79a78, 1), ember = new THREE.PointLight(0xff6c18, 0, 60, 1.6), ember2 = new THREE.PointLight(0xffa860, 0, 40, 1.8); ember.position.set(0, -5.6, -24); ember2.position.set(1.5, 2.5, -15.5); scene.add(hemi, ember, ember2);
  const hero = new PhotoBean(), swarm = new Swarm(tier), num = new Numeral(), light = { tint: [1, 1, 1], rim: [0, 0, 0] }; scene.add(hero.mesh, swarm.mesh); cam.add(num.group);
  await Promise.all([hero.load(true), swarm.sprites.load(true), photo('mist').then((t) => { back.u.uPhoto.value = t; back.u.uPhotoAsp.value = t.image.width / t.image.height; })]); mark('first photos');
  const set = {};                                                                  // filled in after the first frame

  mark('beans'); let composer, bloom, grade, W = 1, H = 1, dprScale = 1, dirty = false, lastSize = '', rev = 0;
  if (tier.post) {
    composer = new THREE.EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: tier.msaa })); composer.addPass(new THREE.RenderPass(scene, cam));
    bloom = new THREE.UnrealBloomPass(new THREE.Vector2(4, 4), 0.3, 0.7, 0.82); composer.addPass(bloom, undefined); composer.addPass(new THREE.OutputPass()); grade = new THREE.ShaderPass(Grade); composer.addPass(grade);
  }
  function size() {
    W = canvas.clientWidth || innerWidth; H = canvas.clientHeight || innerHeight; const dpr = Math.min(devicePixelRatio || 1, tier.dpr) * dprScale;
    const k = `${W}x${H}@${dpr.toFixed(3)}`; dirty = false;
    if (k !== lastSize) { lastSize = k; rev++; renderer.setPixelRatio(dpr); renderer.setSize(W, H, false); composer?.setPixelRatio(dpr); composer?.setSize(W, H); }
    back.u.uAsp.value = W / H; dir.layout({ w: W, h: H, slots: slots(W, H) });
  }
  // Resizing wipes the canvas to black, so it only ever happens right before a frame is drawn, never after one.
  size(); acts.onMeasure(() => { dirty = true; });
  const render = () => (composer ? composer.render() : renderer.render(scene, cam));

  const BC = new THREE.Vector3(), CC = new THREE.Vector3(), V = new THREE.Vector3(), LK = new THREE.Vector3(), O = new THREE.Vector3(), E = new THREE.Euler(), state = { T: 0, q: 0, shown: 25, beanTemp: 25 };
  let time = 0, fillV = 0, pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  if (!reduced && matchMedia('(hover: hover) and (pointer: fine)').matches) addEventListener('pointermove', (e) => { pointer.tx = (e.clientX / innerWidth - 0.5) * 2; pointer.ty = (e.clientY / innerHeight - 0.5) * 2; }, { passive: true });

  function draw(T, dt) {
    if (!reduced) time += dt;
    const n = origins.length, raw = clamp((T - 6) * n, 0, n - 1e-4), ki = Math.floor(raw), kf = raw - ki, turn = ki < n - 1 ? sstep(0.7, 1, kf) : 0, q = ki + turn;   // each coffee holds, then the bag turns to the next
    const s = dir.sample(T, { q, labTemp: ui.labTemp, themes }), e = s.env;
    state.T = T; state.q = q;
    // camera
    const c = s.cam; V.set(c[0], c[1], c[2]); LK.set(c[3], c[4], c[5]); cam.position.copy(V); if (cam.fov !== c[6]) cam.fov = c[6];
    pointer.x = damp(pointer.x, pointer.tx, 3, dt); pointer.y = damp(pointer.y, pointer.ty, 3, dt);
    cam.lookAt(LK); const par = 0.028 * V.distanceTo(LK) * (T > 1.6 && T < 4 ? 0.5 : 1); cam.translateX(pointer.x * par); cam.translateY(-pointer.y * par * 0.6); cam.lookAt(LK);
    cam.setViewOffset(W, H, -s.off[0] * W, s.off[1] * H, W, H);
    // light and air
    back.u.uTop.value.set(...e.top); back.u.uBot.value.set(...e.bot); back.u.uGlow.value.set(...e.glow); back.u.uC.value.set(0.5 + s.off[0], 0.5 + s.off[1]);
    back.u.uPhotoA.value = 1 - sstep(0.55, 1.15, T); back.u.uZoom.value = 1 + 0.1 * sstep(0, 1.1, T);   // the misty hills at dawn, until the heat comes
    scene.fog.color.setRGB(...e.fog); scene.fog.near = e.near; scene.fog.far = e.far; scene.environmentIntensity = e.envI; hemi.intensity = e.hemi; key.color.setRGB(...e.key); key.intensity = e.keyI;
    const fy = T < 4.3 ? 0 : T < 5.12 ? TRAY.y : T < 7.05 ? BAG.y : T < 7.75 ? LAB.y : CUP.y, fz = T < 1.4 ? 0 : T < 4.3 ? -20 : -12; key.target.position.set(0, fy, fz); key.position.set(-11, fy + 21, fz + 15);
    const flash = flashAt(T); ember.intensity = e.heat * 58 + flash * 40; ember2.intensity = e.heat * 24 + flash * 80;
    if (bloom) { bloom.strength = e.bloom + flash * 0.12; grade.uniforms.uT.value = reduced ? 0 : time % 7; grade.uniforms.uV.value = 0.16 + 0.3 * sstep(1.2, 2, T) * (1 - sstep(4.6, 5.3, T)); }
    // the number on the wall
    const roast = roastAt(T), inLab = T > 7.04 && T < 7.86, inBrew = T >= 7.86; state.shown = T < 5.7 ? shownAt(T) : T < 7.04 ? origins[Math.round(q)].drop : inLab ? ui.labTemp : ui.waterTemp;
    num.set(state.shown, T < 5.7 || T > 7.86); const d = T > 5.7 ? Math.max(e.numD, V.distanceTo(LK) + 7) : e.numD * (dir.tall ? lerp(1.36, 1, sstep(1.4, 2, T)) : 1), vh = 2 * d * Math.tan((cam.fov * Math.PI) / 360), hh = Math.min((vh * e.numH) / num.cap, (vh * cam.aspect * 0.94) / num.width); const cool = sstep(4.14, 4.42, T) * (1 - sstep(5.14, 5.3, T)); num.group.position.set(dir.tall ? 0 : -vh * cam.aspect * (s.off[0] + 0.25) * cool, vh * lerp(-0.02, dir.tall ? 0.2 : 0.13, cool), -d); num.group.scale.setScalar(hh * (inBrew ? 0.9 : 1)); num.mat.color.setRGB(...e.num);
    const swap = T > 5.9 && T < 7 ? 1 - sstep(0.12, 0.5, 0.5 - Math.abs(0.5 - turn)) : 1; num.mat.opacity = e.numA * swap * (inLab ? 0.32 : 1) * (1 - sstep(6.96, 7.04, T) * (1 - sstep(7.04, 7.16, T))) * (1 - sstep(7.8, 7.86, T) * (1 - sstep(7.86, 8, T))); num.group.visible = num.mat.opacity > 0.01 && !(inBrew && dir.tall);
    // beans
    const labOn = T > 7.0, beanTemp = T < 5.74 ? roast : labOn ? lerp(ui.labTemp, 206, sstep(7.7, 7.95, T)) : origins[Math.round(q)].drop; state.beanTemp = beanTemp;
    swarm.mesh.castShadow = (T > 4.3 && T < 5.2) || T > 7.9;
    beanLight(T, e.heat, flash, light); swarm.sprites.face(cam); swarm.sprites.u.uTint.value.set(...light.tint); swarm.sprites.u.uRim.value.set(...light.rim);   // the photographed beans take the scene's light
    swarm.update(T, time, reduced ? 0 : dt, { spin: T < 1 ? 0.6 : 1 - 0.82 * sstep(3.1, 3.4, T) * (1 - sstep(3.85, 4, T)), temp: roast, clear: sstep(2.7, 3.12, T) * (1 - sstep(3.9, 4.08, T)), crackle: sstep(3.3, 3.5, T) * (1 - sstep(3.95, 4.1, T)), beanTemp, spread: T < 5.74 ? 7 : labOn ? 3 : 4, kick: q, textSide: dir.tall ? 1 : -1, left: dir.leftEdge, labTemp: ui.labTemp, labScale: dir.labScale, labShake: reduced ? 0 : sstep(192, 200, ui.labTemp) * (1 - sstep(236, 240, ui.labTemp)) });
    const hv = T < 5.6; hero.mesh.visible = hv;
    if (hv) {                                                                      // the hero is a photograph: it travels the same path, faces the camera and turns only in its own plane
      hero.mesh.position.set(...s.hero); if (T < 1.2) hero.mesh.position.y += Math.sin(time * 0.6) * 0.12 * (1 - sstep(0.8, 1.2, T));
      const rest = sstep(4.5, 4.6, T) * (1 - sstep(5, 5.1, T)), still = 1 - sstep(2.9, 3.1, T) * (1 - sstep(3.9, 4, T)), turn = turnAt(T) + (Math.sin(time * 0.37) * 0.07 + Math.sin(time * 0.23) * 0.04) * still * (1 - rest);
      hero.mesh.quaternion.copy(cam.quaternion); hero.mesh.rotateZ(turn); hero.mesh.scale.setScalar(s.scale * 1.12 * (1 + 0.12 * sstep(150, 206, roast)) * (1 + Math.sin(time * 0.8) * 0.006 * (1 - rest)));
      hero.set(roast, crackAt(T), light.tint, light.rim, turn);
    }
    // sets
    const dA = set.drumMats ? sstep(1.85, 2.25, T) * (1 - sstep(3.97, 4.12, T)) : 0, flicker = 0.94 + 0.06 * Math.sin(time * 7) * Math.sin(time * 3.1);   // inside the drum the camera sees a photograph
    back.u.uDrumA.value = dA; back.u.uDrumZoom.value = 1 + 0.28 * sstep(1.9, 3.85, T); back.u.uDrumGain.value = (0.55 + 0.4 * clamp(e.heat / 1.15)) * flicker + flash * 0.7;
    if (set.drum) { const on = T > 0.35 && T < 4.75 && dA < 0.999; set.drum.group.visible = on; if (on) { set.drum.update(swarm.phase, e.heat * flicker, flash * 0.5); if (set.drumMats) for (const m of set.drumMats) m.opacity = 1 - dA; } }
    if (set.chaff) { O.set(s.hero[0], s.hero[1], s.hero[2] + 0.4); set.chaff.update(T > 3.2 && T < 4 ? chaffAt(T) : 0, O, time); }
    if (set.tray) { set.tray.group.visible = T > 4.02 && T < 5.38; set.tray.update(swarm.tray * 0.5); }
    if (set.bag) { const on = T > 5.06 && T < (set.pbag ? 5.92 : 7.3);   // the modelled pouch is filled and sealed; then the photograph takes over
      set.bag.group.visible = on; set.bag.floor.visible = on && T > 5.4; if (on) { const intro = sstep(5.56, 5.9, T); set.bag.update(Math.round(q), (intro - 1) * Math.PI * 2 + q * Math.PI * 2 + (reduced ? 0 : Math.sin(time * 0.45) * 0.07) - 0.12, 1 - sstep(5.56, 5.72, T), 0); } }
    if (set.pbag) { const a = sstep(5.74, 5.9, T), on = a > 0.001 && T < 7.3; set.pbag.mesh.visible = on; if (on) { const i = Math.min(Math.floor(q), n - 1), j = Math.min(i + 1, n - 1); set.pbag.mesh.material.depthTest = a > 0.999; set.pbag.update(i, j, q - i, a, cam, BC.set(0, BAG.y, BAG.z), BAG.h, reduced ? 0 : Math.sin(time * 0.45) * 0.06); } }   // turning to the next coffee dissolves the label
    if (set.cup) {
      const on = T > 7.5; set.cup.group.visible = on;
      if (on) { const want = ui.cupFill ?? sstep(8.04, 8.5, T) * 0.9; const was = fillV; fillV = reduced ? want : damp(fillV, want, 3.2, dt); const pouring = ui.pouring || (Math.abs(want - fillV) > 0.012 && want > was) ? 1 : 0; set.cup.p = damp(set.cup.p || 0, pouring, 8, dt); set.cup.place(CC.set(0, CUP.y + 2, CUP.z)); set.cup.update(fillV, set.cup.p); state.fill = fillV; set.steam.group.position.set(set.cup.surface.x, set.cup.surface.y + 0.3, set.cup.surface.z); set.steam.group.quaternion.copy(cam.quaternion); set.steam.update(time, sstep(0.15, 0.7, fillV) * 0.5); }
      else if (set.smoke) set.steam.group.visible = false;
    }
    if (set.smoke) { const a = T > 7.15 && T < 7.8 ? sstep(224, 238, ui.labTemp) * sstep(7.2, 7.3, T) : 0; set.smoke.group.position.set(0, LAB.y + 1, LAB.z + 2); set.smoke.update(time * 1.5, a * 0.85); }
    cam.updateMatrixWorld();
  }

  /** Compile on the GPU's own threads, for the same target the thing will be drawn to; otherwise it would be compiled again, blocking, on first sight. */
  const warm = async (node, host = scene, toScreen = false) => { renderer.setRenderTarget(composer && !toScreen ? composer.renderTarget1 : null); const done = renderer.compileAsync(node, cam, host); renderer.setRenderTarget(null); await done.catch(() => {}); };
  draw(acts.T, 0.016); await idle(); await warm(scene); mark('beans compiled');
  if (composer) { const g = new THREE.Scene(), quad = new THREE.PlaneGeometry(1, 1); for (const m of [bloom.materialHighPassFilter, ...bloom.separableBlurMaterials, bloom.compositeMaterial, bloom.blendMaterial || bloom.copyMaterial].filter(Boolean)) g.add(new THREE.Mesh(quad, m)); await warm(g, g); }
  mark('drawing'); draw(acts.T, 0.016); render(); mark('first frame');                                                   // first frame
  const api = { tier: tier.name, state, dir, renderer, scene, cam, ready: false, full: false, drawAt(T) { if (dirty) size(); draw(T, 0.016); render(); }, pixels(cols = 8, rows = 6) { render(); const gl = renderer.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, b = new Uint8Array(4), o = []; for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { gl.readPixels(Math.floor(((i + 0.5) / cols) * w), Math.floor(((j + 0.5) / rows) * h), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, b); o.push([b[0], b[1], b[2]]); } return o; } };

  async function rest() {                                                          // everything after the first frame, one piece at a time
    const add = async (name, make, nodes) => {
      const o = await make(); mark(`${name} modelled`); await idle();
      for (const m of nodes(o)) { await warm(m); scene.add(m); await idle(); }
      set[name] = o; mark(`${name} ready`); await idle();
    };
    await Promise.all([hero.load(), swarm.sprites.load()]); mark('bean photos');                                       // the other five roast stages, before anything else
    const drumMats = new Set();
    await add('drum', () => { const d = new Drum(tier); d.group.traverse((o) => { if (o.material) { o.material.transparent = true; drumMats.add(o.material); } }); return d; }, (o) => [o.group]);   // it can fade, to hand over to the photograph
    photo('drum').then((t) => { back.u.uDrum.value = t; back.u.uDrumAsp.value = t.image.width / t.image.height; set.drumMats = [...drumMats]; }); await add('chaff', () => new Chaff(tier.name === 'low' ? 50 : 100), (o) => [o.mesh]);
    await add('tray', () => new Tray(tier), (o) => [o.group]); await add('bag', () => new Bag(tier, origins), (o) => [o.group, o.floor]);
    await add('pbag', async () => { const b = new PhotoBag(origins, label); await b.load(); return b; }, (o) => [o.mesh]);
    for (let i = 0; i < origins.length; i++) { renderer.initTexture(set.pbag.map(i)); await idle(); }   // every coffee's label, printed and uploaded before it is needed
    await add('cup', async () => { const c = new PhotoCup(cam); await c.load(); return c; }, (o) => [o.group]); await add('steam', () => new Steam(3), (o) => [o.group]); await add('smoke', () => { const s = new Steam(3); s.u.uCol.value.set(0.09, 0.06, 0.05); return s; }, (o) => [o.group]); api.full = true;
  }

  const gov = new Governor(); let last = performance.now(), lastKey = '';
  api.frame = (T, covered) => {
    const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000); last = now; if (covered) return; if (dirty) size();
    if (reduced) { const k = `${T.toFixed(3)}|${ui.labTemp}|${ui.cupFill}|${rev}|${Object.keys(set).length}`; if (k === lastKey) return; lastKey = k; }   // reduced motion: nothing moves unless you do
    draw(T, dt); render(); if (!reduced && gov.tick(dt)) { dprScale = gov.scale; dirty = true; }
  };
  api.ready = true; api.rest = rest(); api.rest.catch((err) => console.error(err)); return api;
}
