// v3.3.2: playhead trace of the 11 Commercial films in the viewer (detects restarts as well as loops).
// usage: BROWSER=... node film-trace.cjs <url> [mobile|desktop]
const { launch, NAME } = require('./browser.cjs');
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await launch(); const dev = process.argv[3] || 'mobile';
  const ctx = await b.newContext(dev === 'mobile' ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } : { viewport: { width: 1440, height: 900 } });
  const p = await ctx.newPage(); await p.goto(process.argv[2], { waitUntil: 'load' });
  await p.waitForFunction(() => window.__site && window.__site.ready, null, { timeout: 60000 }); await sleep(2500);
  await p.evaluate(() => document.getElementById('commercial').scrollIntoView()); await sleep(1500);
  await p.evaluate(() => document.querySelectorAll('.cm-film')[0].click()); await sleep(1500);
  for (let i = 0; i < 11; i++) {
    await p.evaluate(() => { const v = document.querySelector('#vw-frame video'); v.__ev = []; ['seeking', 'emptied', 'loadstart', 'ended', 'waiting', 'error'].forEach(e => v.addEventListener(e, () => v.__ev.push(e + '@' + v.currentTime.toFixed(2)))); });
    const tr = [];
    for (let k = 0; k < 16; k++) { tr.push(await p.evaluate(() => { const v = document.querySelector('#vw-frame video'); return +v.currentTime.toFixed(2); })); await sleep(200); }
    const info = await p.evaluate(() => { const v = document.querySelector('#vw-frame video'); return { title: document.getElementById('vw-title').textContent, dur: +v.duration.toFixed(2), loop: v.loop, src: (v.currentSrc || '').split('/').pop(), ev: v.__ev, paused: v.paused }; });
    console.log(NAME, dev, info.title, 'dur', info.dur, 'loop', info.loop, info.src, 'trace', tr.join(' '), 'events', info.ev.join(','));
    if (i < 10) { await p.click('#vw-next'); await sleep(1500); }
  }
  await b.close();
})();
