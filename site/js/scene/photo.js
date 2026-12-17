// Real photographs inside the 3D film. Each one is a flat card that always faces the camera ("2.5D"): it moves, scales and
// turns in its own plane, and its light is tinted to match the scene, but it never pretends to rotate in depth.
import * as THREE from '../../vendor/three.js';
import { clamp, sstep, track } from '../util.js';

const cache = new Map();
/** Loads img/photo/<name>.webp once and returns it as a colour texture. */
export function photo(name) {
  if (!cache.has(name)) {
    cache.set(name, (async () => {
      const img = new Image(); img.decoding = 'async'; img.src = new URL(`../../img/photo/${name}.webp`, import.meta.url).href; await img.decode();
      const t = new THREE.CanvasTexture(img); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.premultiplyAlpha = true; return t;   // premultiplied: soft edges filter and blend without dark fringes
    })());
  }
  return cache.get(name);
}

// The tone-mapper lifts nothing and lowers the darks a little; pre-compensating its toe keeps photo blacks where they were shot.
export const TOE = 'vec3 toe(vec3 c){ float x=min(c.r,min(c.g,c.b)); return c + (x>=.04 ? .04 : .4*sqrt(max(x,0.))-x); }';
const VERT = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }';

/** The hero bean, from green to first crack, as six aligned photographs. Two neighbours are blended at a time. */
const STAGES = ['bean-025', 'bean-165', 'bean-190', 'bean-200', 'bean-205'];
const AT = [120, 165, 190, 200];                                                   // temperatures where the first four photos are exact
export class PhotoBean {
  constructor() {
    this.tex = []; this.u = { uA: { value: null }, uB: { value: null }, uMix: { value: 0 }, uTint: { value: new THREE.Vector3(1, 1, 1) }, uRim: { value: new THREE.Vector3() }, uRimDir: { value: new THREE.Vector2(0, -1) }, uOp: { value: 1 } };
    this.mat = new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, fog: false, vertexShader: VERT,
      fragmentShader: `varying vec2 vUv; uniform sampler2D uA,uB; uniform float uMix,uOp; uniform vec3 uTint,uRim; uniform vec2 uRimDir; ${TOE}
        void main(){ vec4 a=texture2D(uA,vUv), b=texture2D(uB,vUv), c=mix(a,b,uMix); if(c.a<.004) discard;   // premultiplied, so mixing is exact
          vec3 base=c.rgb/c.a;
          float side=smoothstep(-.08,.42,dot(vUv-.5,uRimDir));                                     // the half that faces the burner
          float edge=clamp(c.a-mix(texture2D(uA,vUv+uRimDir*.07).a,texture2D(uB,vUv+uRimDir*.07).a,uMix),0.,1.);   // and its rim
          vec3 col=base*(uTint + uRim*(side*side*.7 + edge*.8));                                   // light falls on the bean; it never glows by itself
          gl_FragColor=vec4(toe(col), c.a*uOp);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` });
    this.mat.premultipliedAlpha = false;
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 5;
  }
  /** The first stage is needed for the first frame; the rest stream in afterwards. */
  async load(first) { if (first) { this.tex[0] = await photo(STAGES[0]); return; } await Promise.all(STAGES.map(async (n, i) => { this.tex[i] = await photo(n); })); }
  get ready() { return !!this.tex[0]; }
  pick(i) { for (let k = i; k >= 0; k--) if (this.tex[k]) return this.tex[k]; return this.tex[0]; }
  /** temp: roast so far; crack 0..1; tint and rim are linear RGB; angle is the turn in the picture plane */
  set(temp, crack, tint, rim, angle) {
    let i = 0, m = 0;
    if (crack > 0) { i = 3; m = crack; } else if (temp > AT[0]) { while (i < AT.length - 2 && temp > AT[i + 1]) i++; m = clamp((temp - AT[i]) / (AT[i + 1] - AT[i])); }
    this.u.uA.value = this.pick(i); this.u.uB.value = this.pick(i + 1); this.u.uMix.value = this.u.uB.value === this.u.uA.value ? 0 : m;
    this.u.uTint.value.set(...tint); this.u.uRim.value.set(...rim); this.u.uRimDir.value.set(-Math.sin(angle), -Math.cos(angle));   // screen-down, in the card's own turned frame
  }
}

