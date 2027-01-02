// v3.3.2: phone Opening follows the scroll both ways and stays still when the scroll stops.
// usage: BROWSER=chromium|webkit|firefox node opening-scrub.cjs <url> [portrait|landscape] [out.json]
const { launch, NAME } = require('./browser.cjs');
const fs = require('fs');
const [url, orient = 'portrait', out] = process.argv.slice(2);
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await launch();
  const vp = orient === 'portrait' ? { width: 390, height: 844 } : { width: 844, height: 390 };
  const ctx = await b.newContext({ viewport: vp, hasTouch: true, isMobile: NAME !== 'firefox', deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  const errs = [], reqs = []; let inflight = 0, maxInflight = 0;
  p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('request', r => { if (/v332\/o[pl]\//.test(r.url())) { reqs.push(r.url().split('/').slice(-2).join('/')); inflight++; maxInflight = Math.max(maxInflight, inflight); } if (/\.mp4/.test(r.url())) reqs.push('MP4 ' + r.url().split('/').pop()); });
  const done = r => { if (/v332\/o[pl]\//.test(r.url())) inflight--; };
  p.on('requestfinished', done); p.on('requestfailed', done);
  await p.goto(url, { waitUntil: 'load' });
  await p.waitForFunction(() => window.__site && window.__site.ready && getComputedStyle(document.getElementById('loader')).display === 'none', null, { timeout: 30000 }).catch(() => {});
  const st = () => p.evaluate(() => Object.assign(window.__site.openingFrames.state(), { y: Math.round(scrollY), vsrc: document.getElementById('seq1-video').getAttribute('src'), mode: window.__site.opening.state().mode }));
  const luma = () => p.evaluate(() => { const c = document.getElementById('seq1-canvas'); const x = document.createElement('canvas'); x.width = 32; x.height = 32; const g = x.getContext('2d'); g.drawImage(c, 0, 0, 32, 32); const d = g.getImageData(0, 0, 32, 32).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += .2126 * d[i] + .7152 * d[i + 1] + .0722 * d[i + 2]; return +(s / 1024).toFixed(1); });
  const R = { browser: NAME, orient, steps: [] };
  await sleep(1500);
  R.start = await st(); R.startLuma = await luma();
  await sleep(3000); R.idle3s = await st(); // no autoplay: the frame must not move
  // wait for the full sequence to arrive (local server: fast)
  await p.waitForFunction(() => window.__site.openingFrames.state().loaded >= 240, null, { timeout: 60000 }).catch(() => {});
  R.loadedAfter = (await st()).loaded;
  const span = await p.evaluate(() => document.getElementById('seq1-wrap').offsetHeight - document.getElementById('seq1-sticky').offsetHeight);
  R.span = span;
  const seq = [.1, .25, .5, .75, .95, .6, .3, .05];
  for (const f of seq) {
    const y = Math.round(span * f);
    // move there in small steps, like a finger
    const from = await p.evaluate(() => scrollY);
    for (let k = 1; k <= 12; k++) { await p.evaluate(v => scrollTo(0, v), Math.round(from + (y - from) * k / 12)); await sleep(16); }
    await sleep(600);
    const a = await st(); await sleep(1200); const b2 = await st();
    R.steps.push({ at: f, y, expect: Math.round(f * 239), drawn: a.drawn, drawnAfterIdle: b2.drawn, luma: await luma() });
  }
  R.pass = {
    noAutoplay: R.start.drawn === R.idle3s.drawn,
    noVideo: !R.idle3s.vsrc && !reqs.some(x => x.startsWith('MP4 seq') || /opening-(portrait|720)|Sequence1/.test(x)),
    follows: R.steps.every(s => Math.abs(s.drawn - s.expect) <= 1),
    staysWhenStopped: R.steps.every(s => s.drawn === s.drawnAfterIdle),
    reverses: R.steps[5].drawn < R.steps[4].drawn && R.steps[6].drawn < R.steps[5].drawn && R.steps[7].drawn < R.steps[6].drawn,
    notBlack: R.steps.every(s => s.luma > 8) && R.startLuma > 8,
    stillHidden: !R.idle3s.still,
    noErrors: errs.length === 0,
  };
  R.maxInflight = maxInflight; R.frameRequests = reqs.filter(x => !x.startsWith('MP4')).length; R.mp4 = reqs.filter(x => x.startsWith('MP4')); R.errors = errs;
  // after the Opening: Worlds next, the frame controller idle off screen
  await p.evaluate(() => document.getElementById('worlds').scrollIntoView()); await sleep(1500);
  R.atWorlds = await st();
  const txt = JSON.stringify(R, null, 1);
  if (out) fs.writeFileSync(out, txt);
  console.log(NAME, orient, JSON.stringify(R.pass), 'start', R.start.drawn, 'idle', R.idle3s.drawn, 'steps', R.steps.map(s => `${s.expect}:${s.drawn}/${s.drawnAfterIdle}`).join(' '), 'maxInflight', maxInflight, 'reqs', R.frameRequests, 'mp4', R.mp4.length, 'errs', errs.length);
  await b.close();
})();
