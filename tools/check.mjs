// check.mjs — headless-browser health check for a scroll-driven site (Chrome or Edge over the DevTools protocol, no dependencies).
//
//   node tools/check.mjs [url] [--out DIR] [--stops 8] [--only desktop,tablet,phone,reduced] [--no-shots]
//
// Needs Node 22+ (built-in WebSocket). Set CHROME_PATH to pick the browser; common install paths are tried otherwise.
// For every profile it loads the page and reports: console errors / failed requests, sideways overflow, broken images,
// dead #anchors, headings + landmarks, bytes before `load` and in total, LCP, tiny touch targets, whether a scrubbed
// hero clip really follows the scroll (and rewinds), and it saves a screenshot at evenly spaced scroll stops so you
// can LOOK at the page (open the .jpg files). Exit code 1 if any check fails.
// Why not the in-app browser pane? When it is hidden it runs no animation frames, so scroll effects look dead there.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const args = process.argv.slice(2);
const flag = (name, fallback) => { const i = args.indexOf('--' + name); return i >= 0 ? (args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : true) : fallback; };
const URL_ = args.find((a) => /^https?:\/\//.test(a)) || 'http://localhost:5180/';
const OUT = resolve(String(flag('out', 'check-out')));
const STOPS = Number(flag('stops', 8));
const SHOTS = !args.includes('--no-shots');
const ONLY = String(flag('only', 'desktop,tablet,phone,reduced')).split(',');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const CANDIDATES = [
  process.env.CHROME_PATH,
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', 'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
].filter(Boolean);
const CHROME = CANDIDATES.find((p) => existsSync(p));
if (!CHROME) { console.error('No Chrome/Edge found. Set CHROME_PATH.'); process.exit(2); }

const PROFILES = {
  desktop: { w: 1440, h: 900 },
  tablet: { w: 820, h: 1180, mobile: true },
  phone: { w: 390, h: 844, mobile: true },
  reduced: { w: 1440, h: 900, reduce: true },
};

async function open({ w, h, mobile = false, reduce = false }) {
  const port = 9300 + Math.floor(Math.random() * 600);
  const proc = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), 'wa-'))}`, '--no-first-run',
    '--hide-scrollbars', '--autoplay-policy=no-user-gesture-required', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader',
    ...(process.env.CHECK_FLAGS ? process.env.CHECK_FLAGS.split(' ') : []),      // e.g. CHECK_FLAGS="--use-angle=d3d11" for a real GPU on Windows (3D pages)
    'about:blank'], { stdio: 'ignore' });
  process.on('exit', () => { try { proc.kill(); } catch { /* already gone */ } });
  const json = async (p) => { for (let i = 0; i < 80; i++) { try { return await (await fetch(`http://127.0.0.1:${port}${p}`)).json(); } catch { await sleep(250); } } throw new Error('browser did not start'); };
  await json('/json/version');
  const ws = new WebSocket((await json('/json')).find((t) => t.type === 'page').webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  let id = 0;
  const pending = new Map();
  const problems = [];
  const reqs = new Map();
  const net = { total: 0, atLoad: 0, loaded: false, count: 0 };
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data);
    const p = d.params || {};
    if (d.id && pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id); return; }
    if (d.method === 'Runtime.exceptionThrown') problems.push('exception: ' + (p.exceptionDetails.exception?.description || p.exceptionDetails.text).split('\n')[0]);
    else if (d.method === 'Runtime.consoleAPICalled' && p.type === 'error') problems.push('console.error: ' + p.args.map((a) => a.value ?? a.description ?? '').join(' ').slice(0, 160));
    else if (d.method === 'Log.entryAdded' && !['info', 'verbose'].includes(p.entry.level)) problems.push(`${p.entry.level}: ${p.entry.text} ${p.entry.url || ''}`.slice(0, 200));
    else if (d.method === 'Network.requestWillBeSent') reqs.set(p.requestId, { url: p.request.url });
    else if (d.method === 'Network.responseReceived' && reqs.has(p.requestId)) { const r = reqs.get(p.requestId); r.status = p.response.status; if (p.response.status >= 400) problems.push(`HTTP ${p.response.status}: ${r.url}`); }
    else if (d.method === 'Network.loadingFinished') { net.total += p.encodedDataLength || 0; net.count++; if (!net.loaded) net.atLoad = net.total; }
    else if (d.method === 'Network.loadingFailed' && reqs.has(p.requestId) && !p.canceled) problems.push('request failed: ' + reqs.get(p.requestId).url);
    else if (d.method === 'Page.loadEventFired') net.loaded = true;
  };
  const send = (method, params = {}, deadline = 25000) => new Promise((res, rej) => {
    const i = ++id;
    const timer = setTimeout(() => { pending.delete(i); rej(new Error(`no answer to ${method}`)); }, deadline);
    pending.set(i, (d) => { clearTimeout(timer); res(d); });
    ws.send(JSON.stringify({ id: i, method, params }));
  });
  const ev = async (expr) => {
    const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 300));
    return r.result?.result?.value;
  };
  for (const dom of ['Page', 'Runtime', 'Log', 'Network']) await send(dom + '.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile });
  if (mobile) await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  if (reduce) await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await send('Network.setCacheDisabled', { cacheDisabled: true });
  await send('Page.addScriptToEvaluateOnNewDocument', { source: `window.__lcp = 0; new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lcp = e.startTime; }).observe({ type: 'largest-contentful-paint', buffered: true });` });
  return {
    ev, send, problems, net,
    goto: async (wait = 3000) => { await send('Page.navigate', { url: URL_ }); await sleep(wait); },
    scroll: async (y, wait = 700) => { await ev(`document.documentElement.style.scrollBehavior='auto'; scrollTo(0, ${Math.round(y)})`); await sleep(wait); },
    shot: async (file) => { const r = await send('Page.captureScreenshot', { format: 'jpeg', quality: 62 }); writeFileSync(file, Buffer.from(r.result.data, 'base64')); },
    close: () => { try { ws.close(); } catch { /* ignore */ } try { proc.kill(); } catch { /* ignore */ } },
  };
}