/** The hero's turn in the picture plane, by T: it tumbles while falling and dropping, and holds still, seam level, for the crack. */
export const turnAt = track([[0, 0], [0.6, 0.12], [1, 0.55], [1.6, -0.35], [2, -0.6], [2.6, 0.25], [3, 0], [3.85, 0], [4.08, 0.5], [4.3, 1.35], [4.6, 2.05], [5, 2.05], [5.2, 2.5], [5.6, 3.2]]);

/** How the scene's light falls on the hero photo, by T: brightness, warmth and the ember rim from the burner below. */
export function beanLight(T, heat, flash, out = { tint: [1, 1, 1], rim: [0, 0, 0] }) {
  const inDrum = sstep(1.35, 1.9, T) * (1 - sstep(4.1, 4.6, T)), b = 1 - 0.36 * inDrum + 0.5 * flash, warm = clamp(heat / 1.15) * inDrum;
  out.tint[0] = b * (1 + 0.04 * warm); out.tint[1] = b * (1 - 0.14 * warm); out.tint[2] = b * (1 - 0.3 * warm);
  const r = 1.1 * warm + 1.2 * flash; out.rim[0] = r; out.rim[1] = r * 0.42; out.rim[2] = r * 0.12; return out;
}

const card = (u, frag) => new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, fog: false, vertexShader: VERT,
  fragmentShader: `varying vec2 vUv; ${TOE} ${frag.head} void main(){ ${frag.body} if(c.a<.004) discard; gl_FragColor=vec4(toe(c.rgb/c.a), c.a*uOp);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }` });
const X = new THREE.Vector3(), Y = new THREE.Vector3();

/** The coffee bag: one photographed blank pouch, with each coffee's label printed onto it by code. Changing coffee dissolves the label. */
export class PhotoBag {
  constructor(origins, label) {
    this.origins = origins; this.label = label; this.maps = [];
    this.u = { uA: { value: null }, uB: { value: null }, uMix: { value: 0 }, uOp: { value: 0 } };
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), card(this.u, { head: 'uniform sampler2D uA,uB; uniform float uMix,uOp;', body: 'vec4 c=mix(texture2D(uA,vUv),texture2D(uB,vUv),uMix);' }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 4;
  }
  async load() { this.photo = (await photo('bag')).image; }
  /** The pouch with coffee i's label, plus a soft contact shadow under it. */
  map(i) {
    if (this.maps[i]) return this.maps[i];
    const P = this.photo, W = P.width, H = Math.round(P.height * 1.08), c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
    x.save(); x.translate(W / 2, P.height * 0.975); x.scale(1, 0.09); const g = x.createRadialGradient(0, 0, 0, 0, 0, W * 0.47); g.addColorStop(0, 'rgba(38,26,16,.45)'); g.addColorStop(0.55, 'rgba(38,26,16,.18)'); g.addColorStop(1, 'rgba(38,26,16,0)'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, W * 0.47, 0, 7); x.fill(); x.restore();
    x.drawImage(P, 0, 0);
    x.globalCompositeOperation = 'multiply';                                         // ink on film: the folds and shading of the photo carry through the print
    x.drawImage(this.label(this.origins[i], W, true), W * 0.02, P.height * 0.035, W * 0.96, P.height * 0.92);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.premultiplyAlpha = true; this.aspect = W / H; return (this.maps[i] = t);
  }
  /** i, j: the labels either side of a turn, mix between them; op: opacity; bob: a little float */
  update(i, j, mix, op, cam, centre, height, bob) {
    this.u.uA.value = this.map(i); this.u.uB.value = this.map(j); this.u.uMix.value = mix; this.u.uOp.value = op;
    const h = height * 1.08 * 1.03; this.mesh.quaternion.copy(cam.quaternion); this.mesh.scale.set(h * this.aspect, h, 1);
    Y.set(0, 1, 0).applyQuaternion(cam.quaternion); this.mesh.position.copy(centre).addScaledVector(Y, -0.037 * h + bob);
  }
}

