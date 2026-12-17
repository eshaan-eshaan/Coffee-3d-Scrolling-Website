// One picture with the whole brand on it (logo, colours, type, labels), to upload wherever a brand guide is asked for.
//   node brandboard.mjs        (the dev server must be running on 5195)
import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new' }), p = await b.newPage();
p.on('pageerror', (e) => console.log('EXC', e.message)); await p.setViewport({ width: 1600, height: 960, deviceScaleFactor: 1.5 }); await p.goto('http://localhost:5195/?flat', { waitUntil: 'load' });
await p.evaluate(async () => {
  const { label } = await import('/js/scene/bag.js'), { origins } = await import('/site.config.js'); const mark = document.querySelector('.wordmark svg').outerHTML;
  await Promise.all(['700 40px "Plus Jakarta Sans"', '800 40px "Plus Jakarta Sans"', '600 40px "Playfair Display"', 'italic 400 40px "Playfair Display"', '400 20px "IBM Plex Mono"', '600 20px "IBM Plex Mono"'].map((f) => document.fonts.load(f)));
  const sw = (n, c, ink) => `<div class="sw" style="background:${c};color:${ink}"><b>${n}</b><span>${c.toUpperCase()}</span></div>`;
  document.documentElement.className = ''; document.documentElement.removeAttribute('style');
  document.body.innerHTML = `<style>body{margin:0!important;background:#f4ece0!important;color:#261d17;font:400 20px/1.4 "Plus Jakarta Sans"}.bd{width:1600px;height:960px;padding:56px 64px;display:grid;grid-template-rows:auto auto auto 1fr;gap:34px;box-sizing:border-box}.lg{display:flex;align-items:center;gap:18px;font:800 46px "Plus Jakarta Sans";letter-spacing:.05em}.lg svg{width:62px;height:62px;color:#c47a4a}.hd{display:flex;justify-content:space-between;align-items:center}.hd em{font:italic 400 34px "Playfair Display"}.r{display:grid;gap:12px}.sw{border-radius:14px;padding:16px 18px;height:104px;display:flex;flex-direction:column;justify-content:space-between;box-sizing:border-box}.sw b{font-weight:700;font-size:19px}.sw span{font:400 17px "IBM Plex Mono"}.ty{display:grid;grid-template-columns:1.25fr 1fr 1fr;gap:40px;align-items:end}.ty small{display:block;font:400 16px "IBM Plex Mono";color:#65543f;margin-top:8px}.lb{display:grid;grid-template-columns:repeat(5,1fr);gap:26px;align-items:end}.lb canvas{width:100%;height:auto;border-radius:6px;display:block}</style>
  <div class="bd"><div class="hd"><div class="lg">${mark}<span>BREWERS COFFEE</span></div><em>Roasted to the second.</em></div>
  <div class="r"><div class="r" style="grid-template-columns:repeat(7,1fr)">${sw('Mist', '#EEF2E4', '#1d2a1a') + sw('Sage', '#C2D0AE', '#1d2a1a') + sw('Cream', '#F4ECE0', '#261d17').replace('class="sw" style="', 'class="sw" style="box-shadow:inset 0 0 0 2px #d8c9b0;') + sw('Pouch', '#E6DFCF', '#261d17') + sw('Copper', '#C47A4A', '#1a0f08') + sw('Ember', '#FF6A1E', '#1a0f08') + sw('Espresso', '#261D17', '#f4ece0')}</div>
  <div class="r" style="grid-template-columns:repeat(5,1fr)">${origins.map((o) => sw(o.country, o.theme.bg, o.theme.ink)).join('')}</div></div>
  <div class="ty"><div><div style="font:600 74px/1 'Playfair Display'">First crack.</div><small>Headlines: Playfair Display SemiBold</small></div><div><div style="font:700 40px/1.1 'Plus Jakarta Sans'">Whole bean, 250 g</div><small>Text: Plus Jakarta Sans</small></div><div><div style="font:600 36px/1.1 'IBM Plex Mono'">DROP 205°</div><small>Data: IBM Plex Mono</small></div></div>
  <div class="lb"></div></div>`;
  for (const o of origins) document.querySelector('.lb').append(label(o, 1120));
});
await new Promise((r) => setTimeout(r, 400)); await p.screenshot({ path: '../image-prompts/references/brand-board.png' }); await b.close();
