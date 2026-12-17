// Scroll position → T, the single number the whole film runs on.
// The page is divided into acts (elements with data-act). T = act index + how far through that act you are, so T is
// continuous from 0 to 9 and every animation is a pure function of it: scroll back and everything rewinds.
import { $$, clamp, damp } from './util.js';
export const ACT = { green: 0, charge: 1, drum: 2, crack: 3, drop: 4, seal: 5, coffees: 6, lab: 7, brew: 8, end: 9 };
export class Acts {
  constructor() {
    this.els = $$('[data-act]'); this.T = 0; this.target = 0; this.subs = new Set(); this.instant = false;
    this.measure();
    addEventListener('resize', () => this.measure());
    addEventListener('scroll', () => this.read(), { passive: true });
    new ResizeObserver(() => this.measure()).observe(document.body);
  }
  onMeasure(fn) { this.subs.add(fn); fn(); }
  measure() {
    const y = scrollY;
    this.tops = this.els.map((e) => e.getBoundingClientRect().top + y);
    const last = this.els[this.els.length - 1]; this.tops.push(this.tops[this.tops.length - 1] + last.offsetHeight);
    this.read(); for (const fn of this.subs) fn();
  }
  toT(y) { const t = this.tops, n = t.length - 1; if (y <= t[0]) return 0; if (y >= t[n]) return n; let i = 0; while (y >= t[i + 1]) i++; return i + (y - t[i]) / (t[i + 1] - t[i]); }
  toY(T) { const n = this.tops.length - 1; T = clamp(T, 0, n); const i = Math.min(n - 1, Math.floor(T)); return this.tops[i] + (this.tops[i + 1] - this.tops[i]) * (T - i); }
  read() { this.target = this.toT(scrollY); }
  jump(T) { scrollTo({ top: this.toY(T), behavior: 'instant' }); this.read(); this.T = this.target; }
  glide(T) { scrollTo({ top: this.toY(T), behavior: this.instant ? 'instant' : 'smooth' }); }
  update(dt) { this.T = this.instant ? this.target : damp(this.T, this.target, 7, dt); if (Math.abs(this.T - this.target) < 1e-4) this.T = this.target; return this.T; }
}
