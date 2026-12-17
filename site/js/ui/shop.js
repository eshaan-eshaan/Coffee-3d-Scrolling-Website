// The bag. Only item keys and quantities are stored; names and prices always come from site.config.js, so a stale or
// tampered bag can never show a wrong price. Checkout is a demonstration and says so at every step.
import { grinds, origins, shipping, tiers } from '../../site.config.js';
import { $, h, money } from '../util.js';

const KEY = 'brewers.bag.v2';
let items = load(), dialog, step = 'bag', returnTo = null, onChange = () => {};

/** 'bag|kenya-nyeri|Whole bean|208'  ·  'sub|single|monthly|kenya-nyeri'  ·  'free|kenya-nyeri' */
export function describe(key) {
  const [kind, a, b, c] = String(key).split('|');
  const o = origins.find((x) => x.id === (kind === 'sub' ? c : a));
  if (!o) return null;
  if (kind === 'bag' && grinds.includes(b)) {
    const t = Number(c); if (!(t >= 25 && t <= 240)) return null;
    return { title: `${o.country} ${o.region}`, sub: `${o.grams} g, ${b.toLowerCase()}, dropped at ${t}°${t === o.drop ? '' : ' (your roast)'}`, price: o.price, color: o.theme.banner, max: 20 };
  }
  if (kind === 'sub') {
    const t = tiers.find((x) => x.id === a); if (!t || !(b in t.price) || t.id === 'free') return null;
    return { title: t.name, sub: `${b === 'monthly' ? 'Monthly' : 'Every two weeks'}, starting with ${o.country} ${o.region}`, price: t.price[b], color: o.theme.banner, max: 5, plan: true };
  }
  if (kind === 'free') return { title: 'Free cupping sample', sub: `60 g, ${o.country} ${o.region}. One per customer.`, price: 0, color: o.theme.banner, max: 1 };
  return null;
}
function load() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY));
    return Array.isArray(v) ? v.filter((i) => i && describe(i.key) && i.qty > 0).map((i) => ({ key: i.key, qty: Math.min(i.qty | 0, describe(i.key).max) })) : [];
  } catch { return []; }
}
let shown = null;
function commit() {
  try { localStorage.setItem(KEY, JSON.stringify(items)); } catch { /* storage blocked: the bag lasts for this visit */ }
  const n = count(), btn = $('#bag-open'); $('#bag-count').textContent = n; btn.classList.toggle('has', n > 0);
  if (shown !== null && n > shown) { btn.classList.remove('bump'); void btn.offsetWidth; btn.classList.add('bump'); }   // something went in: the count gives a small hop
  shown = n; btn.setAttribute('aria-label', `Open bag, ${n} ${n === 1 ? 'item' : 'items'}`);
  onChange(); if (dialog?.open) draw();
}
export const count = () => items.reduce((n, i) => n + i.qty, 0);
export const hasFree = () => items.some((i) => i.key.startsWith('free|'));
export function totals() {
  const sub = items.reduce((n, i) => n + describe(i.key).price * i.qty, 0), plan = items.some((i) => describe(i.key).plan);
  const ship = !sub || plan || sub >= shipping.freeFrom ? 0 : shipping.flat;
  return { sub, ship, total: sub + ship, toFree: ship ? shipping.freeFrom - sub : 0 };
}
/** open: show the bag afterwards. from: where keyboard focus should go back to when it closes. */
export function add(key, { open = false, from = null } = {}) {
  const d = describe(key); if (!d) return;
  if (key.startsWith('free|')) {
    const had = hasFree(); items = items.filter((i) => !i.key.startsWith('free|')); items.push({ key, qty: 1 });
    if (!open) toast(had ? 'One free sample per customer, so we swapped it' : 'Free sample added');
  } else {
    const it = items.find((i) => i.key === key);
    if (it) it.qty = Math.min(it.qty + 1, d.max); else items.push({ key, qty: 1 });
    if (!open) toast(`${d.title} added to your bag`);
  }
  commit(); if (open) { returnTo = from; show(); }
}
let timer;
export function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(timer); timer = setTimeout(() => t.classList.remove('on'), 2600); }

