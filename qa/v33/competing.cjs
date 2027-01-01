// Which files download while a World plays (Chromium, throttled): bytes per file over a window
// after each World is selected. usage: node competing.cjs <url> <mbps>
const { launch } = require('./browser.cjs');
const [url, mbps = '5'] = process.argv.slice(2);
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const p = await ctx.newPage();
  const cdp = await ctx.newCDPSession(p); await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: +mbps * 1e6 / 8, uploadThroughput: 750e3 / 8 });
  const urlOf = new Map(); let bytes = new Map();
  cdp.on('Network.requestWillBeSent', e => urlOf.set(e.requestId, e.request.url.split('/').pop().split('#')[0].split('?')[0]));
  cdp.on('Network.dataReceived', e => { const u = urlOf.get(e.requestId) || '?'; bytes.set(u, (bytes.get(u) || 0) + e.dataLength); });
  await p.goto(url, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => { const L = document.getElementById('loader'); return window.__site && window.__site.ready && (!L || getComputedStyle(L).display === 'none'); }, null, { timeout: 90000, polling: 200 });
  await sleep(3000);
  await p.evaluate(() => document.querySelector('#worlds').scrollIntoView());
  for (const w of [0, 1, 2]) {
    if (w) await p.evaluate(i => window.__site.worlds.go(i), w);
    await sleep(3000); bytes = new Map(); await sleep(6000);
    const s = await p.evaluate(() => window.__site.worlds.state());
    const top = [...bytes.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([u, n]) => `${u} ${(n / 1e6).toFixed(2)}MB`);
    console.log(`world ${w} playing ${s.src} waits ${s.waits} | downloaded in 6 s: ${top.join(', ')}`);
  }
  await b.close();
})();
