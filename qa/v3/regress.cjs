// 01–03 regression (v2 vs v3 at identical scroll positions), JON A/B, reduced motion, no-WebGL fallback
const { chromium } = require('playwright');
const OUT = '/tmp/claude-0/s/804914489029/scratchpad/qa';
const W = ms => new Promise(r => setTimeout(r, ms));
const GL = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
async function open(b, file, opts = {}, q = '') {
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, ...opts }); const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(`http://localhost:8770/${file}${q}`); await p.waitForFunction(() => window.__site && window.__site.ready, null, { timeout: 60000 }); await W(2500);
  return { ctx, p, errs };
}
(async () => {
  const R = {};
  const b = await chromium.launch({ args: GL });
  // 1. regression — positions as fractions of the commercial-end offset
  const shots = {};
  for (const f of ['jatin-portfolio-final-v2.html', 'jatin-portfolio-final-v3.html']) {
    const { ctx, p, errs } = await open(b, f);
    const end = await p.evaluate(() => { const s = document.querySelector('#commercial').closest('.pin-spacer') || document.querySelector('#commercial'); return s.getBoundingClientRect().bottom + scrollY - innerHeight; });
    const tag = f.includes('v2') ? 'v2' : 'v3'; shots[tag] = { end, errs };
    for (const fr of [0, 0.12, 0.25, 0.4, 0.55, 0.7, 0.85, 1]) {
      await p.evaluate(y => scrollTo(0, y), Math.round(end * fr)); await W(1800);
      await p.screenshot({ path: `${OUT}/reg-${tag}-${String(Math.round(fr * 100)).padStart(3, '0')}.png` });
    }
    await ctx.close();
  }
  R.regression = shots;
  // 2. JON A/B in page
  for (const [tag, q] of [['current', ''], ['quad', '?jon=quad']]) {
    const { ctx, p, errs } = await open(b, 'jatin-portfolio-final-v3.html', {}, q);
    await p.evaluate(() => document.querySelector('#about').scrollIntoView()); await W(9000);
    await p.mouse.move(1000, 300); await W(1500);
    R['jon_' + tag] = await p.evaluate(() => { const s = window.__site.jon.status; return { model: s.model, eyes: s.eyes, eyesAdopted: s.eyesAdopted, clips: s.clips, err: s.error || null }; });
    R['jon_' + tag].errs = errs;
    await p.locator('#jon-view').screenshot({ path: `${OUT}/jon-${tag}.png` });
    await p.click('.jon-ctrl [data-act="wave"]'); await W(900);
    await p.locator('#jon-view').screenshot({ path: `${OUT}/jon-${tag}-wave.png` });
    await ctx.close();
  }
  await b.close();
  // 3. reduced motion
  const b2 = await chromium.launch({ args: GL });
  { const { ctx, p, errs } = await open(b2, 'jatin-portfolio-final-v3.html', { reducedMotion: 'reduce' });
    await p.evaluate(() => scrollTo(0, document.querySelector('#lab-tabs').getBoundingClientRect().top + scrollY - 140)); await W(2000);
    await p.click('#lab-t1'); await p.waitForFunction(() => ['ready', 'error'].includes(window.__site.salamander.status.state), null, { timeout: 60000 }); await W(1500);
    R.reduced = { errs, autoRotate: await p.textContent('[data-sal="rotate"]'), graphOn: await p.$$eval('#lab-p1 .lab-graph li.on', l => l.length) };
    await ctx.close(); }
  await b2.close();
  // 4. no WebGL
  const b3 = await chromium.launch({ args: ['--disable-webgl', '--disable-webgl2', '--disable-3d-apis'] });
  { const { ctx, p, errs } = await open(b3, 'jatin-portfolio-final-v3.html');
    await p.evaluate(() => scrollTo(0, document.querySelector('#lab-tabs').getBoundingClientRect().top + scrollY - 140)); await W(1500);
    await p.click('#lab-t1'); await W(2000);
    R.noGL = { errs, sal: await p.evaluate(() => window.__site.salamander.status.state), msg: await p.textContent('#sal-status-t') };
    await p.locator('#sal').screenshot({ path: `${OUT}/sal-nogl.png` });
    await p.evaluate(() => document.querySelector('#about').scrollIntoView()); await W(3000);
    R.noGL.jonFallback = await p.evaluate(() => document.querySelector('#jon-fallback').classList.contains('vis'));
    await ctx.close(); }
  await b3.close();
  console.log(JSON.stringify(R, null, 1));
})();