function show() { step = 'bag'; draw(); if (!dialog.open) { dialog.showModal(); document.documentElement.classList.add('locked'); } }
/** Closing and handing keyboard focus back happen together, in the same moment, never a task later. */
const close = () => { if (dialog.open) dialog.close(); settle(); };
function settle() { if (!document.documentElement.classList.contains('locked')) return; document.documentElement.classList.remove('locked'); if (returnTo || document.activeElement === document.body || !document.activeElement) ($(returnTo || '#bag-open') || $('#bag-open')).focus({ preventScroll: true }); returnTo = null; }
function setQty(key, d) {
  const i = items.find((x) => x.key === key), m = describe(key).max; i.qty = Math.min(m, i.qty + d);
  if (i.qty < 1) items = items.filter((x) => x !== i);
  commit(); ($(`[data-k="${CSS.escape(key)}"] [data-d="${d}"]:not([disabled])`, dialog) || $('.x', dialog)).focus();
}
function draw() { render(); if (dialog.open && !dialog.contains(document.activeElement)) $('#bag-h').focus(); }      // redrawing must never drop keyboard focus
function render() {
  const t = totals();
  const head = (txt) => h('div', { class: 'bag-head' }, h('h2', { id: 'bag-h', tabindex: '-1' }, txt), h('button', { class: 'x', type: 'button', 'aria-label': 'Close bag', onclick: close }, '×'));
  const demo = () => h('p', { class: 'demo' }, 'This shop is a demonstration. No payment is taken and nothing is sent.');
  const row = (a, b, c = '') => h('p', { class: `sum ${c}` }, h('span', {}, a), h('span', {}, b));
  const sums = () => [row('Subtotal', money(t.sub)), row('Shipping', t.ship ? money(t.ship) : 'Free'), row('Total', money(t.total), 'total')];
  if (step === 'done') {
    dialog.replaceChildren(head('Demo complete'), h('div', { class: 'bag-body' }, h('div', { class: 'empty' }, h('b', {}, 'That’s how it would work.'),
      h('p', {}, 'No order was placed, nothing was charged, and your details were not saved or sent anywhere.'), h('button', { class: 'btn', type: 'button', onclick: close }, 'Back to the coffee'))));
    return;
  }
  if (!items.length) {
    dialog.replaceChildren(head('Your bag'), h('div', { class: 'bag-body' }, h('div', { class: 'empty' }, h('b', {}, 'Nothing in here yet.'), h('p', {}, 'Pick a coffee, or start with the free 60 g sample.'), h('a', { class: 'btn', href: '#coffees' }, 'See the coffees'))));
    return;
  }
  if (step === 'details') {
    const field = (id, label, type, ac) => h('label', { for: id }, label, type === 'area' ? h('textarea', { id, rows: '3', required: true, autocomplete: ac }) : h('input', { id, type, required: true, autocomplete: ac }));
    const err = h('p', { class: 'err', role: 'alert' });
    const submit = (e) => {
      e.preventDefault(); const all = [...form.querySelectorAll('input, textarea')], bad = all.filter((x) => !x.value.trim() || !x.checkValidity());
      all.forEach((x) => x.removeAttribute('aria-invalid'));
      if (bad.length) {
        bad.forEach((x) => x.setAttribute('aria-invalid', 'true'));
        err.textContent = bad[0].id === 'f-mail' && bad[0].value ? 'That email address doesn’t look right.' : `Please fill in your ${{ 'f-name': 'name', 'f-mail': 'email', 'f-addr': 'address' }[bad[0].id]}.`;
        bad[0].focus(); return;
      }
      items = []; step = 'done'; commit(); $('#bag-h').focus();
    };
    const form = h('form', { class: 'form', id: 'bag-form', novalidate: true, onsubmit: submit }, field('f-name', 'Full name', 'text', 'name'), field('f-mail', 'Email', 'email', 'email'), field('f-addr', 'Delivery address', 'area', 'street-address'), err);
    dialog.replaceChildren(head('Delivery'), h('div', { class: 'bag-body' }, form, h('button', { class: 'link', type: 'button', onclick: () => { step = 'bag'; draw(); $('#bag-h').focus(); } }, 'Back to your bag')),
      h('div', { class: 'bag-foot' }, demo(), ...sums(), h('button', { class: 'btn', type: 'submit', form: 'bag-form' }, 'Place demo order')));
    $('#f-name').focus(); return;
  }
  const line = ({ key, qty }) => {
    const d = describe(key);
    const stepper = d.max > 1 ? [h('button', { type: 'button', 'data-d': '-1', 'aria-label': `One fewer ${d.title}`, onclick: () => setQty(key, -1) }, '−'), h('output', {}, qty), h('button', { type: 'button', 'data-d': '1', 'aria-label': `One more ${d.title}`, disabled: qty >= d.max, onclick: () => setQty(key, 1) }, '+')] : [];
    return h('li', { class: 'line', 'data-k': key, style: `--c:${d.color}` }, h('i', {}), h('div', {}, h('b', {}, d.title), h('span', {}, d.sub)), h('span', { class: 'amt' }, d.price ? money(d.price * qty) : 'Free'),
      h('div', { class: 'qty' }, stepper, h('button', { class: 'rm', type: 'button', 'aria-label': `Remove ${d.title}`, onclick: () => { items = items.filter((i) => i.key !== key); commit(); $('.x', dialog).focus(); } }, 'Remove')));
  };
  dialog.replaceChildren(head('Your bag'), h('div', { class: 'bag-body' }, h('ul', {}, items.map(line))),
    h('div', { class: 'bag-foot' }, demo(), t.toFree ? h('p', { class: 'sum' }, `${money(t.toFree)} more for free shipping`) : null, ...sums(), h('button', { class: 'btn', type: 'button', onclick: () => { step = 'details'; draw(); } }, 'Continue to delivery')));
}
export function initShop(fn) {
  onChange = fn; dialog = $('#bag'); $('#bag-open').addEventListener('click', show);
  dialog.addEventListener('click', (e) => { if (e.target === dialog && e.clientX < dialog.getBoundingClientRect().left) close(); });
  dialog.addEventListener('cancel', (e) => { e.preventDefault(); close(); });      // Escape
  dialog.addEventListener('close', settle);                                         // closed any other way
  commit();
}
