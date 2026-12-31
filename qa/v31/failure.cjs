// failure paths: no WebGL, Opening video blocked, a world video blocked, 3G cold vs warm cache
const { chromium } = require('playwright');
const PAGE = 'http://localhost:8770/jatin-portfolio-final-v3.1.html';
const R = {};
(async () => {
  // 1. no WebGL
  let b = await chromium.launch({ args: ['--disable-3d-apis', '--disable-webgl', '--autoplay-policy=no-user-gesture-required'] });
  let p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  let errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(PAGE); await p.waitForFunction(() => window.__site && window.__site.ready, null, { timeout: 60000 });
  await p.evaluate(() => document.getElementById('comfy').scrollIntoView()); await p.waitForTimeout(800);
  await p.evaluate(() => scrollTo(0, document.getElementById('lab-tabs').getBoundingClientRect().top + scrollY - 120)); await p.waitForTimeout(4000);
  R.noWebGL = { sal: await p.evaluate(() => window.__site.comfy.state().salamander), fallbackText: await p.evaluate(() => (document.querySelector('#sal') || {}).innerText || '').then(t => t.slice(0, 160)), pageErrors: errs };
  await p.screenshot({ path: 'screens/fail-nowebgl-trellis.jpg', type: 'jpeg', quality: 75 });
  await b.close();

  b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  // 2. Opening video + Aurum video blocked
  for (const [name, opts] of [['desktop', { viewport: { width: 1440, height: 900 } }], ['mobile', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }]]) {
    const ctx = await b.newContext(opts); p = await ctx.newPage(); errs = []; p.on('pageerror', e => errs.push(e.message));
    await ctx.route(/opening-.*\.mp4|world-05-(preview|portrait)\.mp4/, r => r.abort('failed'));
    await p.goto(PAGE); await p.waitForFunction(() => window.__site && window.__site.ready, null, { timeout: 60000 });
    await p.waitForFunction(() => getComputedStyle(document.getElementById('loader')).display === 'none', null, { timeout: 60000 });
    await p.waitForTimeout(2500);
    const op = await p.evaluate(() => ({ s: window.__site.opening.state(), poster: document.getElementById('seq1-video').poster.split('/').pop(), hasSrc: document.getElementById('seq1-video').hasAttribute('src') }));
    await p.screenshot({ path: `screens/fail-${name}-opening-blocked.jpg`, type: 'jpeg', quality: 75 });
    await p.evaluate(() => document.getElementById('worlds').scrollIntoView()); await p.waitForTimeout(5000);
    const w = await p.evaluate(() => { const s = window.__site.worlds.state(); const vis = [...document.querySelectorAll('#worlds img')].filter(i => getComputedStyle(i).opacity > .5 && i.naturalWidth).map(i => i.src.split('/').slice(-2).join('/')); return { err: s.err, live: s.live, posterShown: vis, log: s.log.slice(0, 3) }; });
    await p.screenshot({ path: `screens/fail-${name}-aurum-blocked.jpg`, type: 'jpeg', quality: 75 });
    // the next world still works
    await p.evaluate(() => document.querySelector('.w-btn[data-w="1"]').click());
    await p.waitForFunction(() => window.__site.worlds.state().live && window.__site.worlds.state().cur === 1, null, { timeout: 30000 }).catch(() => {});
    const w2 = await p.evaluate(() => window.__site.worlds.state());
    R['blocked-' + name] = { opening: op, aurum: w, thenVerdant: { cur: w2.cur, live: w2.live, src: w2.src }, pageErrors: errs };
    await ctx.close();
  }
  // 3. cold vs warm cache, mobile 3G-ish, time to Aurum first frame
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); p = await ctx.newPage();
  const c = await ctx.newCDPSession(p);
  await c.send('Network.enable'); await c.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 750e3 / 8 });
  for (const run of ['cold', 'warm']) {
    const t0 = Date.now();
    await p.goto(PAGE); await p.waitForFunction(() => window.__site && window.__site.ready, null, { timeout: 90000 });
    await p.waitForFunction(() => getComputedStyle(document.getElementById('loader')).display === 'none', null, { timeout: 90000 });
    const loader = Date.now() - t0;
    await p.evaluate(() => document.getElementById('worlds').scrollIntoView());
    const t1 = Date.now();
    await p.waitForFunction(() => window.__site.worlds.state().live, null, { timeout: 90000 }).catch(() => {});
    R['3g-' + run] = { loaderMs: loader, aurumLiveMs: Date.now() - t1, opening: await p.evaluate(() => window.__site.opening.state().mode) };
  }
  await b.close();
  console.log(JSON.stringify(R, null, 1));
})();
