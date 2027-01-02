// v3.3.2: rotating the phone inside the Opening swaps the frame set and keeps the position.
const { launch, NAME } = require('./browser.cjs');
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: NAME !== 'firefox' });
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(String(e)));
  await p.goto(process.argv[2], { waitUntil: 'load' });
  await p.waitForFunction(() => window.__site && window.__site.openingFrames && window.__site.openingFrames.state().loaded >= 240, null, { timeout: 60000 });
  const span = await p.evaluate(() => document.getElementById('seq1-wrap').offsetHeight - document.getElementById('seq1-sticky').offsetHeight);
  await p.evaluate(y => scrollTo(0, y), Math.round(span * .4)); await sleep(1200);
  const st = () => p.evaluate(() => window.__site.openingFrames.state());
  const a = await st();
  await p.setViewportSize({ width: 844, height: 390 }); await sleep(2500);
  const bq = await st();
  await p.setViewportSize({ width: 390, height: 844 }); await sleep(2500);
  const c = await st();
  const near = s => Math.abs(s.progress - a.progress) < .03 && Math.abs(s.drawn - s.target) <= 2;
  const pass = a.set === 'p' && bq.set === 'l' && c.set === 'p' && near(bq) && near(c) && bq.ready && c.ready && !errs.length;
  console.log(NAME, JSON.stringify({ pass, portrait: [a.set, a.drawn, a.progress], landscape: [bq.set, bq.drawn, bq.progress, bq.still], back: [c.set, c.drawn, c.progress, c.still], errs }));
  await b.close();
})();
