// Rotation keeps the visitor's place: scroll to a chapter in portrait, rotate to landscape and back,
// report which chapter is under the middle of the screen afterwards.
// usage: node rotate-place.cjs <url>
const { launch, NAME } = require('./browser.cjs');
const url = process.argv[2];
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, ...(NAME !== 'firefox' ? { isMobile: true } : {}) });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(url, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => { const L = document.getElementById('loader'); return window.__site && window.__site.ready && (!L || getComputedStyle(L).display === 'none'); }, null, { timeout: 60000, polling: 200 });
  const here = () => p.evaluate(() => { const mid = innerHeight / 2; const s = [...document.querySelectorAll('[data-chapter]')].find(s => { const e = s.parentElement.classList.contains('pin-spacer') ? s.parentElement : s; const r = e.getBoundingClientRect(); return r.top <= mid && r.bottom > mid; }); return s ? (s.id || s.dataset.chapter) : 'none'; });
  const out = [];
  for (const [id, frac] of [['worlds', .5], ['commercial', .5], ['comfy', .3], ['archive', .5], ['about', .5]]) {
    await p.setViewportSize({ width: 390, height: 844 }); await sleep(1800);
    await p.evaluate(([id, f]) => { const s = document.getElementById(id); const e = s.parentElement.classList.contains('pin-spacer') ? s.parentElement : s; const r = e.getBoundingClientRect(); scrollTo({ top: r.top + scrollY + r.height * f - innerHeight / 2, behavior: 'instant' }); }, [id, frac]);
    await sleep(1500);
    const before = await here();
    await p.setViewportSize({ width: 844, height: 390 }); await sleep(2500);
    const land = await here(); const kp = await p.evaluate(() => window.__site.keepPlace ? JSON.stringify(window.__site.keepPlace.state()) : '');
    const wl = id === 'worlds' ? await p.evaluate(() => { const s = window.__site.worlds.state(); return { src: s.src, paused: s.paused, proven: s.proven }; }) : null;
    await p.setViewportSize({ width: 390, height: 844 }); await sleep(2500);
    const back = await here();
    out.push({ target: id, before, landscape: land, backToPortrait: back, kp, ...(wl ? { worldsInLandscape: wl } : {}) });
  }
  console.log(JSON.stringify({ browser: NAME, url: url.split('/').pop(), out, errors: errs }));
  await b.close();
})();
