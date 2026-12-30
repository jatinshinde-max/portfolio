// v3 smoke: load, console errors, section checks, screenshots
const { chromium } = require('playwright');
const OUT = process.argv[3] || '/tmp/claude-0/s/804914489029/scratchpad/qa';
const PAGE = process.argv[2] || 'jatin-portfolio-final-v3.html';
(async () => {
  const fs = require('fs'); fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  for (const [name, opts] of [['desktop', { viewport: { width: 1440, height: 900 } }], ['mobile', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 }]]) {
    const ctx = await b.newContext(opts); const p = await ctx.newPage();
    const errs = [], fails = [];
    p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    p.on('pageerror', e => errs.push('PAGEERROR ' + e.message));
    p.on('requestfailed', r => fails.push(r.url() + ' ' + (r.failure() || {}).errorText));
    p.on('response', r => { if (r.status() >= 400) fails.push(r.status() + ' ' + r.url()); });
    await p.goto(`http://localhost:8770/${PAGE}`, { waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => window.__site && window.__site.ready, null, { timeout: 60000 });
    await p.waitForTimeout(2500);
    const info = await p.evaluate(() => ({ errors: window.__site.errors, overflowX: document.documentElement.scrollWidth - innerWidth, h: document.documentElement.scrollHeight }));
    for (const sec of ['comfy', 'ai', 'archive', 'about', 'contact']) {
      await p.evaluate(s => document.getElementById(s).scrollIntoView({ block: 'start' }), sec);
      await p.waitForTimeout(sec === 'comfy' ? 3500 : 2000);
      await p.screenshot({ path: `${OUT}/${name}-${sec}.png` });
    }
    console.log(name, JSON.stringify({ ...info, errs, fails: fails.slice(0, 15) }, null, 1));
    await ctx.close();
  }
  await b.close();
})();
