// Whole-page health pass: scrolls slowly from top to bottom and back, and records
// console errors, failed requests (network errors and HTTP >= 400), the largest number of media
// downloads in flight at once (and which), cumulative layout shift, horizontal overflow per
// chapter, long tasks, and JS heap (Chromium only). Optional network throttle (Chromium only).
// usage: node health.cjs <url> <desktop|mobile|landscape> <out.json> [--slow]
const { launch, NAME } = require('./browser.cjs');
const fs = require('fs');
const [url, dev = 'desktop', out = 'health.json', ...flags] = process.argv.slice(2);
const SLOW = flags.includes('--slow');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const DEV = {
  desktop: { viewport: { width: 1440, height: 900 } },
  mobile: { viewport: { width: 390, height: 844 }, hasTouch: true, ...(NAME !== 'firefox' ? { isMobile: true } : {}) },
  landscape: { viewport: { width: 844, height: 390 }, hasTouch: true, ...(NAME !== 'firefox' ? { isMobile: true } : {}) },
}[dev];
(async () => {
  const b = await launch();
  const ctx = await b.newContext(DEV); const p = await ctx.newPage();
  const consoleErr = [], pageErr = [], failed = [], bad = [];
  p.on('console', m => { if (m.type() === 'error') consoleErr.push(m.text().slice(0, 200)); });
  p.on('pageerror', e => pageErr.push(e.message.slice(0, 200)));
  const isMedia = u => /\.(mp4|webm|glb|m4a|mp3)(\?|#|$)/i.test(u);
  const inflight = new Map(); let maxMedia = 0, maxMediaSet = [];
  const started = r => { if (isMedia(r.url())) { inflight.set(r, r.url()); if (inflight.size > maxMedia) { maxMedia = inflight.size; maxMediaSet = [...inflight.values()].map(u => u.split('/').pop().split('#')[0]); } } };
  const ended = r => inflight.delete(r);
  p.on('request', started);
  p.on('requestfinished', ended);
  p.on('requestfailed', r => { ended(r); const f = r.failure(); const t = f && f.errorText || ''; // aborted media range requests are normal (seek, pause, source swap)
    if (!/ABORTED|NS_BINDING_ABORTED|cancelled|Load request cancelled/i.test(t)) failed.push(r.url().split('?')[0].slice(-90) + ' ' + t); });
  p.on('response', r => { if (r.status() >= 400) bad.push(r.status() + ' ' + r.url().slice(-90)); });
  if (SLOW && NAME === 'chromium') {
    const cdp = await ctx.newCDPSession(p);
    await cdp.send('Network.enable');
    // roughly a slow 4G phone connection: 1.6 Mb/s down, 150 ms latency
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 750e3 / 8 });
  }
  await p.addInitScript(() => {
    window.__cls = 0; window.__lt = 0;
    try { new PerformanceObserver(l => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true }); } catch (e) {}
    try { new PerformanceObserver(l => { for (const e of l.getEntries()) if (e.duration > 200) window.__lt++; }).observe({ type: 'longtask', buffered: true }); } catch (e) {}
  });
  const t0 = Date.now();
  await p.goto(url, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => { const L = document.getElementById('loader'); return window.__site && window.__site.ready && (!L || getComputedStyle(L).display === 'none'); }, null, { timeout: 90000, polling: 200 });
  const loaderGone = Date.now() - t0;
  // what is on screen at the top: Opening frame or still, never black
  const top = await p.evaluate(() => { const o = window.__site.opening && window.__site.opening.state(); return o ? { mode: o.mode, proven: o.proven, src: (o.src || '').split('/').pop() } : null; });
  const overflow = {};
  const H = await p.evaluate(() => document.documentElement.scrollHeight);
  const step = Math.round(DEV.viewport.height * 0.6);
  let worldsFirstMotionMs = null, tWorlds = 0;
  for (let y = 0; y <= H; y += step) {
    await p.evaluate(y => scrollTo({ top: y, behavior: 'instant' }), y);
    await sleep(SLOW ? 700 : 350);
    const o = await p.evaluate(() => {
      const vw = document.documentElement.clientWidth, mid = innerHeight / 2;
      const s = [...document.querySelectorAll('[data-chapter]')].find(s => { const e = s.parentElement.classList.contains('pin-spacer') ? s.parentElement : s; const r = e.getBoundingClientRect(); return r.top <= mid && r.bottom > mid; });
      const wide = document.documentElement.scrollWidth > vw + 1;
      const w = window.__site.worlds && window.__site.worlds.state();
      return { ch: s ? (s.id || 'opening') : 'footer', wide, sw: document.documentElement.scrollWidth, vw, worldsProven: w && w.proven };
    });
    if (o.wide) overflow[o.ch] = o.sw + ' > ' + o.vw;
    if (o.ch === 'worlds' && !tWorlds) tWorlds = Date.now();
    if (tWorlds && worldsFirstMotionMs === null && o.worldsProven) worldsFirstMotionMs = Date.now() - tWorlds;
  }
  await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await sleep(1500);
  const end = await p.evaluate(() => ({ cls: +window.__cls.toFixed(4), longTasks: window.__lt, heapMB: performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(1) : null, videosPlaying: [...document.querySelectorAll('video')].filter(v => !v.paused).map(v => (v.currentSrc || '').split('/').pop().split('#')[0]) }));
  const R = { browser: NAME, dev, slow: SLOW, loaderGoneMs: loaderGone, top, worldsFirstMotionMs, overflow, maxMediaInFlight: maxMedia, maxMediaSet, consoleErrors: consoleErr, pageErrors: pageErr, failedRequests: failed, httpErrors: bad, ...end };
  fs.writeFileSync(out, JSON.stringify(R, null, 1));
  console.log(JSON.stringify(R));
  await b.close();
})();
