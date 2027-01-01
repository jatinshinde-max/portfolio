// v3.2 sections 02–08: every Before/After comparison (drag + keys), all 11 Commercial films in
// the viewer (real playback, pause, sound, prev/next, Esc), Private AI demo, Archive filters,
// JON, contact (copy address, LinkedIn, CV), footer. usage: node sections.cjs <desktop|mobile>
const { chromium } = require('playwright');
const MODE = process.argv[2] || 'desktop';
const URL = process.argv[3] || 'http://localhost:8770/jatin-portfolio-final-v3.2.html';
const VIEW = MODE === 'desktop' ? { viewport: { width: 1440, height: 900 } } : { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await b.newContext({ ...VIEW, permissions: ['clipboard-read', 'clipboard-write'] });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(String(e)));
  const R = { mode: MODE, checks: {}, errs };
  const ok = (k, pass, info) => { R.checks[k] = { pass: !!pass, info }; };
  await p.goto(URL, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => window.__site && window.__site.ready, null, { timeout: 60000 }).catch(() => {});

  // ── 02 Before / After: 4 sets, 14 comparisons ──
  const space = await p.evaluate(() => { const s = document.getElementById('ba-scroll-space'); return { top: s.getBoundingClientRect().top + scrollY, h: s.offsetHeight }; });
  const ba = [];
  for (let g = 0; g < 4; g++) {
    await p.evaluate(y => scrollTo(0, y), space.top + g * 600 + 200);
    await sleep(1400);
    const counter = await p.evaluate(() => document.getElementById('ba-group-counter').textContent.trim());
    const comps = await p.$$('#ba-panel-grid .ba-slot:not([hidden]) .ba-comp');
    for (const c of comps) {
      const vis = await c.isVisible(); if (!vis) continue;
      const info = await c.evaluate(el => { const imgs = el.querySelectorAll('img'); return { loaded: [...imgs].every(i => i.complete && i.naturalWidth > 0), v: +el.getAttribute('aria-valuenow') }; });
      const box = await c.boundingBox();
      await c.scrollIntoViewIfNeeded();
      const bb = await c.boundingBox();
      if (MODE === 'desktop') { await p.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2); await p.mouse.down(); await p.mouse.move(bb.x + bb.width * .25, bb.y + bb.height / 2, { steps: 6 }); await p.mouse.up(); }
      else { const cdp = await ctx.newCDPSession(p); const y = bb.y + bb.height / 2; await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: bb.x + bb.width / 2, y }] }); for (let k = 1; k <= 6; k++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: bb.x + bb.width * (.5 - k * .04), y }] }); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); }
      await sleep(150);
      const dragged = +(await c.getAttribute('aria-valuenow'));
      await c.focus(); await p.keyboard.press('ArrowRight'); await sleep(100);
      const keyed = +(await c.getAttribute('aria-valuenow'));
      ba.push({ set: counter, loaded: info.loaded, start: info.v, dragged, keyed });
    }
  }
  ok('02: 14 comparisons reached', ba.length === 14, ba.length);
  ok('02: all images loaded', ba.every(x => x.loaded), ba.filter(x => !x.loaded));
  ok('02: drag moves every divider', ba.every(x => x.dragged < x.start - 10), ba.map(x => [x.start, x.dragged]));
  ok('02: arrow key moves every divider', ba.every(x => x.keyed > x.dragged), ba.map(x => [x.dragged, x.keyed]));

  // ── 03 Commercial: all 11 films in the viewer ──
  await p.evaluate(() => document.getElementById('commercial').scrollIntoView()); await sleep(1500);
  const films = [];
  await p.evaluate(() => document.querySelectorAll('.cm-film')[0].click());
  await p.waitForFunction(() => document.body.classList.contains('vw-open'), null, { timeout: 10000 }).catch(() => {});
  for (let i = 0; i < 11; i++) {
    await sleep(2500);
    const s1 = await p.evaluate(() => { const v = document.querySelector('#vw-frame video'); return v ? { t: v.currentTime, paused: v.paused, muted: v.muted, title: document.getElementById('vw-title').textContent, count: document.getElementById('vw-count').textContent, w: v.videoWidth } : null; });
    await sleep(1500);
    const s2 = await p.evaluate(() => { const v = document.querySelector('#vw-frame video'); return v ? { t: v.currentTime, paused: v.paused } : null; });
    const f = { i, title: s1 && s1.title, count: s1 && s1.count, w: s1 && s1.w, advanced: s1 && s2 ? +(s2.t - s1.t).toFixed(2) : null };
    if (i === 0) {
      await p.click('#vw-play'); await sleep(300); f.pausedByButton = await p.evaluate(() => document.querySelector('#vw-frame video').paused);
      await p.click('#vw-play'); await sleep(300); f.resumed = await p.evaluate(() => !document.querySelector('#vw-frame video').paused);
    }
    f.soundDisabled = await p.evaluate(() => document.getElementById('vw-sound').getAttribute('aria-disabled') === 'true');
    if (!f.soundDisabled && !films.some(x => 'mutedAfter' in x)) {
      f.mutedBefore = await p.evaluate(() => document.querySelector('#vw-frame video').muted);
      await p.click('#vw-sound'); await sleep(250); f.mutedAfter = await p.evaluate(() => document.querySelector('#vw-frame video').muted);
      f.soundLabel = await p.evaluate(() => document.getElementById('vw-sound').textContent);
    }
    films.push(f);
    if (i < 10) await p.click('#vw-next');
  }
  await p.keyboard.press('Escape'); await sleep(600);
  const closed = await p.evaluate(() => !document.body.classList.contains('vw-open') && !document.querySelector('#vw-frame video'));
  ok('03: all 11 films play in the viewer', films.every(f => f.advanced > .8), films.map(f => [f.count, f.title, f.advanced]));
  ok('03: viewer pause / resume', films[0].pausedByButton && films[0].resumed, films[0]);
  { const snd = films.find(f => 'mutedAfter' in f);
    ok('03: sound toggle on a film with audio', snd && snd.mutedBefore !== snd.mutedAfter, snd && [snd.title, snd.mutedBefore, snd.mutedAfter, snd.soundLabel]);
    ok('03: films without audio show a disabled sound control', films.some(f => f.soundDisabled), films.map(f => [f.title, f.soundDisabled ? 'no audio' : 'audio'])); }
  ok('03: Esc closes and releases the video', closed);
  ok('03: 11 distinct titles', new Set(films.map(f => f.title)).size === 11, films.map(f => f.title));

  // ── 05 Private AI systems: simulated demo labelled as such ──
  await p.evaluate(() => document.getElementById('ps-run').scrollIntoView({ block: 'center' })); await sleep(1200);
  await p.click('#ps-run'); await sleep(3500);
  const ps = await p.evaluate(() => ({ text: document.getElementById('ps-copy').textContent.length, sim: /simulat/i.test(document.getElementById('ps-run').closest('section').textContent), ext: /extension/i.test(document.body.innerText) }));
  ok('05: demo generates copy', ps.text > 40, ps);
  ok('05: demo labelled simulated', ps.sim);
  ok('05: no private implementation details', !ps.ext);

  // ── 06 Archive filters ──
  await p.evaluate(() => document.getElementById('archive').scrollIntoView()); await sleep(1200);
  const count = () => p.evaluate(() => ({ n: [...document.querySelectorAll('#ar-wall .ar-col > *')].filter(e => e.offsetParent !== null && getComputedStyle(e).display !== 'none').length, label: document.getElementById('ar-count').textContent }));
  const sel = await count();
  await p.click('#archive button[data-f="all"]'); await sleep(900); const all = await count();
  await p.click('#archive button[data-f="render"]'); await sleep(900); const ren = await count();
  await p.click('#archive button[data-f="sel"]'); await sleep(900);
  ok('06: Selected 12 / All 57 / Renders 13', sel.n === 12 && all.n === 57 && ren.n === 13, { sel, all, ren });

  // ── 07 JON ──
  await p.evaluate(() => document.getElementById('jon-view').scrollIntoView({ block: 'center' })); await sleep(9000);
  const jon = await p.evaluate(() => ({ canvas: !!document.querySelector('#jon-view canvas'), fallback: getComputedStyle(document.getElementById('jon-fallback')).display !== 'none' && document.getElementById('jon-fallback').offsetParent !== null, load: document.getElementById('jon-load') && document.getElementById('jon-load').textContent }));
  ok('07: JON renders', jon.canvas && !jon.fallback, jon);

  // ── 08 Contact + footer ──
  await p.evaluate(() => document.getElementById('contact').scrollIntoView()); await sleep(800);
  await p.click('#copy-mail'); await sleep(400);
  const copied = await p.evaluate(async () => ({ clip: await navigator.clipboard.readText().catch(() => ''), status: document.getElementById('copy-status').textContent }));
  ok('08: copy address', copied.clip === 'jatinshinde118@gmail.com' && copied.status.length > 0, copied);
  const links = await p.evaluate(() => [...document.querySelectorAll('#contact a, footer a')].map(a => ({ h: a.getAttribute('href'), t: a.target, rel: a.rel, dl: a.getAttribute('download') })));
  ok('08: LinkedIn opens in a new tab with noopener', links.filter(l => /linkedin/.test(l.h)).every(l => l.t === '_blank' && /noopener/.test(l.rel)), links.filter(l => /linkedin/.test(l.h)));
  const cv = await p.evaluate(async () => { const r = await fetch('/cv/jatin-shinde-cv.pdf'); return { s: r.status, type: r.headers.get('content-type'), n: (await r.arrayBuffer()).byteLength }; });
  ok('08: CV link returns the PDF', cv.s === 200 && /pdf/.test(cv.type || '') && cv.n > 10000, cv);
  ok('08: CV links download', links.filter(l => /cv\.pdf/.test(l.h)).every(l => l.dl), links.filter(l => /cv\.pdf/.test(l.h)));
  const foot = await p.evaluate(() => ({ text: document.querySelector('footer').innerText, phone: /\+?91[\s-]?\d{5}|\d{10}/.test(document.body.innerText) }));
  ok('08: footer present, no phone number on the page', /Jatin Shinde/.test(foot.text) && !foot.phone, foot);

  R.fails = Object.entries(R.checks).filter(([, v]) => !v.pass).map(([k]) => k);
  console.log(JSON.stringify(R, null, 1));
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
