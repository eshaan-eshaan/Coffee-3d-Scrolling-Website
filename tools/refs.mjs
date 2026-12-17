// Renders each 3D object on its own, with no page around it, as shape and camera references for an image generator.
//   node refs.mjs <outDir>      (the dev server must be running on 5195)
import puppeteer from 'puppeteer-core';
import { mkdirSync, writeFileSync } from 'node:fs';
const out = process.argv[2]; mkdirSync(out, { recursive: true });
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] }), p = await b.newPage();
p.on('pageerror', (e) => console.log('EXC', e.message)); p.on('console', (m) => m.type() === 'error' && console.log(m.text()));
await p.goto('http://localhost:5195/?flat', { waitUntil: 'load' });
const shots = await p.evaluate(async () => {
  const THREE = await import('/vendor/three.js'), { HeroBean } = await import('/js/scene/beans.js'), { Drum, Tray, Cup } = await import('/js/scene/sets.js'), { Bag } = await import('/js/scene/bag.js'), { TIERS } = await import('/js/scene/quality.js'), { origins } = await import('/site.config.js'), L = await import('/js/scene/layout.js');
  await Promise.all(['800 40px "Plus Jakarta Sans"', '600 40px "Plus Jakarta Sans"', '600 40px "Playfair Display"'].map((f) => document.fonts.load(f)));
  const r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); r.toneMapping = THREE.NeutralToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
  const studio = new THREE.Scene(), panel = (w, h, c, i, at) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(...at); m.lookAt(0, 0, 0); studio.add(m); };
  studio.add(new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.MeshBasicMaterial({ color: 0x6b6258, side: THREE.BackSide }))); panel(14, 8, 0xfff4e4, 7, [0, 12, 3]); panel(5, 13, 0xffe6c8, 5, [-12, 3, 5]); panel(3, 13, 0xe6eeff, 4, [12, 2, 4]);
  const env = new THREE.PMREMGenerator(r).fromScene(studio, 0.035).texture, tier = TIERS.high, res = {};
  const shoot = (name, w, h, nodes, cam, focus, { key = 2.6, hemi = 0.9, envI = 0.8, bg = null, extra = [] } = {}) => {
    const s = new THREE.Scene(); s.environment = env; s.environmentIntensity = envI; if (bg) s.background = new THREE.Color(bg); s.add(...nodes, ...extra);
    const k = new THREE.DirectionalLight(0xfff3e0, key); k.position.set(focus[0] - 11, focus[1] + 21, focus[2] + 15); k.target.position.set(...focus); k.castShadow = true; k.shadow.mapSize.setScalar(2048); Object.assign(k.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 60 }); k.shadow.normalBias = 0.05; s.add(k, k.target, new THREE.HemisphereLight(0xffffff, 0xb79a78, hemi));
    const c = new THREE.PerspectiveCamera(cam.fov, w / h, 0.1, 400); c.up.set(...(cam.up || [0, 1, 0])); c.position.set(...cam.p); c.lookAt(...cam.l); r.setPixelRatio(1); r.setSize(w, h, false); r.render(s, c); res[name] = r.domElement.toDataURL('image/png');
  };
  const bean = new HeroBean(tier); bean.mesh.rotation.set(-1.22, 0.28, -0.5); bean.mesh.scale.setScalar(4); bean.set(25, 0); shoot('ref-bean', 1536, 1536, [bean.mesh], { p: [0, 0, 14], l: [0, 0, 0], fov: 19 }, [0, 0, 0]);
  const bag = new Bag(tier, origins); for (const m of [bag.front, bag.back]) { m.map = null; m.color.set(0xe6dfcf); m.needsUpdate = true; } bag.valve.position.y = 2.72;
  bag.update(0, 0, 0, 0); shoot('ref-bag-closed', 1536, 2048, [bag.group], { p: [0, L.BAG.y + 0.6, L.BAG.z + 30], l: [0, L.BAG.y, L.BAG.z], fov: 22 }, [0, L.BAG.y, L.BAG.z], { key: 2.3 }); bag.front.map = null; bag.update(0, 0, 1, 0); shoot('ref-bag-open', 1536, 2048, [bag.group], { p: [0, L.BAG.y + 4.5, L.BAG.z + 30], l: [0, L.BAG.y, L.BAG.z], fov: 22 }, [0, L.BAG.y, L.BAG.z], { key: 2.3 });
  const cup = new Cup(tier); cup.update(0, 0, 0); shoot('ref-cup', 2048, 1536, [cup.group], { p: [0, L.CUP.y + 14, L.CUP.z + 22], l: [0, L.CUP.y + 1.9, L.CUP.z], fov: 25 }, [0, L.CUP.y, L.CUP.z]);
  const tray = new Tray(tier); tray.update(0.35); shoot('ref-tray-overhead', 1536, 1536, [tray.group], { p: [0, L.TRAY.y + 40, L.TRAY.z], l: [0, L.TRAY.y, L.TRAY.z], fov: 24, up: [0, 0, -1] }, [0, L.TRAY.y, L.TRAY.z]);
  const drum = new Drum(tier); drum.update(0, 0, 0); drum.spin.visible = false; shoot('ref-roaster-ring', 1536, 1536, [drum.group], { p: [0, 0, 44], l: [0, 0, -16], fov: 24 }, [0, 0, -16], { key: 3 });
  drum.spin.visible = true; drum.group.children.forEach((c) => { c.visible = c === drum.spin; }); drum.update(0.14, 1, 0); const glow = new THREE.PointLight(0xff6c18, 58, 60, 1.6); glow.position.set(0, -5.6, -24);
  for (const [n, w, h, f] of [['ref-drum-wide', 2048, 1152, 58], ['ref-drum-tall', 1152, 2048, 74]]) shoot(n, w, h, [drum.group], { p: [0, 0, -15.2], l: [0, 0, -30], fov: f }, [0, 0, -23], { key: 0.6, hemi: 0.16, envI: 0.35, bg: '#0d0503', extra: [glow] });
  return res;
});
for (const [n, d] of Object.entries(shots)) writeFileSync(`${out}/${n}.png`, Buffer.from(d.split(',')[1], 'base64')); console.log(Object.keys(shots).join(', ')); await b.close();
