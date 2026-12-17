// What fills the space around the objects: the backdrop, the giant temperature that stands in the scene, and steam.
import * as THREE from '../../vendor/three.js';
import { clamp } from '../util.js';

/** A full-screen gradient with one soft light in it. Colours are linear RGB; the tone-mapper's toe is pre-compensated so CSS and canvas match. */
export class Backdrop {
  constructor() {
    this.u = { uTop: { value: new THREE.Vector3() }, uBot: { value: new THREE.Vector3() }, uGlow: { value: new THREE.Vector3() }, uC: { value: new THREE.Vector2(0.5, 0.5) }, uAsp: { value: 1.6 }, uR: { value: 0.6 },
      uPhoto: { value: null }, uPhotoA: { value: 0 }, uPhotoAsp: { value: 16 / 9 }, uZoom: { value: 1 },     // an optional photograph over the gradient (the misty hills at dawn)
      uDrum: { value: null }, uDrumA: { value: 0 }, uDrumAsp: { value: 16 / 9 }, uDrumZoom: { value: 1 }, uDrumGain: { value: 1 } };   // and the inside of the roaster
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.u, depthTest: false, depthWrite: false, fog: false,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = position.xy*.5+.5; gl_Position = vec4(position.xy, 1., 1.); }',
      fragmentShader: `varying vec2 vUv; uniform vec3 uTop,uBot,uGlow; uniform vec2 uC; uniform float uAsp,uR,uPhotoA,uPhotoAsp,uZoom,uDrumA,uDrumAsp,uDrumZoom,uDrumGain; uniform sampler2D uPhoto,uDrum;
        vec2 cover(float img, float z){ vec2 p = vUv-.5; if (uAsp > img) p.y *= img/uAsp; else p.x *= uAsp/img; return p/z+.5; }   // like CSS object-fit: cover
        float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
        void main(){ vec3 c = mix(uBot,uTop,smoothstep(0.,1.,vUv.y)); vec2 d=(vUv-uC)*vec2(uAsp,1.); c += uGlow*exp(-dot(d,d)/(uR*uR));
        if (uPhotoA > .001) c = mix(c, texture2D(uPhoto, cover(uPhotoAsp, uZoom)).rgb, uPhotoA);
        if (uDrumA > .001) { vec3 d = texture2D(uDrum, cover(uDrumAsp, uDrumZoom)).rgb; float l = dot(d, vec3(.2126,.7152,.0722)); d *= uDrumGain * mix(1., 2.2, smoothstep(.18, .55, l)); c = mix(c, d, uDrumA); }   // the burner's glow is pushed past the bloom threshold
        c += (h(gl_FragCoord.xy)-.5)/180.*(.35+c);
        float x=min(c.r,min(c.g,c.b)); c += x>=.04 ? .04 : .4*sqrt(max(x,0.))-x; gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        }` }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = -1000;
  }
}

/** The temperature, as tall as the room, standing behind the beans. Digits come from one small atlas so changing the number costs nothing. */
export class Numeral {
  constructor() {
    const cw = 320, ch = 420, c = document.createElement('canvas'); c.width = cw * 11; c.height = ch; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.font = '800 400px "Plus Jakarta Sans", sans-serif';
    [...'0123456789°'].forEach((d, i) => x.fillText(d, cw * (i + 0.5), 352)); this.adv = [...'0123456789°'].map((d) => Math.min(1, (x.measureText(d).width * 0.97) / cw));
    const t = new THREE.CanvasTexture(c); t.anisotropy = 4; this.cell = cw / ch; this.cap = 287 / ch;
    this.mat = new THREE.MeshBasicMaterial({ color: 0xffffff, alphaMap: null, map: t, transparent: true, depthWrite: false, fog: false });
    this.group = new THREE.Group(); this.q = []; for (let i = 0; i < 4; i++) { const g = new THREE.PlaneGeometry(this.cell, 1), m = new THREE.Mesh(g, this.mat); m.renderOrder = -10; this.q.push(m); this.group.add(m); } this.text = '';
  }
  set(n, deg = true) {
    const s = `${Math.round(n)}${deg ? '°' : ''}`; if (s === this.text) return; this.text = s; const ids = [...s].map((d) => (d === '°' ? 10 : Number(d))), tail = deg ? 0.9 : 0, w = ids.map((d) => this.adv[d === 10 ? 10 : 0] * this.cell); let X = -(w.reduce((a, b) => a + b, 0) - w[w.length - 1] * tail) / 2; this.width = 2 * (-X + w[w.length - 1]);
    this.q.forEach((m, i) => { m.visible = i < ids.length; if (!m.visible) return; const uv = m.geometry.attributes.uv, a = ids[i] / 11, b = (ids[i] + 1) / 11; uv.setXY(0, a, 1); uv.setXY(1, b, 1); uv.setXY(2, a, 0); uv.setXY(3, b, 0); uv.needsUpdate = true; m.position.x = X + w[i] / 2; X += w[i]; });
  }
}

export class Steam {
  constructor(n = 3) {
    this.group = new THREE.Group(); this.u = { uT: { value: 0 }, uA: { value: 0 }, uCol: { value: new THREE.Vector3(1, 1, 1) } };
    const m = new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false,
      vertexShader: 'varying vec2 vUv; varying float vI; uniform float uT; void main(){ vUv=uv; vec3 p=position; vI=modelMatrix[3][0]; p.x += sin(uv.y*5.+uT*.7+vI)*.5*uv.y; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }',
      fragmentShader: `varying vec2 vUv; varying float vI; uniform float uT,uA; uniform vec3 uCol;
        float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
        void main(){ vec2 p=vec2(vUv.x*2.4+vI*3., vUv.y*2.2-uT*.28); float f=n(p)*.6+n(p*2.3+4.)*.3+n(p*5.)*.1; float e=smoothstep(0.,.45,vUv.x)*smoothstep(1.,.55,vUv.x)*smoothstep(0.,.18,vUv.y)*smoothstep(1.,.35,vUv.y); gl_FragColor=vec4(uCol, smoothstep(.36,.8,f)*e*uA); }` });
    for (let i = 0; i < n; i++) { const p = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 8.5, 1, 14), m); p.position.set((i - 1) * 0.5, 4, (i - 1) * 0.4); p.rotation.y = (i - 1) * 0.6; this.group.add(p); }
  }
  update(t, a) { this.u.uT.value = t; this.u.uA.value = clamp(a); this.group.visible = a > 0.01; }
}
