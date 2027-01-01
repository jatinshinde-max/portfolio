// v3.3.1 Commercial films: which file each device plays for Pepsi and 911, that it advances,
// and that a failing web file falls back to the R2 original. usage: node films-v331.cjs <url>
const { launch, NAME } = require('./browser.cjs');
const url = process.argv[2];
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await launch(); const out = [];
  for (const [dev, opts, block] of [
    ['desktop', { viewport: { width: 1440, height: 900 } }, false],
    ['phone', { viewport: { width: 390, height: 844 }, hasTouch: true, ...(NAME !== 'firefox' ? { isMobile: true } : {}) }, false],
    ['phone, web files blocked', { viewport: { width: 390, height: 844 }, hasTouch: true, ...(NAME !== 'firefox' ? { isMobile: true } : {}) }, true]]) {
    const ctx = await b.newContext(opts); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    if (block) await p.route(/assets\/media\/v331\//, r => r.abort());
    await p.goto(url, { waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => { const L = document.getElementById('loader'); return window.__site && window.__site.ready && (!L || getComputedStyle(L).display === 'none'); }, null, { timeout: 60000, polling: 200 });
    for (const title of ['Pepsi', '911 Commercial']) {
      const i = await p.evaluate(t => [...document.querySelectorAll('.cm-film')].findIndex(b => b.textContent.includes(t)), title);
      await p.evaluate(i => document.querySelectorAll('.cm-film')[i].click(), i);
      await sleep(1500); const a = await p.evaluate(() => window.__site.viewer.state());
      await sleep(3000); const z = await p.evaluate(() => window.__site.viewer.state());
      out.push({ dev, title, src: (z.src || '').replace(/^.*\/(assets\/media\/v331|gallery\/ads)\//, '$1/'), advanced: +(z.t - a.t).toFixed(2), paused: z.paused });
      await p.keyboard.press('Escape'); await sleep(600);
    }
    if (errs.length) out.push({ dev, errors: errs });
    await ctx.close();
  }
  console.log(NAME, JSON.stringify(out, null, 0));
  await b.close();
})();
