import { clamp } from '../util.js';
export const TIERS = {
  high: { name: 'high', dpr: 2, beans: 460, seg: [30, 34], post: true, msaa: 4, shadow: 2048, label: 1120, physical: true },
  medium: { name: 'medium', dpr: 1.5, beans: 320, seg: [24, 28], post: true, msaa: 2, shadow: 1024, label: 896, physical: true },
  low: { name: 'low', dpr: 1.25, beans: 170, seg: [16, 20], post: false, msaa: 0, shadow: 512, label: 640, physical: false },
};
const phone = /Android|iPhone|iPod|Mobile/i.test(navigator.userAgent) || (matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 820);
/** Opens the graphics context once and picks a quality tier from what it reports (opening it is slow, so never do it twice). */
export function openContext(canvas) {
  const q = new URLSearchParams(location.search).get('q'), gl = canvas.getContext('webgl2', { antialias: phone || q === 'low', alpha: false, powerPreference: 'high-performance' });
  if (!gl) throw new Error('WebGL 2 is not available'); return { gl, tier: TIERS[q] || pick(gl) };
}
function pick(gl) {
  let gpu = ''; try { const e = gl.getExtension('WEBGL_debug_renderer_info'); gpu = String(gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); } catch { /* unknown */ }
  if (phone || /SwiftShader|llvmpipe|Basic Render/i.test(gpu) || (navigator.hardwareConcurrency || 8) <= 2) return TIERS.low;
  if (/Intel|UHD|Iris|Mali|Adreno|PowerVR|Radeon\(TM\) Graphics|Radeon Graphics|Vega \d/i.test(gpu) && !/Arc/i.test(gpu)) return TIERS.medium;
  return TIERS.high;
}
/** Trades resolution for smoothness when frames run slow. */
export class Governor {
  constructor() { this.scale = 1; this.n = 0; this.sum = 0; this.cool = 3; }
  tick(dt) {
    if (dt <= 0 || dt > 0.4) return false;
    this.sum += dt; this.cool -= dt; if (++this.n < 40) return false;
    const a = this.sum / this.n; this.n = this.sum = 0; if (this.cool > 0) return false;
    if (a > 0.024 && this.scale > 0.5) { this.scale = clamp(this.scale - 0.12, 0.5, 1); this.cool = 1; return true; }
    if (a < 0.0155 && this.scale < 1) { this.scale = clamp(this.scale + 0.06, 0.5, 1); this.cool = 3; return true; }
    return false;
  }
}