/** The cup: the empty and the full photograph. The coffee is revealed as a growing ellipse, the way a surface rises in a round bowl. */
const LIQ = { u: 0.457, v: 0.777, rx: 0.237, ry: 0.097 }, PX = 116, IMG = [1400, 1047];             // the full surface in the photo, and photo pixels per world unit
const BOWL = [[0.95, 0.4], [1.12, 1.75], [1.7, 2.32], [2.5, 2.68], [3.5, 2.84], [4.3, 2.88]];       // inside radius by height, from the modelled cup
const radiusAt = (y) => { let i = 0; while (i < BOWL.length - 2 && y > BOWL[i + 1][0]) i++; const [a, b] = [BOWL[i], BOWL[i + 1]]; return a[1] + (b[1] - a[1]) * clamp((y - a[0]) / (b[0] - a[0])); };
export class PhotoCup {
  constructor(cam, scale = 0.92) {
    this.cam = cam; this.k = scale; this.group = new THREE.Group(); this.p = 0;
    this.u = { uE: { value: null }, uF: { value: null }, uC: { value: new THREE.Vector2(LIQ.u, LIQ.v) }, uR: { value: new THREE.Vector2(LIQ.rx, LIQ.ry) }, uOp: { value: 1 } };
    this.card = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), card(this.u, { head: 'uniform sampler2D uE,uF; uniform vec2 uC,uR; uniform float uOp;',
      body: 'vec2 d=(vUv-uC)/max(uR,vec2(1e-4)); float m=1.-smoothstep(.9,1.,dot(d,d)); vec4 c=mix(texture2D(uE,vUv),texture2D(uF,vUv),m*step(1e-4,uR.x));' }));
    this.card.frustumCulled = false; this.card.renderOrder = 4; this.group.add(this.card);
    this.pour = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.12, 1, 14, 1, true), new THREE.MeshStandardMaterial({ color: 0x3a1a0a, roughness: 0.1, emissive: 0x2a1005, emissiveIntensity: 0.6 })); this.group.add(this.pour);
    this.surface = new THREE.Vector3(); this.end = new THREE.Vector3();
  }
  async load() { [this.u.uE.value, this.u.uF.value] = await Promise.all([photo('cup-empty'), photo('cup-full')]); }
  /** centre: the point on the cup's axis the camera looks at (2 units above the saucer); fill 0..1; pouring 0..1 */
  place(centre) {
    const k = this.k, w = (IMG[0] / PX) * k, h = (IMG[1] / PX) * k, q = this.cam.quaternion; this.card.quaternion.copy(q); this.card.scale.set(w, h, 1);
    X.set(1, 0, 0).applyQuaternion(q); Y.set(0, 1, 0).applyQuaternion(q);
    const ax = LIQ.u, ay = LIQ.v - (1.85 * 0.953 * PX) / IMG[1];                     // where that axis point sits in the photo
    this.card.position.copy(centre).addScaledVector(X, (0.5 - ax) * w).addScaledVector(Y, (0.5 - ay) * h); this.w = w; this.h = h;
  }
  update(fill, pouring) {
    const y = 1 + 2.85 * clamp(fill), s = fill > 0.004 ? radiusAt(y) / radiusAt(3.85) : 0, drop = ((3.85 - y) * 0.953 * PX) / IMG[1];
    this.u.uR.value.set(LIQ.rx * s, LIQ.ry * s); this.u.uC.value.set(LIQ.u, LIQ.v - drop);
    X.set(1, 0, 0).applyQuaternion(this.card.quaternion); Y.set(0, 1, 0).applyQuaternion(this.card.quaternion);
    this.surface.copy(this.card.position).addScaledVector(X, (LIQ.u - 0.5) * this.w).addScaledVector(Y, (LIQ.v - drop - 0.5) * this.h);
    // the stream ends on the coffee, or, while the level is low, where it disappears behind the front of the rim
    const end = Math.max(LIQ.v - drop, LIQ.v - LIQ.ry * 0.92), E = this.end.copy(this.card.position).addScaledVector(X, (LIQ.u - 0.5) * this.w).addScaledVector(Y, (end - 0.5) * this.h), top = E.y + 16;
    this.pour.visible = pouring > 0.01; this.pour.scale.set(0.4 + 0.6 * pouring, top - E.y, 0.4 + 0.6 * pouring); this.pour.position.set(E.x, (top + E.y) / 2, E.z);
  }
}

/** The flying beans: 16 photographed beans in a 4 x 4 atlas, green and roasted, drawn as cards that face the camera and turn in
 *  their own plane. Per instance: aCell picks the photo, aAngle the turn, instanceColor the shift in colour for its temperature. */
