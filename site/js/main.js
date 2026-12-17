// Ties the page together. The words and the shop work straight away; the 3D loads behind them and fades in when its first frame exists.
import { origins } from '../site.config.js';
import { $, $$, clamp, reduced, sstep } from './util.js';
import { Acts } from './acts.js';
import { initShop } from './ui/shop.js';
import { initCoffees } from './ui/coffees.js';
import { initLab } from './ui/lab.js';
import { initBrew } from './ui/brew.js';
import { initSubs } from './ui/subs.js';
import { roasterSound } from './sound.js';

const root = document.documentElement, N = origins.length;
const ui = { labTemp: origins[0].drop, waterTemp: 95, cupFill: null, pouring: false };
/** The coffee the visitor last chose. The lab, the brew recipe and the subscription all follow it. */
const shared = { i: 0, f: [], on(fn) { this.f.push(fn); fn(this.i); }, set(i) { this.i = i; for (const fn of this.f) fn(i); } };
const atCoffee = (k) => 6 + (k + 0.36) / N;

const coffees = initCoffees({ shared, go: (i) => leap(atCoffee(i)) });
const lab = initLab({ ui, shared });
initBrew({ ui, shared });
const subs = initSubs({ shared });
initShop(() => subs.draw());
$('#year').textContent = new Date().getFullYear();
const acts = new Acts(); acts.instant = reduced;

// ── getting around ─────────────────────────────────────────────────────────
/** Long jumps cut through a short fade instead of racing the whole film past the visitor's eyes. */
function cutTo(move, focus) {
  root.classList.add('cut');
  setTimeout(() => { move(); acts.read(); acts.T = acts.target; focus?.focus({ preventScroll: true }); setTimeout(() => root.classList.remove('cut'), 60); }, reduced ? 0 : 230);
}
function leap(T, focus) {
  const y = acts.toY(T);
  if (Math.abs(y - scrollY) < innerHeight * 1.4 && !reduced) { scrollTo({ top: y, behavior: 'smooth' }); focus?.focus({ preventScroll: true }); } else cutTo(() => scrollTo({ top: y, behavior: 'instant' }), focus);
}
const HOME = { green: 0, charge: 1.32, drum: 2.3, crack: 3.62, drop: 4.75, seal: 5.55, coffees: atCoffee(0), lab: 7.45, brew: 8.02 };
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]'); if (!a || e.metaKey || e.ctrlKey) return;
  const id = a.hash.slice(1), el = document.getElementById(id); if (!el) return;
  e.preventDefault(); menu(false); if ($('#bag').open) $('#bag').close();
  if (id in HOME) leap(HOME[id], el.matches('section') ? el : null);
  else if (Math.abs(el.getBoundingClientRect().top) > innerHeight * 1.4) cutTo(() => el.scrollIntoView({ behavior: 'instant' }), el);
  else { el.scrollIntoView({ behavior: reduced ? 'instant' : 'smooth' }); el.focus({ preventScroll: true }); }
  history.replaceState(null, '', a.hash);
});
function menu(open) { root.classList.toggle('menu-open', open); $('#menu').setAttribute('aria-expanded', String(open)); }
$('#menu').addEventListener('click', () => menu(!root.classList.contains('menu-open')));
addEventListener('keydown', (e) => { if (e.key === 'Escape' && root.classList.contains('menu-open')) { menu(false); $('#menu').focus(); } });
$('#sound').addEventListener('click', (e) => { const on = roasterSound.toggle(); e.currentTarget.setAttribute('aria-pressed', String(on)); e.currentTarget.textContent = on ? 'Sound on' : 'Sound off'; });

// ── words that come and go with the scroll: [fade-in start, end, fade-out start, end] in T ─────────
const beats = $$('[data-b]').map((el) => ({ el, b: el.dataset.b.split(' ').map(Number), home: el.id === 'lab-body' ? 7.45 : el.classList.contains('hero') ? 0 : null }));
coffees.panels.forEach((el, k) => beats.push({ el, home: atCoffee(k), b: [k ? 6 + (k - 0.06) / N : 5.86, k ? 6 + (k + 0.1) / N : 5.98, 6 + (k + 0.66) / N, 6 + (k + 0.8) / N] }));
beats.push({ el: $('#coffees-h'), b: [5.86, 5.98, 6.93, 6.97] }, { el: $('#dots'), b: [5.9, 6, 6.93, 6.98], home: atCoffee(0) });
for (const x of beats) x.el.addEventListener('focusin', () => { if (x.o < 0.5 && x.home != null && !root.classList.contains('flat')) acts.jump(x.home); });   // tabbing to something hidden brings its scene on

