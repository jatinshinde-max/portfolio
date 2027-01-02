// v3.3.2 phone Opening edge cases: reduced motion, frames blocked (fallback), slow network, desktop unchanged.
// usage: BROWSER=... node opening-edge.cjs <url>
const { launch, NAME } = require('./browser.cjs');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const url = process.argv[2];
(async () => {
  const b = await launch(); const res = {};
  const phone = extra => b.newContext(Object.assign({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: NAME !== 'firefox' }, extra || {}));
  const ready = p => p.waitForFunction(() => window.__site && window.__site.ready && getComputedStyle(document.getElementById('loader')).display === 'none', null, { timeout: 60000 }).catch(() => {});

  { // reduced motion: the still only, no frames, no film
    const ctx = await phone({ reducedMotion: 'reduce' }); const p = await ctx.newPage(); const got = [];
    p.on('request', r => { if (/v332\/o[pl]\/|opening-|Sequence1/.test(r.url())) got.push(r.url().split('/').pop()); });
    await p.goto(url, { waitUntil: 'load' }); await ready(p); await sleep(1500);
    await p.evaluate(() => scrollTo(0, 900)); await sleep(800);
    res.reduced = await p.evaluate(() => ({ mode: window.__site.opening.state().mode, frames: !!window.__site.openingFrames, still: window.__site.opening.state().still }));
    res.reduced.requests = got; res.reduced.pass = res.reduced.mode === 'still' && !res.reduced.frames && res.reduced.still && got.filter(x => !/poster/.test(x)).length === 0;
    await ctx.close();
  }
  { // frames unavailable: still stays, play button appears, a tap plays the film
    const ctx = await phone(); const p = await ctx.newPage();
    await p.route(/v332\/o[pl]\//, r => r.abort());
    await p.goto(url, { waitUntil: 'load' }); await ready(p); await sleep(2500);
    const a = await p.evaluate(() => ({ st: window.__site.openingFrames.state(), btn: !document.getElementById('seq1-play').hidden, vsrc: document.getElementById('seq1-video').getAttribute('src') }));
    await p.tap('#seq1-play').catch(() => p.click('#seq1-play')); await sleep(3500);
    const c = await p.evaluate(() => { const v = document.getElementById('seq1-video'); return { t: v.currentTime, paused: v.paused, src: (v.currentSrc || '').split('/').pop(), still: window.__site.openingFrames.state().still }; });
    res.blocked = { before: a, afterTap: c, pass: a.st.fellBack && a.st.still && a.btn && !a.vsrc && c.t > .5 && !c.paused };
    await ctx.close();
  }
  if (NAME === 'chromium') { // 1.6 Mb/s: time to first frame, to the coarse set, to all frames
    const ctx = await phone(); const p = await ctx.newPage(); const cdp = await ctx.newCDPSession(p);
    await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 750e3 / 8 });
    const t0 = Date.now(); await p.goto(url, { waitUntil: 'domcontentloaded' });
    const marks = {}; const until = Date.now() + 90000;
    while (Date.now() < until) {
      const s = await p.evaluate(() => window.__site && window.__site.openingFrames ? window.__site.openingFrames.state() : null).catch(() => null);
      const L = await p.evaluate(() => getComputedStyle(document.getElementById('loader')).display).catch(() => '');
      const t = Date.now() - t0;
      if (L === 'none' && !marks.loader) marks.loader = t;
      if (s && s.ready && !marks.firstFrame) marks.firstFrame = t;
      if (s && s.loaded >= 9 && !marks.every32) marks.every32 = t;   // 0, 239 and every 32nd: the whole range scrubs
      if (s && s.loaded >= 31 && !marks.every8) marks.every8 = t;
      if (s && s.loaded >= 240) { marks.all = t; break; }
      await sleep(250);
    }
    res.slow = marks;
    await ctx.close();
  }
  { // desktop: unchanged scrub controller, no frames
    const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } }); const p = await ctx.newPage(); const got = [];
    p.on('request', r => { if (/v332\/o[pl]\//.test(r.url())) got.push(r.url()); });
    await p.goto(url, { waitUntil: 'load' }); await ready(p); await sleep(1500);
    const span = await p.evaluate(() => document.getElementById('seq1-wrap').offsetHeight - innerHeight);
    await p.mouse.move(700, 450);
    for (let k = 0; k < 20; k++) { await p.mouse.wheel(0, span / 2 / 20); await sleep(30); }
    await sleep(2500);
    const d = await p.evaluate(() => ({ st: window.__site.opening.state(), frames: window.__site.openingFrames, canvas: getComputedStyle(document.getElementById('seq1-canvas')).display, y: scrollY, dur: document.getElementById('seq1-video').duration }));
    res.desktop = { mode: d.st.mode, src: d.st.src, t: d.st.t, expectT: +(d.y / span * d.dur).toFixed(2), canvas: d.canvas, frameRequests: got.length, pass: d.st.mode === 'scrub' && d.st.src === 'Sequence1.mp4' && d.frames === null && d.canvas === 'none' && got.length === 0 && Math.abs(d.st.t - d.y / span * d.dur) < .6 };
    await ctx.close();
  }
  console.log(NAME, JSON.stringify(res));
  await b.close();
})();