let passed = 0;
let warned = 0;
const failures = [];
const check = (name, ok, detail = '') => { if (ok) passed++; else failures.push(name); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${!ok && detail ? '   [' + detail + ']' : ''}`); };
const warn = (name, detail = '') => { warned++; console.log(`WARN  ${name}${detail ? '   [' + detail + ']' : ''}`); };
const MB = (b) => (b / 1048576).toFixed(2) + ' MB';

async function run(name, profile) {
  console.log(`\n=== ${name.toUpperCase()}  ${profile.w}x${profile.h}${profile.mobile ? ' (touch)' : ''}${profile.reduce ? ' (reduced motion)' : ''}`);
  const c = await open(profile);
  try {
    await c.goto(3500);
    // a 3D film page (canvas#stage + #loader) needs time to build: wait until it reports ready (window.__film.ready) or fell back to the plain view
    const isFilm = await c.ev(`!!document.querySelector('canvas#stage') && !!document.querySelector('#loader')`);
    let filmMs = 0;
    if (isFilm) {
      const t0 = Date.now();
      while (Date.now() - t0 < 90000 && !(await c.ev(`!!(window.__film && window.__film.ready) || document.documentElement.classList.contains('plain')`))) await sleep(500);
      filmMs = Date.now() - t0 + 3500;
    }
    check('no console errors, exceptions or failed/404 requests on load', c.problems.length === 0, [...new Set(c.problems)].slice(0, 6).join(' | '));
    const problemsAtLoad = c.problems.length;

    const doc = await c.ev(`(() => {
      const de = document.documentElement;
      const off = [...document.querySelectorAll('body *')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.right > innerWidth + 2 && getComputedStyle(e).position !== 'fixed' && !e.closest('[data-rail-track], .marquee, [aria-hidden="true"]'); }).slice(0, 4).map((e) => e.tagName.toLowerCase() + (e.className && e.className.baseVal === undefined ? '.' + String(e.className).split(' ')[0] : ''));
      const broken = [...document.images].filter((i) => i.complete && i.naturalWidth === 0 && i.currentSrc).map((i) => i.currentSrc.split('/').pop());
      const noAlt = [...document.images].filter((i) => !i.hasAttribute('alt')).length;
      const deadAnchors = [...document.querySelectorAll('a[href^="#"]')].map((a) => a.getAttribute('href')).filter((h) => h.length > 1 && !document.getElementById(h.slice(1)) && !document.querySelector('[name="' + h.slice(1) + '"]'));
      const tiny = [...document.querySelectorAll('a, button, [role="button"], input, select')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.right > 0 && r.left < innerWidth && (r.height < 40 || r.width < 40) && getComputedStyle(e).visibility !== 'hidden' && !e.closest('[aria-hidden="true"]') && !(e.tagName === 'A' && e.closest('p, li') && e.textContent.trim().length > 12); }).length;
      return {
        scrollWidth: de.scrollWidth, innerWidth, innerHeight, height: de.scrollHeight,
        off, broken, noAlt, deadAnchors, tiny,
        h1: document.querySelectorAll('h1').length, lang: de.lang, title: document.title, viewportMeta: !!document.querySelector('meta[name=viewport]'),
        main: !!document.querySelector('main'), desc: !!document.querySelector('meta[name=description]'),
        lcp: Math.round(window.__lcp || 0),
        fonts: document.fonts ? document.fonts.status : 'n/a',
      };
    })()`);
    check('no sideways overflow', doc.scrollWidth <= doc.innerWidth + 1, `scrollWidth ${doc.scrollWidth} > ${doc.innerWidth}; offenders: ${doc.off.join(', ')}`);
    check('no broken images', doc.broken.length === 0, doc.broken.join(', '));
    check('every <img> has an alt attribute (empty for decoration)', doc.noAlt === 0, `${doc.noAlt} missing`);
    check('every #anchor link has a target', doc.deadAnchors.length === 0, doc.deadAnchors.join(', '));
    check('one h1, <main>, lang, title, viewport meta', doc.h1 === 1 && doc.main && !!doc.lang && !!doc.title && doc.viewportMeta, `h1=${doc.h1} main=${doc.main} lang="${doc.lang}" title="${doc.title}" viewport=${doc.viewportMeta}`);
    if (!doc.desc) warn('no <meta name="description">');
    if (doc.tiny) warn(`${doc.tiny} touch targets smaller than 40px (aim for 44x44)`);
    console.log(`INFO  page is ${(doc.height / doc.innerHeight).toFixed(1)} screens tall; LCP ${doc.lcp} ms; ${c.net.count} requests; ${MB(c.net.atLoad)} before load, ${MB(c.net.total)} so far`);
    if (c.net.atLoad > 8 * 1048576) warn(`first load is ${MB(c.net.atLoad)} — over the 8 MB budget; stream the heavy parts after the first view`);
    if (doc.lcp > 4000) warn(`LCP ${doc.lcp} ms is slow on this machine (target < 2500 ms)`);

    // hero clip scrubbed by scroll (if the page has one)
    const hero = await c.ev(`(() => { const v = document.querySelector('video[data-hero-video]'); if (!v) return null; const pin = v.closest('[data-pin]'); return { noScrub: document.documentElement.classList.contains('no-scrub'), ready: v.classList.contains('is-ready'), duration: v.duration || 0, top: pin ? pin.getBoundingClientRect().top + scrollY : 0, span: pin ? pin.offsetHeight - innerHeight : 0 }; })()`);
    if (hero && !hero.noScrub) {
      await c.scroll(hero.top, 600);
      const t0 = await c.ev(`document.querySelector('video[data-hero-video]').currentTime`);
      await c.scroll(hero.top + hero.span * 0.6, 1800);
      const t1 = await c.ev(`document.querySelector('video[data-hero-video]').currentTime`);
      await c.scroll(hero.top, 1800);
      const t2 = await c.ev(`document.querySelector('video[data-hero-video]').currentTime`);
      check('hero clip is ready and follows the scroll', hero.ready && t1 > t0 + 0.2, `t at top ${t0?.toFixed?.(2)} -> 60% ${t1?.toFixed?.(2)} (ready=${hero.ready})`);
      check('hero clip rewinds when scrolling back up', t2 < t1 - 0.2, `${t1?.toFixed?.(2)} -> ${t2?.toFixed?.(2)}`);
    } else if (hero) warn('hero clip fell back to the still (no-scrub) — fine for data-saver/failed load, wrong if it happens on a normal visit');

    // AMORE-style first page (only when the page uses it)
    const reveal = await c.ev(`(() => { const s = document.querySelector('[data-hero-reveal]'); if (!s) return null; const pin = s.querySelector('[data-hero-pin]') || s.firstElementChild; const run = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hero-run')) || 1.4; return { top: s.getBoundingClientRect().top + scrollY, run, screen: pin.offsetHeight }; })()`);
    if (reveal) {
      const read = () => c.ev(`(() => { const st = document.querySelector('[data-hero-stage]'); const m = document.querySelector('[data-hero-marquee]'); const cs = getComputedStyle(st); return { scale: new DOMMatrix(cs.transform).a, radius: parseFloat(cs.borderTopLeftRadius) || 0, marquee: m ? parseFloat(getComputedStyle(m).opacity) : null }; })()`);
      const travel = reveal.run * reveal.screen;
      await c.scroll(reveal.top, 800); const a = await read();
      await c.scroll(reveal.top + travel * 0.7, 900); const b = await read();
      await c.scroll(reveal.top + travel, 900); const e = await read();
      const overTop = async (y) => { await c.scroll(y, 900); return c.ev(`(() => { const o = document.querySelector('.hero-over'); return o ? o.getBoundingClientRect().top : null; })()`); };
      const mid = await overTop(reveal.top + travel + reveal.screen * 0.5);
      await c.scroll(reveal.top, 900); const back = await read();
      check('hero reveal: full-screen at the top, shrinks into a rounded window, giant type fades in behind', a.scale > 0.98 && b.scale < 0.8 && e.scale < 0.6 && e.radius > 4 && (a.marquee ?? 0) < 0.05 && (b.marquee ?? 1) > 0.5, JSON.stringify({ a, b, e }));
      check('hero reveal: scrolling back up restores the full-screen stage', back.scale > 0.98 && back.radius < 1, JSON.stringify(back));
      if (mid !== null) check('hero reveal: the next section slides up over the end of the pinned hero', Math.abs(mid - reveal.screen * 0.5) < 60, `.hero-over top ${Math.round(mid)}px, expected ~${Math.round(reveal.screen * 0.5)}`);
    }
    const chase = await c.ev(`(() => { const s = document.querySelector('[data-chase]'); const l = s && s.querySelector('.is-left [data-chase-image]'); return l ? s.getBoundingClientRect().top + scrollY : null; })()`);
    if (chase !== null && !profile.reduce) {
      const tx = () => c.ev(`new DOMMatrix(getComputedStyle(document.querySelector('[data-chase] .is-left [data-chase-image]')).transform).e`);
      await c.scroll(Math.max(0, chase - doc.innerHeight * 0.95), 900); const far = await tx();
      await c.scroll(chase + doc.innerHeight * 0.04, 900); const near = await tx();
      check('chase: side posters start beyond the edge and slide to rest as the section arrives', Math.abs(far) > 60 && Math.abs(near) < 3, `${Math.round(far)}px -> ${Math.round(near)}px`);
    }
    const fan = await c.ev(`(() => { const f = document.querySelector('[data-fan]'); return f ? (f.closest('[data-fan-section]') || f).getBoundingClientRect().top + scrollY : null; })()`);
    if (fan !== null) {
      const spread = () => c.ev(`[...document.querySelectorAll('[data-fan] .fan-tile')].reduce((m, t) => Math.max(m, Math.abs(parseFloat(t.style.getPropertyValue('--rot')) || 0)), 0)`);
      if (!profile.reduce) { await c.scroll(0, 500); check('fan: tiles are stacked until it arrives', (await spread()) === 0); }
      await c.scroll(Math.max(0, fan - doc.innerHeight * 0.2), 1500);
      check('fan: springs open into a fan when it arrives', (await spread()) > 10, `max rotation ${await spread()}deg`);
    }

    // AURELLO-style first page (only when the page uses it)
    const cue = await c.ev(`(() => { const e = document.querySelector('.scroll-cue'); const s = e && e.closest('[data-pin]'); return s ? { top: s.getBoundingClientRect().top + scrollY, span: s.offsetHeight - innerHeight } : null; })()`);
    if (cue) {
      const op = () => c.ev(`parseFloat(getComputedStyle(document.querySelector('.scroll-cue')).opacity)`);
      await c.scroll(cue.top, 700); const o0 = await op();
      await c.scroll(cue.top + cue.span * 0.2, 800); const o1 = await op();
      check('hero: the "scroll" cue shows at the top and fades out within the first part of the pin', o0 > 0.9 && o1 < 0.1, `${o0} -> ${o1}`);
    }
    const story = await c.ev(`(() => { const s = document.querySelector('.story-slide'); return s ? { top: s.getBoundingClientRect().top + scrollY, span: s.offsetHeight - innerHeight } : null; })()`);
    if (story) {
      const x = () => c.ev(`new DOMMatrix(getComputedStyle(document.querySelector('.story-slide__line--1')).transform).e`);
      await c.scroll(story.top, 800); const x0 = await x();
      await c.scroll(story.top + story.span, 900); const x1 = await x();
      check('story: the headline lines enter from the right and slide across the screen with the scroll', x0 > doc.innerWidth * 0.85 && x1 < -doc.innerWidth * 0.6, `${Math.round(x0)}px -> ${Math.round(x1)}px of ${doc.innerWidth}`);
    }
    const chap = await c.ev(`(() => { const s = document.querySelector('[data-chapters]'); return s ? { top: s.getBoundingClientRect().top + scrollY, span: s.offsetHeight - innerHeight } : null; })()`);
    if (chap) {
      const read = () => c.ev(`[...document.querySelectorAll('[data-chapters] .scene')].map((s) => ({ on: s.classList.contains('on'), wipe: parseFloat(s.style.getPropertyValue('--wipe')) }))`);
      await c.scroll(chap.top + chap.span * 0.1, 900); const early = await read();
      await c.scroll(chap.top + chap.span * 0.5, 900); const midway = await read();
      await c.scroll(chap.top + chap.span * 0.95, 900); const late = await read();
      const last = early.length - 1;
      check('chapters: the first colour world shows, later ones wipe up over it in turn and take over', early[0].on && early[last].wipe > 95 && midway[1].wipe < 5 && late[last].on && late[last].wipe < 5 && !late[0].on, JSON.stringify({ early, midway, late }));
    }
    const dock = await c.ev(`(() => { const d = document.querySelector('[data-dock]'); if (!d) return null; const it = [...d.querySelectorAll('[data-dock-item]')]; const r = it[0].getBoundingClientRect(); return { wide: innerWidth > 980, x: r.left + r.width / 2, y: r.top + r.height / 2, n: it.length }; })()`);
    if (dock && dock.wide && !profile.mobile && !profile.reduce) {
      const scales = () => c.ev(`[...document.querySelectorAll('[data-dock-item]')].map((e) => new DOMMatrix(getComputedStyle(e).transform).a)`);
      await c.scroll(0, 400);
      await c.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: dock.x, y: dock.y, pointerType: 'mouse' });
      await sleep(900); const near = await scales();
      await c.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 5, y: 500, pointerType: 'mouse' });
      await sleep(900); const away = await scales();
      check('nav dock: the link under the pointer swells (its neighbours less) and settles back when the pointer leaves', near[0] > 1.06 && near[0] > near[near.length - 1] + 0.04 && away.every((s) => Math.abs(s - 1) < 0.01), `near ${near.map((s) => s.toFixed(2))} away ${away.map((s) => s.toFixed(2))}`);
    }
    if (dock && !dock.wide) {
      await c.scroll(0, 300);
      const menu = () => c.ev(`({ open: document.querySelector('[data-nav]').classList.contains('open'), expanded: document.querySelector('[data-nav-toggle]').getAttribute('aria-expanded'), shown: getComputedStyle(document.querySelector('[data-dock]')).display !== 'none' })`);
      await c.ev(`document.querySelector('[data-nav-toggle]').click()`); await sleep(300); const opened = await menu();
      await c.ev(`dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))`); await sleep(300); const closed = await menu();
      check('nav: the hamburger opens the link sheet and Escape closes it', opened.open && opened.expanded === 'true' && opened.shown && !closed.open && closed.expanded === 'false' && !closed.shown, JSON.stringify({ opened, closed }));
    }

    // 3D scroll film (only when the page is one: window.__film is the test hook)
    if (isFilm) {
      const f = await c.ev(`(() => { const F = window.__film; const plain = document.documentElement.classList.contains('plain'); return F ? { ready: F.ready, total: F.tl.total, tier: F.tier, plain, loaderDone: document.querySelector('#loader').classList.contains('done') } : { ready: false, plain }; })()`);
      check('film: opens in 3D (loader lifted, first frame drawn) within 30 s, not the plain fallback', f.ready && f.loaderDone && !f.plain && filmMs < 30000, JSON.stringify({ ...f, filmMs }));
      if (f.ready) {
        const lum = (await c.ev(`__film.pixels()`)).map(([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b);
        check('film: the canvas is not blank (the scene is drawing)', Math.max(...lum) - Math.min(...lum) > 40, `luminance ${Math.round(Math.min(...lum))}..${Math.round(Math.max(...lum))}`);
        const at = async (vh) => { await c.ev(`__film.goto(${vh})`); await sleep(700); return c.ev(`({ s: __film.state.s, event: __film.state.event, p: __film.stage.camera.position.toArray(), title: __film.world.parts.title.material.opacity, sun: __film.world.parts.sunText.material.opacity, sky: __film.world.parts.skyText.material.opacity })`); };
        const atId = async (id, off) => at(await c.ev(`__film.tl.byId[${JSON.stringify(id)}].s0 + ${off}`));
        const first = await at(0); const mid = await at(f.total * 0.45); const last = await at(f.total - 1);
        const moved = Math.hypot(...first.p.map((v, i) => v - mid.p[i]));
        const lastId = await c.ev(`__film.tl.events[__film.tl.events.length - 1].id`);
        check('film: scrolling flies the camera through the world and the story advances from the first event to the last', moved > 20 && first.event === (await c.ev(`__film.tl.events[0].id`)) && mid.event !== first.event && last.event === lastId, JSON.stringify({ moved: Math.round(moved), events: [first.event, mid.event, last.event], lastId }));
        const a = await atId('arrival', 20), sv = await atId('services', 60), en = await atId('enquire', 60);
        check('film: each chapter\'s text appears in the world at its own moment (title in the lake, sunlight on the paving, lettering in the sky)', a.title > 0.9 && a.sun < 0.05 && a.sky < 0.05 && sv.sun > 0.45 && sv.title < 0.05 && en.sky > 0.9 && en.title < 0.05, JSON.stringify({ a, sv, en }));
        const hot = async () => c.ev(`(() => { const h = document.querySelector('#hotspot'); if (!h) return null; const r = h.getBoundingClientRect(); return { hidden: h.hidden, inView: r.left > 0 && r.right < innerWidth && r.top > 0 && r.bottom < innerHeight }; })()`);
        const hEnd = await hot(); await at(0); const hStart = await hot();
        if (hEnd) check('film: a real link is projected over the closing in-world text and hidden elsewhere', hEnd.hidden === false && hEnd.inView && hStart.hidden === true, JSON.stringify({ hEnd, hStart }));
        await c.ev(`window.scrollTo(0, 1e9)`); await sleep(2200);
        const reach = await c.ev(`({ s: __film.state.s, total: __film.tl.total })`);
        check('film: the bottom of the page is the last frame of the journey (scroll spacer length is right)', Math.abs(reach.s - reach.total) < 2, JSON.stringify(reach));
        await c.ev(`window.scrollTo(0, 0)`); await sleep(600);
        await c.ev(`document.querySelector('#toggle-plain').click()`); await sleep(400);
        const plain = await c.ev(`({ on: document.documentElement.classList.contains('plain'), h1: document.querySelectorAll('#content h1').length, h: document.querySelector('#content').getBoundingClientRect().height, canvas: getComputedStyle(document.querySelector('canvas#stage')).display })`);
        await c.ev(`document.querySelector('#plain-exit').click()`); await sleep(400);
        const back = await c.ev(`!document.documentElement.classList.contains('plain')`);
        check('film: Simple view shows the same content as plain HTML (and returns to the film)', plain.on && plain.h1 === 1 && plain.h > 300 && plain.canvas === 'none' && back, JSON.stringify({ plain, back }));
      }
    }

    // sweep the page, saving what a visitor would see
    if (SHOTS) {
      mkdirSync(OUT, { recursive: true });
      const max = Math.max(0, doc.height - doc.innerHeight);
      for (let i = 0; i < STOPS; i++) {
        await c.scroll((max * i) / (STOPS - 1), 900);
        await c.shot(join(OUT, `${name}-${String(i).padStart(2, '0')}.jpg`));
      }
      await c.scroll(0, 300);
      console.log(`INFO  ${STOPS} screenshots -> ${OUT}  (${name}-00.jpg … ${name}-${String(STOPS - 1).padStart(2, '0')}.jpg) — open them and look`);
    }
    check('nothing new went wrong while scrolling the whole page', c.problems.length === problemsAtLoad, [...new Set(c.problems.slice(problemsAtLoad))].slice(0, 6).join(' | '));
  } finally { c.close(); }
}

console.log(`checking ${URL_}   (browser: ${CHROME})`);
for (const name of ONLY) if (PROFILES[name]) await run(name, PROFILES[name]);
console.log(`\n${passed} passed, ${failures.length} failed, ${warned} warnings`);
if (failures.length) { console.log('FAILED:\n  - ' + failures.join('\n  - ')); process.exit(1); }
process.exit(0);
