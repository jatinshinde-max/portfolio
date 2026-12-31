// v3.2 failure paths: no WebGL (ComfyUI Salamander + JON fallbacks), Opening + Aurum media
// unreachable (primary and fallback), slow 3G phone (time to Opening playback / Aurum motion).
// usage: node failure.cjs [page-url] [screens-dir]
const { chromium } = require('playwright');
const PAGE = process.argv[2] || 'http://localhost:8770/jatin-portfolio-final-v3.2.html';
const SHOTS = process.argv[3] || __dirname + '/screens';
const R = { checks: {} };
const ok = (k, pass, info) => { R.checks[k] = { pass: !!pass, info }; };
const ready = p => p.waitForFunction(() => window.__site && window.__site.ready, null, { timeout: 60000 });
const loaderGone = p => p.waitForFunction(() => getComputedStyle(document.getElementById('loader')).display === 'none', null, { timeout: 60000 });
// mean luma of the visible stage (a screenshot, so it is what a visitor sees)
const luma = async (p, sel) => { const buf = await p.locator(sel).screenshot({ type: 'png' }); return p.evaluate(async b64 => { const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode(); const c = document.createElement('canvas'); c.width = 64; c.height = 64; const x = c.getContext('2d'); x.drawImage(img, 0, 0, 64, 64); const d = x.getImageData(0, 0, 64, 64).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += .2126 * d[i] + .7152 * d[i + 1] + .0722 * d[i + 2]; return Math.round(s / (d.length / 4)); }, buf.toString('base64')); };
(async () => {
  // 1. no WebGL
  let b = await chromium.launch({ args: ['--disable-3d-apis', '--disable-webgl', '--autoplay-policy=no-user-gesture-required'] });
  let p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  let errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(PAGE); await ready(p);
  await p.evaluate(() => scrollTo(0, document.getElementById('lab-tabs').getBoundingClientRect().top + scrollY - 120)); await p.waitForTimeout(4000);
  const sal = await p.evaluate(() => ({ state: window.__site.comfy.state().salamander, text: ((document.querySelector('#sal') || {}).innerText || '').slice(0, 200) }));
  await p.screenshot({ path: `${SHOTS}/fail-nowebgl-trellis.jpg`, type: 'jpeg', quality: 75 });
  await p.evaluate(() => document.getElementById('jon-view').scrollIntoView({ block: 'center' })); await p.waitForTimeout(3000);
  const jon = await p.evaluate(() => { const f = document.getElementById('jon-fallback'); return { fallbackVisible: getComputedStyle(f).display !== 'none' && f.offsetParent !== null, text: f.innerText }; });
  await p.screenshot({ path: `${SHOTS}/fail-nowebgl-jon.jpg`, type: 'jpeg', quality: 75 });
  ok('no WebGL: Salamander shows its fallback, no page errors', /unavailable|original|webgl|3d/i.test(sal.text) && !errs.length, { sal, errs });
  ok('no WebGL: JON shows its fallback', jon.fallbackVisible, jon);
  await b.close();

  b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  // 2. Opening + Aurum unreachable: derivative AND R2 master both fail
  for (const [name, opts] of [['desktop', { viewport: { width: 1440, height: 900 } }], ['mobile', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }]]) {
    const ctx = await b.newContext(opts); p = await ctx.newPage(); errs = []; p.on('pageerror', e => errs.push(e.message));
    await ctx.route(/opening-(portrait|720)\.mp4|Sequence1\.mp4|world-05-(preview|portrait)\.mp4/, r => r.abort('failed'));
    await p.goto(PAGE); await ready(p); await loaderGone(p); await p.waitForTimeout(2500);
    const op = await p.evaluate(() => ({ s: window.__site.opening.state(), still: !document.getElementById('seq1-still').classList.contains('off') }));
    const opL = await luma(p, '#seq1-sticky');
    await p.screenshot({ path: `${SHOTS}/fail-${name}-opening-unreachable.jpg`, type: 'jpeg', quality: 75 });
    ok(`${name}: Opening unreachable → real still shown, not black`, op.still && opL > 8, { state: op.s, luma: opL });
    await p.evaluate(() => document.getElementById('worlds').scrollIntoView()); await p.waitForTimeout(5000);
    const w = await p.evaluate(() => window.__site.worlds.state());
    const wL = await luma(p, '#worlds');
    await p.screenshot({ path: `${SHOTS}/fail-${name}-aurum-unreachable.jpg`, type: 'jpeg', quality: 75 });
    ok(`${name}: Aurum unreachable → Aurum poster shown, not black`, w.poster && wL > 8, { poster: w.poster, err: w.err, fellBack: w.fellBack, luma: wL });
    await p.evaluate(() => document.querySelector('.w-btn[data-w="1"]').click());
    await p.waitForFunction(() => (s => s.cur === 1 && s.proven && !s.paused)(window.__site.worlds.state()), null, { timeout: 30000 }).catch(() => {});
    const w2 = await p.evaluate(() => window.__site.worlds.state());
    ok(`${name}: Verdant still plays after Aurum failed`, w2.cur === 1 && w2.proven && !w2.paused, { cur: w2.cur, proven: w2.proven, paused: w2.paused, src: w2.src });
    ok(`${name}: no page errors with media unreachable`, !errs.length, errs);
    await ctx.close();
  }

  // 3. slow 3G phone, cold cache: time to proven Opening playback and to Aurum motion
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); p = await ctx.newPage();
  const c = await ctx.newCDPSession(p);
  await c.send('Network.enable'); await c.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 750e3 / 8 });
  const t0 = Date.now();
  await p.goto(PAGE); await ready(p);
  const stillAt = await p.waitForFunction(() => { const i = document.getElementById('seq1-still'); return i.complete && i.naturalWidth > 0; }, null, { timeout: 60000 }).then(() => Date.now() - t0).catch(() => null);
  const loaderAt = await loaderGone(p).then(() => Date.now() - t0).catch(() => null);
  const openAt = await p.waitForFunction(() => window.__site.opening.state().proven, null, { timeout: 90000 }).then(() => Date.now() - t0).catch(() => null);
  await p.evaluate(() => document.getElementById('worlds').scrollIntoView());
  const wt = Date.now();
  const posterAt = await p.waitForFunction(() => { const s = window.__site.worlds.state(); return s.poster; }, null, { timeout: 30000 }).then(() => Date.now() - wt).catch(() => null);
  const aurumAt = await p.waitForFunction(() => (s => s.proven && !s.paused)(window.__site.worlds.state()), null, { timeout: 120000 }).then(() => Date.now() - wt).catch(() => null);
  const st = await p.evaluate(() => window.__site.worlds.state());
  R.slow3g = { network: '1.6 Mbps down, 150 ms latency (emulated)', openingStillMs: stillAt, loaderGoneMs: loaderAt, openingPlayingMs: openAt, aurumPosterMs: posterAt, aurumPlayingMs: aurumAt, waits: st.waits, stalls: st.stalls };
  ok('slow 3G: Opening still visible before the loader exits, then plays', stillAt !== null && loaderAt !== null && stillAt <= loaderAt && openAt !== null, R.slow3g);
  ok('slow 3G: Aurum plays (no full-download gate)', aurumAt !== null, R.slow3g);
  await ctx.close(); await b.close();
  R.fails = Object.entries(R.checks).filter(([, v]) => !v.pass).map(([k]) => k);
  console.log(JSON.stringify(R, null, 1));
})().catch(e => { console.error(e); process.exit(1); });