// each bean's own width and height in its cell, so a card covers the bean and little else (measured from both atlases)
const CARD = [0.742, 0.637, 0.691, 0.711, 0.781, 0.453, 0.641, 0.469, 0.703, 0.672, 0.758, 0.574, 0.621, 0.766, 0.723, 0.609, 0.625, 0.520, 0.660, 0.645, 0.723, 0.598, 0.766, 0.586, 0.586, 0.734, 0.598, 0.715, 0.766, 0.445, 0.727, 0.617];
const SPRITE_VERT = (fog) => `attribute float aCell; attribute float aAngle; uniform vec3 uRight, uUp; uniform float uSize; uniform vec2 uCard[16]; varying vec2 vUv; varying vec2 vDir; varying vec3 vTint;
  ${fog ? '#include <fog_pars_vertex>' : ''}
  void main(){
    vec3 c = (modelMatrix * instanceMatrix * vec4(0., 0., 0., 1.)).xyz; float s = length(instanceMatrix[0].xyz) * uSize, ca = cos(aAngle), sa = sin(aAngle);
    vec2 k = uCard[int(aCell + .5)], q = position.xy * k;                                // the card, trimmed to its bean
    vec2 p = vec2(q.x * ca - q.y * sa, q.x * sa + q.y * ca) * s;
    vec4 mvPosition = viewMatrix * vec4(c + uRight * p.x + uUp * p.y, 1.); gl_Position = projectionMatrix * mvPosition;
    vUv = (vec2(mod(aCell, 4.), 3. - floor(aCell / 4.)) + .5 + q) / 4.; vDir = vec2(-sa, -ca) * .0175;
    #ifdef USE_INSTANCING_COLOR
      vTint = instanceColor;
    #else
      vTint = vec3(1.);
    #endif
    ${fog ? '#include <fog_vertex>' : ''}
  }`;
export class BeanSprites {
  constructor(tier) {
    this.u = { uG: { value: null }, uR: { value: null }, uMix: { value: 0 }, uRight: { value: new THREE.Vector3(1, 0, 0) }, uUp: { value: new THREE.Vector3(0, 1, 0) }, uSize: { value: 1.36 },
      uTint: { value: new THREE.Vector3(1, 1, 1) }, uRim: { value: new THREE.Vector3() }, uCut: { value: tier.msaa ? 0.02 : 0.5 }, uCard: { value: Array.from({ length: 16 }, (_, i) => new THREE.Vector2(CARD[i * 2], CARD[i * 2 + 1])) },
      fogColor: { value: new THREE.Color() }, fogNear: { value: 1 }, fogFar: { value: 2000 }, fogDensity: { value: 0.00025 } };
    this.mat = new THREE.ShaderMaterial({ uniforms: this.u, fog: true, vertexShader: SPRITE_VERT(true),
      fragmentShader: `varying vec2 vUv; varying vec2 vDir; varying vec3 vTint; uniform sampler2D uG, uR; uniform float uMix, uCut; uniform vec3 uTint, uRim; ${TOE}
        #include <fog_pars_fragment>
        vec4 at(vec2 p){ return uMix < .002 ? texture2D(uG, p) : uMix > .998 ? texture2D(uR, p) : mix(texture2D(uG, p), texture2D(uR, p), uMix); }   // one read when only one stage shows
        void main(){ vec4 c = at(vUv); if (c.a < uCut) discard;
          float edge = uRim.r > .001 ? clamp(c.a - at(vUv + vDir).a, 0., 1.) : 0.;                     // the side facing the burner, only inside the drum
          vec3 base = c.rgb / c.a * vTint; gl_FragColor = vec4(toe(base * (uTint + uRim * edge * .8)), c.a);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          #include <fog_fragment>
        }` });
    this.mat.alphaToCoverage = !!tier.msaa;                                         // soft edges without sorting hundreds of cards
    this.depth = new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: SPRITE_VERT(false),   // shadows: the same cards, cut out by the photo's alpha
      fragmentShader: 'varying vec2 vUv; uniform sampler2D uG, uR; uniform float uMix; void main(){ if (mix(texture2D(uG, vUv).a, texture2D(uR, vUv).a, uMix) < .5) discard; gl_FragColor = vec4(1.); }' });
  }
  /** The first frame needs only the green beans; the roasted ones follow straight after it (until then green stands in). */
  async load(first) { if (first) { this.u.uG.value = this.u.uR.value = await photo('beans-green'); return; } this.u.uR.value = await photo('beans-roasted'); }
  /** the cards turn to face this camera */
  face(cam) { this.u.uRight.value.set(1, 0, 0).applyQuaternion(cam.quaternion); this.u.uUp.value.set(0, 1, 0).applyQuaternion(cam.quaternion); }
}