const INK = { green: ['#1d2a1a', '#46553f', '#1d2a1a', '#f3f6ea'], dark: ['#f6e9d6', '#d9c3a8', '#f6e9d6', '#1a100a'], cream: ['#261d17', '#5a4a3c', '#261d17', '#f4ece0'] };
const fill = $('#thermo-fill'), marks = $$('.thermo a'), navs = $$('#nav a'), foot = $('.foot'), scrim = $('#scrim'); let key = '', cracked = false;
function dress(T) {
  for (const x of beats) {
    const o = sstep(x.b[0], x.b[1], T) * (1 - sstep(x.b[2], x.b[3], T)); if (o === x.o) continue; x.o = o;
    x.el.style.opacity = o; x.el.style.transform = reduced || o === 1 ? '' : `translateY(${(T < (x.b[1] + x.b[2]) / 2 ? 1 - o : o - 1) * 34}px)`; x.el.classList.toggle('off', o < 0.4);
  }
  const q = clamp(Math.round((T - 6) * N - 0.35), 0, N - 1), th = origins[q].theme, end = acts.tops[9], solid = T > 8.03 || scrollY > end - 90 || (root.classList.contains('flat') && scrollY > 40), onFoot = foot.getBoundingClientRect().top < 40;
  const ink = onFoot ? INK.dark : solid || root.classList.contains('flat') ? INK.cream : T < 1.2 ? INK.green : T < 5.12 ? INK.dark : T < 5.9 ? INK.cream : T < 7.06 ? [th.ink, th.muted, th.btn, th.btnInk] : T < 7.79 ? (ui.labTemp < 187 ? INK.cream : INK.dark) : INK.cream;
  const nav = scrollY > end - 200 ? 3 : T >= 8 ? 2 : T >= 7.05 ? 1 : T >= 5.86 ? 0 : -1, now = `${ink}|${solid}|${onFoot}|${T > 5.72}|${q}|${Math.floor(T)}|${nav}`;
  if (now !== key) {
    key = now; ['--ink', '--muted', '--btn', '--btn-ink'].forEach((k, i) => root.style.setProperty(k, ink[i]));
    root.classList.toggle('solid', solid); root.classList.toggle('dark-foot', onFoot); root.classList.toggle('past-film', T > 5.72); coffees.mark(q);
    const set = (els, i) => els.forEach((e, j) => (i === j ? e.setAttribute('aria-current', 'true') : e.removeAttribute('aria-current'))); set(marks, Math.min(5, Math.floor(T))); set(navs, nav);
    root.style.setProperty('--veil', T < 1.2 ? '#dfe7d2' : T < 5 ? '#150905' : T < 5.9 || T > 7.9 ? '#efe4d2' : T < 7.06 ? th.bg : '#1d0c06');
  }
  scrim.style.opacity = sstep(1.5, 1.95, T) * (1 - sstep(4.95, 5.12, T));
  if (T < 5.9) fill.style.transform = `scaleY(${clamp(T / 5.72).toFixed(3)})`;
  if (T > 3.33 !== cracked) { cracked = T > 3.33; if (cracked && T < 3.8) roasterSound.crack(); }
}

// ── the 3D ─────────────────────────────────────────────────────────────────
// With reduced motion the film becomes a set of stills: each scene holds one pose and no camera travels.
const POSES = [0, 1.45, 2.3, 2.85, 3.62, 4.8, 5.86, ...origins.map((_, k) => atCoffee(k)), 7.45, 8.5], still = (T) => POSES.reduce((a, p) => (Math.abs(p - T) < Math.abs(a - T) ? p : a), 0);
const box = (el, stage, left = 0) => { const r = el.getBoundingClientRect(), s = stage.getBoundingClientRect(); return { x: r.left - s.left + left, y: r.top - s.top, w: r.width, h: r.height }; };
const slots = () => ({ coffees: box($('#slot-coffees'), $('#coffees-stage')), lab: box($('#dial'), $('#lab-stage')), brew: box($('#slot-brew'), $('.brew-cup'), $('.brew-cup').getBoundingClientRect().left) });
let scene = null, last = performance.now();
function loop(now) {
  requestAnimationFrame(loop); const dt = Math.min(0.1, (now - last) / 1000); last = now; if (document.hidden) return;
  const T = acts.update(dt); dress(T); scene?.frame(reduced ? still(T) : T, scrollY > acts.tops[9] + 4);      // nothing is drawn once the plain sections cover it
}
dress(acts.T); requestAnimationFrame(loop);

function flat() { root.classList.add('flat'); root.classList.remove('three'); acts.measure(); }
async function open3d() {
  if (new URLSearchParams(location.search).has('flat')) return flat();
  if (!window.WebGL2RenderingContext) return flat();
  try {
    const fonts = ['600 40px "Playfair Display"', 'italic 400 40px "Playfair Display"', '800 40px "Plus Jakarta Sans"', '400 20px "IBM Plex Mono"', '600 20px "IBM Plex Mono"'];   // the bag label is drawn with these
    const [{ createScene }] = await Promise.all([import('./scene/index.js'), ...fonts.map((f) => document.fonts.load(f).catch(() => {}))]);
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 20))));      // let the headline reach the screen before any heavy work
    scene = await createScene({ canvas: $('#scene'), acts, origins, ui, reduced, slots }); root.classList.add('three');
  } catch (err) { console.error(err); flat(); }
}
window.__brew = { acts, ui, shared, lab, get scene() { return scene; }, goto: (T) => acts.jump(T) };      // for tests and tinkering
open3d();
