// JON A/B in the v3 page: current (default) vs ?jon=quad candidate, idle + wave, same camera
const { chromium } = require('playwright');
const OUT = process.argv[2] || '/tmp/claude-0/s/804914489029/scratchpad/qa';
const W = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const R = {};
  for (const [tag, q] of [['current', ''], ['quad', '?jon=quad']]) {
    const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage(); const errs = [];
    p.on('pageerror', e => errs.push(e.message));
    await p.goto(`http://localhost:8770/jatin-portfolio-final-v3.html${q}`); await p.waitForFunction(() => window.__site && window.__site.ready, null, { timeout: 60000 });
    await p.evaluate(() => document.querySelector('#about').scrollIntoView()); await p.waitForFunction(() => document.querySelector('#jon-load').classList.contains('done'), null, { timeout: 90000 }); await W(6000);
    await p.mouse.move(980, 320); await W(1500);
    const clip = await p.evaluate(() => { const r = document.querySelector('#jon-view').getBoundingClientRect(); return { x: r.x, y: Math.max(0, r.y), width: r.width, height: Math.min(r.height, innerHeight) }; });
    await p.screenshot({ path: `${OUT}/jon-${tag}.png`, clip });
    await p.click('.jon-ctrl [data-act="wave"]'); await W(850);
    await p.screenshot({ path: `${OUT}/jon-${tag}-wave.png`, clip });
    R[tag] = await p.evaluate(() => { const s = window.__site.jon.status; return { model: s.model, eyes: s.eyes, eyesAdopted: s.eyesAdopted, clips: s.clips }; }); R[tag].errs = errs;
  }
  console.log(JSON.stringify(R, null, 1)); await b.close();
})();
