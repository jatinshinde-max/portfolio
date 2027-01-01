// v3.3 sections 02–08: every Before/After comparison (drag + keys), all 11 Commercial films in
// the viewer (real playback, pause, sound, prev/next, Esc), Private AI demo, Archive filters,
// JON, contact (copy address, LinkedIn, CV), footer. usage: node sections.cjs <desktop|mobile>
const { launch: launchBrowser, NAME } = require('./browser.cjs');
const MODE = process.argv[2] || 'desktop';
const URL = process.argv[3] || 'http://localhost:8770/jatin-portfolio-final-v3.3.html';
const VIEW = MODE === 'desktop' ? { viewport: { width: 1440, height: 900 } } : { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await launchBrowser();
  const ctx = await b.newContext({ ...VIEW, acceptDownloads: true, ...(NAME === 'chromium' ? { permissions: ['clipboard-read', 'clipboard-write'] } : {}) });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(String(e)));
  const R = { mode: MODE, checks: {}, errs };
  const ok = (k, pass, info) => { R.checks[k] = { pass: !!pass, info }; };
  await p.goto(URL, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => window.__site && window.__site.ready, null, { timeout: 60000 }).catch(() => {});
  // the loader covers the page for 2–3 s after ready; interacting before it clears hits the loader
  await p.waitForFunction(() => { const L = document.getElementById('loader'); return !L || getComputedStyle(L).display === 'none'; }, null, { timeout: 30000, polling: 100 }).catch(() => {});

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
      if (MODE === 'desktop' || NAME !== 'chromium') { await p.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2); await p.mouse.down(); await p.mouse.move(bb.x + bb.width * .25, bb.y + bb.height / 2, { steps: 6 }); await p.mouse.up(); }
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
  // Firefox/WebKit give automation no clipboard read permission: there only the status message is checked
  ok('08: copy address', (NAME !== 'chromium' || copied.clip === 'jatinshinde118@gmail.com') && copied.status.length > 0, copied);
  const links = await p.evaluate(() => [...document.querySelectorAll('#contact a, footer a')].map(a => ({ h: a.getAttribute('href'), t: a.target, rel: a.rel, dl: a.getAttribute('download') })));
  ok('08: LinkedIn opens in a new tab with noopener', links.filter(l => /linkedin/.test(l.h)).every(l => l.t === '_blank' && /noopener/.test(l.rel)), links.filter(l => /linkedin/.test(l.h)));
  // CVs: International (primary) on every general CV link; Creative only in Contact.
  // Expected bytes = the PDFs in R2 CV/ (sha-256 of the files supplied on 1 Jan 2027).
  const CVS = {
    intl: { href: '/cv/Jatin_Shinde_International_CV.pdf', name: 'Jatin_Shinde_International_CV.pdf', sha: '0876e0fd21ae5f2b2cd9fe5c2ce8bac1b6440c525ac768516275d8c84108d32b', bytes: 94943 },
    crea: { href: '/cv/creative/Jatin-Shinde-CV.pdf', name: 'Jatin-Shinde-CV.pdf', sha: '86cde7d8d9101dca9797624fe8db9a98a971f1282671cec6a8ff66feb05d3f71', bytes: 4010165 },
  };
  const cvLinks = await p.evaluate(() => ({
    general: [...document.querySelectorAll('[data-cv]')].map(a => ({ h: a.getAttribute('href'), dl: a.getAttribute('download'), t: a.textContent.trim(), in: a.closest('section,footer,nav')?.id || a.closest('footer,nav')?.tagName })),
    creative: [...document.querySelectorAll('[data-cv-creative]')].map(a => ({ h: a.getAttribute('href'), dl: a.getAttribute('download'), t: a.textContent.trim(), inContact: !!a.closest('#contact') })),
    anyPdf: [...document.querySelectorAll('a[href$=".pdf"]')].map(a => a.getAttribute('href')),
    obsolete: /UK_CV|Premium|jatin-shinde-cv\.pdf/.test(document.documentElement.outerHTML),
    pdfRequestsBeforeClick: performance.getEntriesByType('resource').filter(e => /\.pdf/.test(e.name)).length,
  }));
  ok('08: all general CV links → International CV', cvLinks.general.length === 4 && cvLinks.general.every(l => l.h === CVS.intl.href && l.dl === CVS.intl.name), cvLinks.general);
  ok('08: one Creative CV button, in Contact', cvLinks.creative.length === 1 && cvLinks.creative[0].h === CVS.crea.href && cvLinks.creative[0].dl === CVS.crea.name && cvLinks.creative[0].inContact && cvLinks.creative[0].t === 'Creative CV ↓', cvLinks.creative);
  ok('08: no obsolete CV anywhere; only the two CV URLs linked', !cvLinks.obsolete && cvLinks.anyPdf.every(h => h === CVS.intl.href || h === CVS.crea.href), cvLinks.anyPdf);
  ok('08: PDFs not fetched until asked for', cvLinks.pdfRequestsBeforeClick === 0, cvLinks.pdfRequestsBeforeClick);
  for (const [k, c] of Object.entries(CVS)) {
    const r = await p.evaluate(async u => { const r = await fetch(u); const b = await r.arrayBuffer(); const h = [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].map(x => x.toString(16).padStart(2, '0')).join(''); return { s: r.status, type: r.headers.get('content-type'), disp: r.headers.get('content-disposition'), n: b.byteLength, magic: new TextDecoder().decode(new Uint8Array(b).slice(0, 5)), sha: h }; }, c.href);
    ok(`08: ${k} CV: 200, application/pdf, exact bytes`, r.s === 200 && /application\/pdf/.test(r.type || '') && r.magic === '%PDF-' && r.sha === c.sha && r.n === c.bytes, r);
  }
  for (const [k, sel] of [['intl', '#contact [data-cv]'], ['crea', '#contact [data-cv-creative]']]) {
    const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 20000 }).catch(e => null), p.click(sel)]);
    const name = dl ? dl.suggestedFilename() : null, fpath = dl ? await dl.path().catch(() => null) : null;
    const sz = fpath ? require('fs').statSync(fpath).size : 0;
    ok(`08: clicking ${k} CV downloads ${CVS[k].name}`, name === CVS[k].name && sz === CVS[k].bytes, { name, sz });
  }
  if (process.env.CHECK_REDIRECT) {
    const rd = await p.evaluate(async () => { const r = await fetch('/cv/jatin-shinde-cv.pdf'); return { url: r.url, redirected: r.redirected, s: r.status, n: (await r.arrayBuffer()).byteLength }; });
    ok('08: old CV URL redirects to the International CV', rd.redirected && /Jatin_Shinde_International_CV\.pdf$/.test(rd.url) && rd.n === CVS.intl.bytes, rd);
  }
  const foot = await p.evaluate(() => ({ text: document.querySelector('footer').innerText, phone: /\+?91[\s-]?\d{5}|\d{10}/.test(document.body.innerText) }));
  ok('08: footer present, no phone number on the page', /Jatin Shinde/.test(foot.text) && !foot.phone, foot);

  R.fails = Object.entries(R.checks).filter(([, v]) => !v.pass).map(([k]) => k);
  console.log(JSON.stringify(R, null, 1));
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
