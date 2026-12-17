// Roast it yourself. Only the round handle captures touch, so a thumb can still scroll the page over the dial.
import { origins, sellable } from '../../site.config.js';
import { $, clamp, h } from '../util.js';
import { T_MAX, T_MIN, beanCss, stage } from '../roast.js';
import { roasterSound } from '../sound.js';
import { add } from './shop.js';

const C = 370, R = 286;
const ang = (t) => 138 + ((t - T_MIN) / (T_MAX - T_MIN)) * 270;
const pt = (a, r = R) => [C + Math.cos((a * Math.PI) / 180) * r, C + Math.sin((a * Math.PI) / 180) * r];
const arc = (a, b, r = R) => { const [x, y] = pt(a, r), [u, v] = pt(b, r); return `M${x.toFixed(1)} ${y.toFixed(1)}A${r} ${r} 0 ${b - a > 180 ? 1 : 0} 1 ${u.toFixed(1)} ${v.toFixed(1)}`; };
const ZONES = [[25, 150, '#8CA86B'], [150, 196, '#C89954'], [196, 224, '#B8622F'], [224, 240, '#C93F28']];
const svg = (s) => h('div', { html: s }).firstElementChild;

export function initLab({ ui, shared }) {
  const body = $('#lab-body'); let temp = origins[0].drop;
  const marks = [[100, '100°', 'end'], [150, '150°', 'middle'], [196, '196°', 'start', 'first crack'], [224, '224°', 'start', 'second crack']].map(([t, s, a, more]) => {
    const [x, y] = pt(ang(t), R + 24), [p, q] = pt(ang(t), R - 9), [u, v] = pt(ang(t), R + 9);
    return `<path d="M${p} ${q}L${u} ${v}" stroke="currentColor" stroke-width="2"/><text x="${x}" y="${y + 5}" text-anchor="${a}">${s}${more ? `<tspan x="${x}" dy="1.25em">${more}</tspan>` : ''}</text>`;
  }).join('');
  const dial = svg(`<svg class="dial" id="dial" viewBox="0 0 740 740" role="group" aria-label="Roast dial">
    <path d="${arc(138, 408)}" fill="none" stroke="currentColor" stroke-opacity=".28" stroke-width="3" stroke-linecap="round"/>
    <g id="zones" fill="none" stroke-width="7" stroke-linecap="round"></g>${marks}
    <g class="mark" id="drop-mark"><circle r="22" fill="transparent"/><path d="M-13 0L5 -9V9Z" fill="currentColor"/></g>
    <g class="thumb" id="thumb" role="slider" tabindex="0" aria-label="Roast temperature" aria-valuemin="${T_MIN}" aria-valuemax="${T_MAX}">
      <circle r="48" fill="transparent"/><circle class="ring" r="27"/><circle r="17" fill="#fbf6ec" stroke="#261d17" stroke-width="2"/><circle id="thumb-c" r="11"/></g></svg>`);
  const guide = (t) => 84 - 78 * ((t - 25) / 215);
  const curve = svg(`<svg class="curve" viewBox="0 0 340 108" aria-hidden="true"><path d="M34 6V84H336" fill="none" stroke="currentColor" stroke-opacity=".35"/>
    <path d="M34 ${guide(196)}H336M34 ${guide(224)}H336" stroke="currentColor" stroke-opacity=".35" stroke-dasharray="3 4"/><text x="0" y="${guide(196) + 7}">196</text><text x="0" y="${guide(224) + 2}">224</text>
    <path id="lc" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><circle id="ld" r="5" fill="currentColor"/><text x="34" y="102">0:00</text><text x="336" y="102" text-anchor="end">12:00</text></svg>`);
  const out = h('output', {}), head = h('b', {}), desc = h('span', {}), live = h('span', { class: 'sr', 'aria-live': 'polite' });
  const buy = h('button', { class: 'btn', type: 'button', onclick: () => add(`bag|${origins[shared.i].id}|Whole bean|${temp}`) });
  const chips = h('div', { class: 'chips', role: 'group', 'aria-label': 'Coffee to roast' }, origins.map((o, i) => h('button', { type: 'button', onclick: () => shared.set(i) }, o.country)));
  body.append(h('div', { class: 'lab-text' }, h('h2', { id: 'lab-h' }, 'Roast it yourself.'), chips, h('div', { class: 'lab-read' }, out, h('div', {}, head, desc)), live, curve,
    h('div', { class: 'row' }, buy, h('button', { class: 'link', type: 'button', onclick: () => set(origins[shared.i].drop) }, 'Our drop point'))), dial);

  const thumb = $('#thumb', dial), dot = $('#thumb-c', dial), zones = $('#zones', dial), drop = $('#drop-mark', dial), lc = $('#lc', curve), ld = $('#ld', curve); let lt;
  function set(t, quiet) {
    t = clamp(Math.round(t), T_MIN, T_MAX); if (!quiet && t !== temp) roasterSound.temp(t);
    temp = t; ui.labTemp = t; const o = origins[shared.i], s = stage(t, o), [x, y] = pt(ang(t));
    thumb.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`); thumb.setAttribute('aria-valuenow', t); thumb.setAttribute('aria-valuetext', `${t} degrees. ${s.head}`); dot.setAttribute('fill', beanCss(t));
    zones.innerHTML = ZONES.filter((z) => t > z[0]).map((z) => `<path d="${arc(ang(z[0]), ang(Math.min(t, z[1])))}" stroke="${z[2]}"/>`).join('');
    const da = ang(o.drop), [dx, dy] = pt(da, R - 28); drop.setAttribute('transform', `translate(${dx.toFixed(1)} ${dy.toFixed(1)}) rotate(${(da + 180).toFixed(1)})`);
    out.textContent = `${t}°`; head.textContent = s.head; desc.textContent = s.body;
    const u1 = Math.pow(clamp(((t - 25) / 215 - 0.04) / 0.94, 0.0004, 1), 1 / 0.62), f = (u) => [34 + 302 * u, 84 - 78 * (0.04 + Math.pow(u, 0.62) * 0.94)], e = f(u1);
    lc.setAttribute('d', Array.from({ length: 33 }, (_, i) => f((u1 * i) / 32)).map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('')); ld.setAttribute('cx', e[0]); ld.setAttribute('cy', e[1]);
    const ok = t >= sellable.min && t <= sellable.max; buy.disabled = !ok; buy.textContent = ok ? `Add at ${t}°, $${o.price}` : t < sellable.min ? 'Not coffee yet' : 'We won’t sell you this';
    document.dispatchEvent(new Event('heat'));
    clearTimeout(lt); if (!quiet) lt = setTimeout(() => { live.textContent = `${t} degrees. ${s.head} ${s.body}`; }, 500);
  }
  const at = (e) => {
    const r = dial.getBoundingClientRect(); let a = ((Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) * 180) / Math.PI + 360) % 360; if (a < 93) a += 360;
    return T_MIN + ((clamp(a, 138, 408) - 138) / 270) * (T_MAX - T_MIN);
  };
  thumb.addEventListener('pointerdown', (e) => { e.preventDefault(); thumb.setPointerCapture(e.pointerId); thumb.focus({ preventScroll: true }); });
  thumb.addEventListener('pointermove', (e) => { if (thumb.hasPointerCapture(e.pointerId)) set(at(e)); });
  thumb.addEventListener('keydown', (e) => {
    const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 10, PageDown: -10 }[e.key];
    if (d) { e.preventDefault(); set(temp + d); } else if (e.key === 'Home') { e.preventDefault(); set(T_MIN); } else if (e.key === 'End') { e.preventDefault(); set(T_MAX); }
  });
  drop.addEventListener('click', () => set(origins[shared.i].drop));
  shared.on((i) => { [...chips.children].forEach((b, j) => b.setAttribute('aria-pressed', String(i === j))); set(origins[i].drop, true); });
  return { set };
}
