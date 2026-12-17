import { methods, origins } from '../../site.config.js';
import { $, clamp, h, mmss } from '../util.js';

// [start second, name, grams in the cup by the end of this step, what to do]
function stepsFor(m, dose, water, o) {
  if (m.id === 'espresso') return [[0, 'Pre-infuse', water * 0.12, 'Soft pressure for six seconds, so the puck settles evenly.'], [7, 'Full extraction', water * 0.65, 'Up to 9 bar. Watch for a warm, syrupy flow.'], [22, 'Taper', water, `Stop at ${water} g to keep the ${o.notes[0]} clear.`]];
  if (m.id === 'aeropress') return [[0, 'Bloom and stir', dose * 2.5, 'Wet all the grounds, then stir three times.'], [30, 'Fill', water, 'Top up, then rest the plunger on top to hold it.'], [90, 'Press', water, 'Press slowly for about 40 seconds. Stop at the hiss.']];
  return [[0, 'Bloom', dose * 2.5, 'Pour in slow spirals and swirl the brewer once.'], [45, 'First pour', water * 0.62, 'A steady, circling pour. Keep the level even.'], [90, 'Final pour', water, 'Give it one light spin and let it drain flat.']];
}

export function initBrew({ ui, shared }) {
  let o = origins[0], m = methods.find((x) => x.id === o.brew), dose = m.dose[1], ratio = m.ratio[1], el = 0, t0 = 0, raf = 0, cur = -1, water, temp, plan;
  const seg = h('div', { class: 'seg', role: 'group', 'aria-label': 'Brew method' }, methods.map((x) => h('button', { type: 'button', onclick: () => { use(x); stop(); } }, x.name)));
  const sel = h('select', { id: 'brew-o', onchange: () => shared.set(sel.selectedIndex) }, origins.map((x) => h('option', {}, `${x.country} ${x.region}`)));
  const rd = h('input', { type: 'range', id: 'brew-d', step: '1', oninput: () => { dose = +rd.value; draw(); } }), rr = h('input', { type: 'range', id: 'brew-r', oninput: () => { ratio = +rr.value; draw(); } });
  const od = h('output', { for: 'brew-d' }), or = h('output', { for: 'brew-r' }), res = h('dl', { class: 'result' }), clock = h('p', { class: 'time', role: 'timer', 'aria-label': 'Brew timer' }), list = h('ol', { class: 'steps' }), say = h('p', { class: 'sr', 'aria-live': 'assertive' });
  const go = h('button', { class: 'btn', type: 'button', onclick: () => (raf ? pause() : start()) }), reset = h('button', { class: 'link', type: 'button', onclick: () => stop() }, 'Reset');
  $('#brew-col').append(h('h2', { id: 'brew-h' }, 'Brew it to its drop point.'), h('p', {}, 'Darker roasts want cooler water. Pick your coffee and the recipe follows.'),
    h('div', { class: 'card' }, seg, h('label', { class: 'field', for: 'brew-o' }, h('span', {}, 'Coffee'), sel), h('label', { class: 'field', for: 'brew-d' }, h('span', {}, 'Dose', od), rd), h('label', { class: 'field', for: 'brew-r' }, h('span', {}, 'Ratio', or), rr), res),
    h('div', { class: 'card' }, h('div', { class: 'clock' }, clock, h('div', { class: 'row' }, go, reset)), list, say));

  function use(x) { m = x; dose = m.dose[1]; ratio = m.ratio[1]; }
  function draw() {
    Object.assign(rd, { min: m.dose[0], max: m.dose[2] }); rd.value = dose; Object.assign(rr, { min: m.ratio[0], max: m.ratio[2], step: m.ratio[3] }); rr.value = ratio;
    [...seg.children].forEach((b, i) => b.setAttribute('aria-pressed', String(methods[i] === m))); sel.selectedIndex = origins.indexOf(o);
    water = Math.round(dose * ratio); temp = clamp(m.base - Math.round((o.drop - 205) * 0.25), 88, 96); ui.waterTemp = temp; plan = stepsFor(m, dose, water, o);
    od.textContent = `${dose} g`; or.textContent = `1 : ${+ratio.toFixed(1)}`;
    const cell = (a, b, c) => h('div', {}, h('dt', {}, a), h('dd', {}, b, c ? h('small', {}, c) : null));
    res.replaceChildren(cell(m.id === 'espresso' ? 'Yield' : 'Water', `${water} g`), cell('Temperature', `${temp}°C`), cell('Grind', m.grind, m.microns), cell('Time', mmss(m.seconds)));
    list.replaceChildren(...plan.map(([s, n, g, note]) => h('li', {}, h('time', {}, mmss(s)), h('div', {}, h('b', {}, n), h('p', {}, note)), h('span', { class: 'g' }, `to ${Math.round(g)} g`))));
    cur = -1; tick();
  }
  function tick() {
    const on = !!raf || el > 0, done = el >= m.seconds;
    clock.replaceChildren(mmss(Math.floor(el)), h('small', {}, ` / ${mmss(m.seconds)}`));
    go.textContent = raf ? 'Pause' : done ? 'Start again' : el > 0 ? 'Resume' : 'Start timer'; reset.hidden = !(el > 0);
    let k = -1; if (on && !done) plan.forEach((p, i) => { if (el >= p[0]) k = i; });
    if (k !== cur) {
      cur = k; [...list.children].forEach((li, i) => (i === k ? li.setAttribute('aria-current', 'step') : li.removeAttribute('aria-current')));
      if (k >= 0 && raf) say.textContent = `${plan[k][1]}, to ${Math.round(plan[k][2])} grams`;
    }
    if (!on) { ui.cupFill = null; ui.pouring = false; return; }          // the 3D cup fills along with the recipe
    let g = 0; plan.forEach((p, i) => { const prev = i ? plan[i - 1][2] : 0, end = plan[i + 1]?.[0] ?? m.seconds; g += (p[2] - prev) * clamp((el - p[0]) / ((end - p[0]) * 0.8)); });
    ui.cupFill = (g / water) * 0.95; ui.pouring = !!raf && g < water * 0.995;
  }
  function loop() {
    el = Math.min(m.seconds, (performance.now() - t0) / 1000);
    if (el >= m.seconds) { raf = 0; say.textContent = 'Done. Enjoy it.'; tick(); return; }
    raf = requestAnimationFrame(loop); tick();
  }
  function start() { if (el >= m.seconds) el = 0; t0 = performance.now() - el * 1000; raf = requestAnimationFrame(loop); tick(); }
  function pause() { cancelAnimationFrame(raf); raf = 0; tick(); }
  function stop() { cancelAnimationFrame(raf); raf = 0; el = 0; draw(); }
  shared.on((i) => { if (raf) return; if (origins[i] !== o) { o = origins[i]; if (el === 0) use(methods.find((x) => x.id === o.brew)); } draw(); });   // never disturbs a running brew
}
