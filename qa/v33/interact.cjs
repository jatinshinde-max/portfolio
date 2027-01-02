// v3.2 interaction QA (from v3.1): skips, ComfyUI order + lazy Salamander, closing, Index, Worlds keys,
// reduced motion. usage: node interact.cjs [desktop|mobile|m360|m430|land|reduced] [screens-dir]
const { launch: launchBrowser } = require('./browser.cjs');
const MODE = process.argv[2] || 'desktop';
const SHOTS = process.argv[3] || '/home/user/portfolio/qa/v33/screens';
const PAGE = process.env.PAGE || 'jatin-portfolio-final-v3.3.html';
const VIEW = {
  desktop: { viewport: { width: 1440, height: 900 } },
  mobile: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
  m360: { viewport: { width: 360, height: 800 }, isMobile: true, hasTouch: true },
  m430: { viewport: { width: 430, height: 932 }, isMobile: true, hasTouch: true },
  land: { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true },
  reduced: { viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' },
}[MODE];
const R = { mode: MODE, checks: {} };
const ok = (k, v, info) => { R.checks[k] = { pass: !!v, ...(info !== undefined ? { info } : {}) }; };
(async () => {
  require('fs').mkdirSync(SHOTS, { recursive: true });
  const b = await launchBrowser();
  const ctx = await b.newContext(VIEW);
  const p = await ctx.newPage();
  const errs = [], fails = [], reqs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 200)); });
  p.on('pageerror', e => errs.push('PAGEERROR ' + e.message));
  p.on('request', r => reqs.push({ u: r.url(), at: Date.now() }));
  p.on('response', r => { if (r.status() >= 400) fails.push(r.status() + ' ' + r.url()); });
  const shot = n => p.screenshot({ path: `${SHOTS}/${MODE}-${n}.jpg`, type: 'jpeg', quality: 78 });
  const sy = () => p.evaluate(() => Math.round(scrollY));
  const topOf = sel => p.evaluate(s => Math.round(document.querySelector(s).getBoundingClientRect().top + scrollY), sel);
  const chapter = () => p.evaluate(() => document.querySelector('#hud-chapter .hc-txt').textContent);
  try {
    await p.goto((process.env.BASE || 'http://localhost:8770/') + PAGE, { waitUntil: 'domcontentloaded' }); // BASE: test a deployed site
    await p.waitForFunction(() => window.__site && window.__site.ready, null, { timeout: 60000 });
    await p.waitForFunction(() => getComputedStyle(document.getElementById('loader')).display === 'none', null, { timeout: 60000 });
    await p.waitForTimeout(2500);
    R.opening = await p.evaluate(() => window.__site.opening.state());
    await shot('00-opening');
    ok('no GLB during initial load', !reqs.some(r => /\.glb/.test(r.u)), reqs.filter(r => /\.glb/.test(r.u)).map(r => r.u));
    // v3.2: mouse/trackpad desktops scrub the v3 source (R2 Sequence1.mp4); touch devices, in
    // either orientation, play the jsDelivr derivative; reduced motion requests no Opening video
    { const seq = reqs.some(r => /Sequence1\.mp4/.test(r.u)), jsd = reqs.some(r => /cdn\.jsdelivr\.net.*opening-(portrait|720)\.mp4/.test(r.u));
      if (MODE === 'reduced') ok('reduced motion: no Opening video requested', !seq && !jsd);
      else if (MODE === 'desktop') ok('Opening scrubs the v3 source', seq && !jsd);
      else if (R.opening.mode === 'frames') ok('phone Opening scrubs frames, no film requested (v3.3.2)', !jsd && !seq && reqs.some(r => /v332\/o[pl]\/f001\.webp/.test(r.u)));
      else ok('phone Opening plays the light derivative', jsd && !seq); }

    // Worlds: order + keyboard
    await p.evaluate(() => document.getElementById('worlds').scrollIntoView());
    await p.waitForFunction(() => (st => st.proven && !st.paused)(window.__site.worlds.state()), null, { timeout: 30000 }).catch(() => {});
    const w0 = await p.evaluate(() => ({ name: document.getElementById('w-name').getAttribute('aria-label'), order: [...document.querySelectorAll('.w-btn-name')].map(e => e.textContent), nums: [...document.querySelectorAll('.w-btn-num')].map(e => e.textContent), cur: document.getElementById('w-cur').textContent, accent: getComputedStyle(document.getElementById('worlds')).getPropertyValue('--accent').trim(), src: window.__site.worlds.state().src }));
    ok('worlds order', w0.order.join() === 'Aurum,Verdant,Ashfall,Luminara,Helios' && w0.name === 'Aurum' && w0.cur === '01', w0);
    await p.waitForTimeout(1500);
    await shot('01-worlds-aurum');
    if (!VIEW.isMobile) {
      await p.keyboard.press('ArrowRight');
      await p.waitForFunction(() => window.__site.worlds.state().cur === 1 && (st => st.proven && !st.paused)(window.__site.worlds.state()), null, { timeout: 20000 }).catch(() => {});
      if (MODE === 'reduced') {
        // reduced motion: no autoplay; the world's poster shows with a play button
        await p.waitForTimeout(1500);
        ok('reduced motion: ArrowRight → Verdant poster + play button', await p.evaluate(() => { const st = window.__site.worlds.state(); return document.getElementById('w-name').getAttribute('aria-label') === 'Verdant' && st.poster && st.paused && !document.getElementById('w-play').hidden; }));
        await p.click('#w-play');
        await p.waitForFunction(() => (st => st.proven && !st.paused)(window.__site.worlds.state()), null, { timeout: 20000 }).catch(() => {});
        ok('reduced motion: play button starts Verdant', await p.evaluate(() => (st => st.cur === 1 && st.proven && !st.paused)(window.__site.worlds.state())));
      } else ok('worlds ArrowRight → Verdant', await p.evaluate(() => document.getElementById('w-name').getAttribute('aria-label') === 'Verdant' && (st => st.proven && !st.paused)(window.__site.worlds.state())));
    } else {
      // swipe left on the section
      const c = await ctx.newCDPSession(p);
      const ty = Math.round(VIEW.viewport.height * .55), tx = Math.round(VIEW.viewport.width * .75);
      await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: tx, y: ty }] });
      for (let i = 1; i <= 6; i++) await c.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: tx - i * 30, y: ty + 2 }] });
      await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await p.waitForFunction(() => window.__site.worlds.state().cur === 1 && (st => st.proven && !st.paused)(window.__site.worlds.state()), null, { timeout: 25000 }).catch(() => {});
      ok('worlds swipe → Verdant', await p.evaluate(() => document.getElementById('w-name').getAttribute('aria-label') === 'Verdant' && (st => st.proven && !st.paused)(window.__site.worlds.state())), await p.evaluate(() => window.__site.worlds.state()));
    }

    // Before / After → skip to Commercial
    const baTop = await topOf('#before-after');
    await p.evaluate(y => scrollTo(0, y + 900), baTop);
    await p.waitForTimeout(1200);
    await shot('02-before-after-skip');
    const skip1 = await p.$('[data-skip="#commercial"]');
    ok('skip 02 visible', await skip1.isVisible(), await skip1.boundingBox());
    const loadedBefore = await p.evaluate(() => window.__site.commercial.state().loaded);
    await skip1.click();
    await p.waitForTimeout(1500);
    const cmTop = await topOf('#commercial');
    const y1 = await sy();
    ok('skip 02 lands at Commercial', Math.abs(y1 - cmTop) <= 3, { y1, cmTop });
    ok('chapter indicator 03', !VIEW.isMobile || VIEW.viewport.width <= 640 ? true : (await chapter()) === 'Commercial CGI', await chapter());
    await p.waitForTimeout(1200);
    ok('no snap yank after skip 02', Math.abs((await sy()) - y1) <= 3, await sy());
    await shot('03-commercial-skip');

    // advance a little inside the Commercial procession, then skip to ComfyUI
    if (!VIEW.isMobile && VIEW.viewport.width >= 900) { await p.mouse.move(700, 450); for (let i = 0; i < 4; i++) { await p.mouse.wheel(0, 300); await p.waitForTimeout(150); } await p.waitForTimeout(1500); }
    const skip2 = await p.$('[data-skip="#comfy"]');
    ok('skip 03 visible', await skip2.isVisible(), await skip2.boundingBox());
    const reqBefore = reqs.length;
    await skip2.click();
    await p.waitForTimeout(1600);
    const cfTop = await topOf('#comfy');
    const y2 = await sy();
    ok('skip 03 lands at ComfyUI', Math.abs(y2 - cfTop) <= 3, { y2, cfTop });
    ok('commercial films paused after skip', await p.evaluate(() => [...document.querySelectorAll('#commercial video')].every(v => v.paused)));
    R.commercialLoaded = { before: loadedBefore, after: await p.evaluate(() => window.__site.commercial.state().loaded) };
    await p.waitForTimeout(1200);
    ok('no snap yank after skip 03', Math.abs((await sy()) - y2) <= 3, await sy());

    // ComfyUI: Trellis default, Salamander loads now (not before)
    if (VIEW.viewport.height < 500) { await p.evaluate(() => scrollTo(0, document.getElementById('lab-tabs').getBoundingClientRect().top + scrollY - 60)); await p.waitForTimeout(600); }
    await p.waitForFunction(() => window.__site.comfy.state().salamander.state === 'ready', null, { timeout: 45000 }).catch(() => {});
    const c0 = await p.evaluate(() => ({ s: window.__site.comfy.state(), tabs: [...document.querySelectorAll('#lab-tabs .lab-tab')].map(t => t.id + ':' + t.querySelector('.n').textContent + ':' + t.getAttribute('aria-controls') + ':' + t.getAttribute('aria-selected')), panels: [...document.querySelectorAll('.lab-panel')].map(p => p.id + ':' + p.dataset.case + ':' + p.getAttribute('aria-labelledby') + ':' + (p.hidden ? 'h' : 'v')), csn: [...document.querySelectorAll('.lab-info .lbl-acc')].map(e => e.textContent) }));
    ok('comfy order + default Trellis', c0.s.case === 'trellis' && c0.s.salamander.state === 'ready' && c0.tabs[0].startsWith('lab-t0:01 · 3D:lab-p0:true'), c0);
    const glbAt = reqs.find(r => /\.glb/.test(r.u));
    ok('Salamander GLB requested only after reaching 04', !!glbAt && reqs.indexOf(glbAt) >= reqBefore, glbAt && glbAt.u.split('/').pop());
    await p.evaluate(() => scrollTo(0, document.getElementById('lab-tabs').getBoundingClientRect().top + scrollY - 140));
    await p.waitForTimeout(800);
    await shot('04-comfy-trellis');
    await p.focus('#lab-t0'); await p.keyboard.press('ArrowRight');
    await p.waitForTimeout(3500);
    const c1 = await p.evaluate(() => ({ ...window.__site.comfy.state(), canvases: document.querySelectorAll('#sal canvas').length }));
    ok('ArrowRight → MiniMax plays, Salamander released', c1.case === 'minimax' && !c1.videos[0].paused && c1.salamander.state === 'idle' && c1.canvases === 0, { case: c1.case, v: c1.videos, sal: c1.salamander.state });
    await shot('04-comfy-minimax');
    await p.keyboard.press('ArrowRight');
    await p.waitForTimeout(3500);
    const c2 = await p.evaluate(() => window.__site.comfy.state());
    ok('ArrowRight → InfiniteTalk plays, MiniMax paused', c2.case === 'infinitetalk' && !c2.videos[1].paused && c2.videos[0].paused && c2.videos[1].w === 832, c2.videos);
    await shot('04-comfy-infinitetalk');
    await p.keyboard.press('Home');
    await p.waitForFunction(() => window.__site.comfy.state().salamander.state === 'ready', null, { timeout: 30000 }).catch(() => {});
    const c3 = await p.evaluate(() => window.__site.comfy.state());
    ok('Home → Trellis, Salamander rebuilt, videos paused', c3.case === 'trellis' && c3.salamander.state === 'ready' && c3.videos.every(v => v.paused), { sal: c3.salamander.state });

    // scroll back up into Commercial: still works after skipping it
    if (!VIEW.isMobile && VIEW.viewport.width >= 900) {
      const cm = await topOf('#commercial');
      await p.evaluate(y => scrollTo(0, y + 900), cm);
      await p.waitForTimeout(2500);
      ok('Commercial works when revisited', await p.evaluate(() => { const s = window.__site.commercial.state(); return s.focus >= 1 && s.playing; }), await p.evaluate(() => window.__site.commercial.state()));
    }

    // Index → Archive
    await p.click('#index-btn'); await p.waitForTimeout(700);
    await p.click('#index a[href="#archive"]'); await p.waitForTimeout(1600);
    ok('Index → Archive lands', Math.abs((await sy()) - (await topOf('#archive'))) <= 3, { y: await sy(), t: await topOf('#archive') });

    // Closing signature
    await p.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
    await p.waitForTimeout(1800);
    const fin = await p.evaluate(() => ({ finText: /\bFin\./.test(document.body.innerText), sign: document.querySelector('.sg-line') && document.querySelector('.sg-line').textContent.replace(/\s+/g, ' ').trim(), btn: document.getElementById('end-top').textContent.trim(), signVisible: (() => { const r = document.querySelector('.ct-sign').getBoundingClientRect(); return r.bottom <= innerHeight + 2 && r.top >= 0; })(), scrim: document.body.classList.contains('hud-scrim'), hudOverlap: (() => { const h = document.getElementById('hud').getBoundingClientRect(); const hd = document.querySelector('.ct-h').getBoundingClientRect(); return hd.top < h.bottom && hd.bottom > h.top; })() }));
    ok('Fin. removed, signature present', !fin.finText && fin.sign === 'Jatin Shinde — CGI & VFX Artist' && fin.btn.startsWith('Return to the beginning'), fin);
    await shot('08-closing');
    await p.click('#end-top');
    await p.waitForTimeout(1600);
    const back = await p.evaluate(() => ({ y: scrollY, focus: document.activeElement && document.activeElement.className, op: window.__site.opening.state() }));
    ok('Return to the beginning', back.y === 0 && /hud-mark/.test(back.focus), back);
    await p.waitForTimeout(1500);
    R.openingAfterReturn = await p.evaluate(() => window.__site.opening.state());
    await shot('00-after-return');
  } catch (e) { R.fatal = String(e.stack || e).slice(0, 600); }
  R.errs = errs; R.fails = fails.slice(0, 10);
  R.summary = Object.entries(R.checks).map(([k, v]) => (v.pass ? 'PASS ' : 'FAIL ') + k).join('\n');
  console.log(JSON.stringify(R, null, 1));
  await b.close();
})();
