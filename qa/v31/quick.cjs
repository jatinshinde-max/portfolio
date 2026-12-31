// quick functional check of v3.1 on desktop + mobile
const { chromium } = require('playwright');
const PAGE = process.argv[2] || 'jatin-portfolio-final-v3.1.html';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  for (const [name, opts] of [['desktop', { viewport: { width: 1440, height: 900 } }], ['mobile', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }]]) {
    const ctx = await b.newContext(opts); const p = await ctx.newPage();
    const errs = [], fails = [];
    p.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 200)); });
    p.on('pageerror', e => errs.push('PAGEERROR ' + e.message));
    p.on('response', r => { if (r.status() >= 400) fails.push(r.status() + ' ' + r.url()); });
    await p.goto('http://localhost:8770/' + PAGE, { waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => window.__site && window.__site.ready, null, { timeout: 60000 });
    await p.waitForFunction(() => getComputedStyle(document.getElementById('loader')).display === 'none', null, { timeout: 60000 });
    await p.waitForTimeout(3000);
    const op = await p.evaluate(() => window.__site.opening.state());
    await p.evaluate(() => document.getElementById('worlds').scrollIntoView());
    await p.waitForFunction(() => window.__site.worlds.state().live, null, { timeout: 30000 }).catch(() => {});
    const w = await p.evaluate(() => ({ s: window.__site.worlds.state(), name: document.getElementById('w-name').getAttribute('aria-label'), order: [...document.querySelectorAll('.w-btn-name')].map(e => e.textContent) }));
    await p.evaluate(() => document.getElementById('comfy').scrollIntoView());
    await p.waitForTimeout(4000);
    const c = await p.evaluate(() => ({ s: window.__site.comfy.state(), tabs: [...document.querySelectorAll('.lab-tab .t')].map(e => e.textContent), sel: document.querySelector('.lab-tab[aria-selected=true] .t').textContent, vis: [...document.querySelectorAll('.lab-panel')].filter(p => !p.hidden).map(p => p.dataset.case) }));
    console.log(name, JSON.stringify({ op, w, c: { ...c, s: { ...c.s, salamander: c.s.salamander && c.s.salamander.state } }, errs, fails }, null, 0));
    await ctx.close();
  }
  await b.close();
})();
