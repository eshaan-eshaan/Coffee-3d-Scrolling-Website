// Screenshots at given moments of the film.  node shots.mjs <outDir> <WxH[m]> <T,T,...> [query]
import puppeteer from 'puppeteer-core';
import { mkdirSync } from 'node:fs';
const [out, size, ts, query = ''] = process.argv.slice(2), phone = size.endsWith('m'), [w, h] = size.replace('m', '').split('x').map(Number);
mkdirSync(out, { recursive: true });
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu', '--hide-scrollbars'] });
const p = await b.newPage(); const log = [];
p.on('console', (m) => { if (['error', 'warn', 'warning'].includes(m.type())) log.push(`${m.type()}: ${m.text().slice(0, 700)}`); }); p.on('pageerror', (e) => log.push('EXC ' + e.message)); p.on('requestfailed', (r) => log.push('FAIL ' + r.url())); p.on('response', (r) => { if (r.status() >= 400) log.push(r.status() + ' ' + r.url()); });
await p.setViewport({ width: w, height: h, deviceScaleFactor: 1, isMobile: phone, hasTouch: phone });
const t0 = Date.now(); await p.goto(`http://localhost:5195/${query}`, { waitUntil: 'load' });
await p.waitForFunction(() => window.__brew?.scene?.ready || document.documentElement.classList.contains('flat'), { timeout: 60000 }).catch(() => log.push('not ready')); const t1 = Date.now();
await p.waitForFunction(() => window.__brew?.scene?.full || document.documentElement.classList.contains('flat'), { timeout: 60000 }).catch(() => log.push('not full')); const t2 = Date.now();
console.log(`first 3D frame ${t1 - t0} ms, everything built ${t2 - t0} ms, tier ${await p.evaluate(() => window.__brew?.scene?.tier)}, tops ${await p.evaluate(() => window.__brew.acts.tops.map(Math.round).join(' '))}`);
for (const t of ts.split(',')) {
  await p.evaluate((T) => { if (T === 'end') scrollTo(0, 1e7); else if (String(T).startsWith('y')) { const a = window.__brew.acts; scrollTo({ top: a.tops[9] + Number(T.slice(1)), behavior: 'instant' }); } else window.__brew.goto(Number(T)); }, t);
  await new Promise((r) => setTimeout(r, 900)); await p.screenshot({ path: `${out}/${String(t).padStart(4, '0')}.png` });
}
console.log([...new Set(log)].slice(0, 12).join('\n') || 'no console problems'); await b.close();
