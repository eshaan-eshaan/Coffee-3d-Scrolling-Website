import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] }), p = await b.newPage();
p.on('console', (m) => m.text().startsWith('[3d]') && console.log(m.text())); await p.setViewport({ width: 1440, height: 900 });
await p.evaluateOnNewDocument(() => { window.__lt = []; new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__lt.push([Math.round(e.startTime), Math.round(e.duration)]))).observe({ type: 'longtask', buffered: true }); new PerformanceObserver((l) => l.getEntries().forEach((e) => (window.__lcp = Math.round(e.startTime)))).observe({ type: 'largest-contentful-paint', buffered: true }); });
for (const run of ['cold', 'warm']) { await p.goto('http://localhost:5195/?timing', { waitUntil: 'load' }); await p.waitForFunction(() => window.__brew?.scene?.full, { timeout: 60000 }); console.log(run, 'LCP', await p.evaluate(() => window.__lcp), 'long tasks [start, ms]:', JSON.stringify(await p.evaluate(() => window.__lt.filter((x) => x[1] > 120)))); }
await b.close();
