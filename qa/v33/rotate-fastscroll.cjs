const { launch, NAME } = require('/home/user/portfolio/qa/v33/browser.cjs');
const U = process.env.U || 'http://127.0.0.1:8770/jatin-portfolio-final-v3.3.html', S = process.env.S || '/tmp/claude-0/s/804914489029/scratchpad/v33/final';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const luma = async (p, tag) => { const b = await p.screenshot({ path: `${S}/${tag}.jpg`, type: 'jpeg', quality: 60 }); return p.evaluate(async d => { const im = new Image(); im.src = 'data:image/jpeg;base64,' + d; await im.decode(); const c = document.createElement('canvas'); c.width = 64; c.height = 64; const x = c.getContext('2d'); x.drawImage(im, 0, 0, 64, 64); const a = x.getImageData(0, 0, 64, 64).data; let s = 0; for (let i = 0; i < a.length; i += 4) s += .2126 * a[i] + .7152 * a[i + 1] + .0722 * a[i + 2]; return +(s / 4096).toFixed(1); }, b.toString('base64')); };
(async () => {
  const b = await launch(); const out = {};
  // rotation on a phone
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.goto(U, { waitUntil: 'domcontentloaded' }); await p.waitForFunction(() => window.__site && window.__site.ready, null, { timeout: 60000 }).catch(() => {});
  await sleep(4000);
  const os = () => p.evaluate(() => { const s = window.__site.opening.state(); return { mode: s.mode, src: s.src, t: s.t, paused: s.paused }; });
  out.openPortrait = await os(); await p.setViewportSize({ width: 844, height: 390 }); await sleep(2500);
  out.openLandscape = await os(); out.openLandscapeLuma = await luma(p, 'rot-open-land');
  await p.setViewportSize({ width: 390, height: 844 }); await sleep(1500);
  await p.evaluate(() => document.getElementById('worlds').scrollIntoView()); await sleep(5000);
  const ws = () => p.evaluate(() => { const s = window.__site.worlds.state(); return { cur: s.cur, kind: s.kind, src: (s.src || '').split('/').pop(), t: +(s.t || 0).toFixed(2), paused: s.paused, proven: s.proven }; });
  out.worldsPortrait = await ws(); await p.setViewportSize({ width: 844, height: 390 }); await sleep(3000);
  out.worldsLandscape = await ws(); out.worldsLandscapeLuma = await luma(p, 'rot-worlds-land');
  await p.evaluate(() => window.__site.worlds.go(1)); await sleep(3000); out.worldsLandscapeNext = await ws();
  out.rotErrs = errs; await ctx.close();
  // fast scroll, desktop
  const c2 = await b.newContext({ viewport: { width: 1440, height: 900 } }); const q = await c2.newPage(); const e2 = []; q.on('pageerror', e => e2.push(String(e)));
  await q.goto(U, { waitUntil: 'domcontentloaded' }); await q.waitForFunction(() => window.__site && window.__site.ready, null, { timeout: 60000 }).catch(() => {});
  await sleep(3500); await q.mouse.move(720, 450);
  const H = await q.evaluate(() => document.documentElement.scrollHeight);
  for (let k = 0; k < 40; k++) { await q.mouse.wheel(0, 1200); await sleep(25); }
  await sleep(1500); out.fastDownY = await q.evaluate(() => scrollY); out.H = H;
  for (let k = 0; k < 60; k++) { await q.mouse.wheel(0, -1500); await sleep(25); }
  await sleep(2500); out.fastUpY = await q.evaluate(() => scrollY);
  out.topOpening = await q.evaluate(() => { const s = window.__site.opening.state(); return { mode: s.mode, t: s.t, src: s.src }; });
  out.topLuma = await luma(q, 'fast-top');
  out.fastErrs = e2; console.log(NAME, JSON.stringify(out, null, 1)); await b.close();
})();
