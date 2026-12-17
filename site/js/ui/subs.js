import { origins, tiers } from '../../site.config.js';
import { $, h } from '../util.js';
import { add, hasFree } from './shop.js';

export function initSubs({ shared }) {
  let every = 'monthly'; const root = $('#subscriptions'), grid = h('div', { class: 'tiers' });
  const sel = h('select', { 'aria-label': 'First coffee', onchange: () => shared.set(sel.selectedIndex) }, origins.map((o) => h('option', {}, `Start with ${o.country} ${o.region}`)));
  const seg = h('div', { class: 'seg', role: 'group', 'aria-label': 'How often' }, [['monthly', 'Monthly'], ['biweekly', 'Every two weeks']].map(([k, t]) => h('button', { type: 'button', 'data-k': k, onclick: () => { every = k; draw(); } }, t)));
  root.append(h('div', { class: 'subs-head' }, h('h2', { id: 'subs-h' }, 'A steady supply, starting free.'), h('div', { class: 'subs-opts' }, h('span', { class: 'pick' }, sel), seg)), grid);
  function draw() {
    [...seg.children].forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.k === every))); sel.selectedIndex = shared.i; const o = origins[shared.i];
    grid.replaceChildren(...tiers.map((t) => h('article', { class: `tier${t.featured ? ' main' : ''}` },
      h('h3', {}, t.name), h('p', { class: 'price' }, `$${t.price[every]} `, h('small', {}, t.unit)), h('p', {}, t.line), h('ul', {}, t.points.map((p) => h('li', {}, p))),
      h('button', { class: 'btn', type: 'button', 'data-tier': t.id, onclick: () => add(t.id === 'free' ? `free|${o.id}` : `sub|${t.id}|${every}|${o.id}`, { open: true, from: `[data-tier=${t.id}]` }) }, t.id === 'free' && hasFree() ? 'Sample in your bag' : t.cta))));
  }
  shared.on(draw); return { draw };
}
