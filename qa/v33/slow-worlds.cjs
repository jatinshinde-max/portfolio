// Slow connection (Chromium throttle 1.6 Mb/s, 150 ms): scroll to the Worlds and wait; time to
// proven motion per World, waits, and what is on screen meanwhile (poster or video, never black).
const { launch, NAME } = require('./browser.cjs');
const [url, dev = 'mobile', mbps = '1.6'] = process.argv.slice(2);
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await launch();
  const ctx = await b.newContext(dev === 'desktop' ? { viewport: { width: 1440, height: 900 } } : { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  const cdp = await ctx.newCDPSession(p); await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: +mbps * 1e6 / 8, uploadThroughput: 750e3 / 8 });
  const t0 = Date.now();
  await p.goto(url, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => { const L = document.getElementById('loader'); return window.__site && window.__site.ready && (!L || getComputedStyle(L).display === 'none'); }, null, { timeout: 90000, polling: 200 });
  const loader = Date.now() - t0;
  const o = []; for (let k = 0; k < 20; k++) { const s = await p.evaluate(() => window.__site.opening.state()); if (s.proven) break; await sleep(500); }
  const opening = await p.evaluate(() => window.__site.opening.state()); const openingMs = Date.now() - t0;
  await p.evaluate(() => document.querySelector('#worlds').scrollIntoView());
  const res = [];
  for (let w = 0; w < 5; w++) {
    const ts = Date.now(); if (w) await p.evaluate(i => window.__site.worlds.go(i), w);
    let s, pictureMs = null, motionMs = null;
    for (let k = 0; k < 150; k++) {
      s = await p.evaluate(() => window.__site.worlds.state());
      const mine = s.top >= 0 && s.slotWorld[s.top] === w;
      if (pictureMs === null && mine && (s.poster || s.proven)) pictureMs = Date.now() - ts;
      if (mine && s.proven) { motionMs = Date.now() - ts; break; }
      await sleep(200);
    }
    await sleep(4000);
    const s2 = await p.evaluate(() => window.__site.worlds.state());
    res.push({ world: w, src: s2.src, ownPictureMs: pictureMs, motionMs, t4sLater: s2.t, waits: s2.waits, paused: s2.paused });
  }
  console.log(JSON.stringify({ browser: NAME, dev, mbps: +mbps, loaderMs: loader, opening: { proven: opening.proven, mode: opening.mode, at: openingMs }, worlds: res, errors: errs }));
  await b.close();
})();
