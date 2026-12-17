import { grinds, origins } from '../../site.config.js';
import { $, h, money } from '../util.js';
import { add } from './shop.js';

export function initCoffees({ shared, go }) {
  const list = $('#coffee-list'), dots = $('#dots');
  const panels = origins.map((o, i) => {
    const t = o.theme, sel = h('select', { 'aria-label': `Grind for ${o.country} ${o.region}` }, grinds.map((g) => h('option', {}, g)));
    const el = h('article', { class: 'coffee', id: o.id, style: `--world:${t.bg};--ink:${t.ink};--muted:${t.muted};--btn:${t.btn};--btn-ink:${t.btnInk};color:${t.ink}`, 'aria-labelledby': `h-${o.id}` },
      h('h3', { id: `h-${o.id}` }, o.country, ' ', h('em', {}, o.region)),
      h('p', { class: 'notes' }, o.notes.join(', ')),
      h('p', { class: 'facts' }, `${o.process}, grown at ${o.altitude}. We drop it at ${o.drop}°.`),
      h('div', { class: 'buy' },
        h('button', { class: 'btn', type: 'button', onclick: () => { shared.set(i); add(`bag|${o.id}|${sel.value}|${o.drop}`); } }, `Add ${o.grams} g, ${money(o.price)}`),
        h('span', { class: 'pick' }, sel),
        h('a', { class: 'link', href: '#lab', onclick: () => shared.set(i) }, 'Roast it yourself')));
    list.append(el); return el;
  });
  const btns = origins.map((o, i) => {
    const b = h('button', { type: 'button', 'aria-label': `${o.country} ${o.region}`, style: `--c:${o.theme.banner}`, onclick: () => { shared.set(i); go(i); } }, h('i', {}));
    dots.append(b); return b;
  });
  return { panels, mark: (i) => btns.forEach((b, j) => (i === j ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'))) };
}
