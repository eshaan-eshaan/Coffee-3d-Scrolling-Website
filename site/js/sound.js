// Optional sound: a soft tick as the heat changes and dry pops around the two cracks. Off until asked for.
let ctx = null, on = false, last = 0;
const ac = () => { ctx ||= new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume(); return ctx; };
function tick(f, g) {
  const c = ac(), t = c.currentTime, o = c.createOscillator(), a = c.createGain(); o.type = 'triangle';
  o.frequency.setValueAtTime(Math.max(90, f), t); o.frequency.exponentialRampToValueAtTime(Math.max(50, f * 0.55), t + 0.035);
  a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(0.0001, t + 0.045); o.connect(a).connect(c.destination); o.start(t); o.stop(t + 0.05);
}
function pop(g, f) {
  const c = ac(), n = Math.floor(c.sampleRate * 0.05), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (n * 0.14));
  const s = c.createBufferSource(), q = c.createBiquadFilter(), a = c.createGain(); s.buffer = b; q.type = 'bandpass'; q.frequency.value = f + Math.random() * 600; q.Q.value = 1.6; a.gain.value = g;
  s.connect(q).connect(a).connect(c.destination); s.start();
}
export const roasterSound = {
  toggle() { on = !on; if (on) try { tick(520, 0.05); } catch { on = false; } return on; },
  temp(t) { if (!on) return; const now = performance.now(); if (now - last < 45) return; last = now; if ((t >= 196 && t <= 208) || (t >= 222 && t <= 232)) pop(0.22, t < 215 ? 1200 : 2500); else tick(300 + (t - 150) * 2.4, 0.025); },
  crack() { if (on) { pop(0.5, 1100); setTimeout(() => pop(0.3, 1500), 90); setTimeout(() => pop(0.24, 1000), 210); } },
};
