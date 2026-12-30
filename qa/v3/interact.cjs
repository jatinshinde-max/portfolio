// v3 interaction QA: lab tabs, Salamander lifecycle, videos, case studies, archive, viewer, CV, JON
const { chromium } = require('playwright');
const OUT = '/tmp/claude-0/s/804914489029/scratchpad/qa';
const BASE = 'http://localhost:8770/jatin-portfolio-final-v3.html';
const W = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  const R = {};
  const mob = process.argv[2] === 'mobile';
  const ctx = await b.newContext(mob ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } : { viewport: { width: 1440, height: 900 } });
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(BASE); await p.waitForFunction(() => window.__site && window.__site.ready, null, { timeout: 60000 }); await W(2000);
  const tag = mob ? 'm' : 'd';
  // LAB
  await p.evaluate(() => scrollTo(0, document.querySelector('#lab-tabs').getBoundingClientRect().top + scrollY - 140)); await W(3000);
  R.lab0 = await p.evaluate(() => window.__site.comfy.state());
  await p.click('#lab-t0'); await p.focus('#lab-t0'); await p.keyboard.press('ArrowRight'); await W(300);
  R.keyboardSelected = await p.evaluate(() => document.activeElement.id + ' ' + document.activeElement.getAttribute('aria-selected'));
  const t0 = Date.now();
  await p.waitForFunction(() => ['ready', 'error', 'nogl'].includes(window.__site.salamander.status.state), null, { timeout: 90000 });
  R.salLoadMs = Date.now() - t0;
  await W(2500);
  R.sal = await p.evaluate(() => ({ ...window.__site.salamander.status }));
  await p.locator('#sal').screenshot({ path: `${OUT}/${tag}-sal-inline.png` });
  await p.click('[data-sal="in"]'); await p.click('[data-sal="in"]'); await W(800);
  await p.locator('#sal').screenshot({ path: `${OUT}/${tag}-sal-zoom.png` });
  await p.click('[data-sal="reset"]'); await W(1400);
  await p.click('[data-sal="rotate"]'); R.rotateLabel = await p.textContent('[data-sal="rotate"]');
  await p.click('[data-sal="full"]'); await W(1500);
  R.full = await p.evaluate(() => ({ fs: !!document.fullscreenElement, cls: document.querySelector('#sal').className, w: document.querySelector('#sal').getBoundingClientRect().width }));
  await p.screenshot({ path: `${OUT}/${tag}-sal-full.png` });
  await p.click('[data-sal="full"]'); await W(800);
  // switch to MiniMax -> Salamander disposed, minimax playing, infinitetalk paused
  await p.click('#lab-t2'); await W(3500);
  R.afterSwitch = await p.evaluate(() => ({ sal: { state: window.__site.salamander.status.state, disposed: window.__site.salamander.status.disposed, canvases: document.querySelectorAll('#sal canvas').length }, lab: window.__site.comfy.state() }));
  await p.click('.lab-snd[data-v="lab-v2"]'); await W(500);
  R.soundToggle = await p.evaluate(() => ({ muted: document.querySelector('#lab-v2').muted, pressed: document.querySelector('.lab-snd[data-v="lab-v2"]').getAttribute('aria-pressed'), label: document.querySelector('.lab-snd[data-v="lab-v2"]').textContent }));
  await p.locator('#lab-p2').screenshot({ path: `${OUT}/${tag}-lab-minimax.png` });
  // Scroll far away -> videos paused
  await p.evaluate(() => document.querySelector('#archive').scrollIntoView()); await W(1500);
  R.offscreen = await p.evaluate(() => window.__site.comfy.state().videos.map(v => v.paused));
  // Back to salamander then scroll to about -> disposed
  await p.evaluate(() => scrollTo(0, document.querySelector('#lab-tabs').getBoundingClientRect().top + scrollY - 140)); await W(800);
  await p.click('#lab-t1'); await p.waitForFunction(() => window.__site.salamander.status.state === 'ready', null, { timeout: 90000 });
  R.rebuildFromCache = await p.evaluate(() => window.__site.salamander.status.builds);
  await p.evaluate(() => document.querySelector('#about').scrollIntoView()); await W(5000);
  R.atAbout = await p.evaluate(() => ({ sal: window.__site.salamander.status.state, canvases: document.querySelectorAll('#sal canvas').length, jon: window.__site.jon && window.__site.jon.status && { model: window.__site.jon.status.model, rig: window.__site.jon.status.rig, eyes: window.__site.jon.status.eyes, eyesAdopted: window.__site.jon.status.eyesAdopted, clips: window.__site.jon.status.clips } }));
  R.jonButtons = await p.$$eval('.jon-ctrl button', bs => bs.map(b => b.textContent));
  // CASE STUDIES
  await p.evaluate(() => scrollTo(0, document.querySelector('#cs-tabs').getBoundingClientRect().top + scrollY - 140)); await W(1500);
  await p.screenshot({ path: `${OUT}/${tag}-cs1.png` });
  await p.click('#ps-run'); await W(4000);
  await p.locator('#ai-1').screenshot({ path: `${OUT}/${tag}-cs1-poststudio.png` });
  await p.click('#cs-t1'); await W(2200);
  R.cs1hidden = await p.evaluate(() => document.querySelector('#cs-1').hidden);
  await p.screenshot({ path: `${OUT}/${tag}-cs2.png` });
  await p.click('#sp-play'); await W(2500);
  await p.locator('#ai-2').screenshot({ path: `${OUT}/${tag}-cs2-story.png` });
  await p.click('#cs2-vb'); await W(1200);
  await p.locator('#ai-3').screenshot({ path: `${OUT}/${tag}-cs2-board.png` });
  await p.click('#cs-t2'); await W(1500);
  await p.locator('#cs-3').screenshot({ path: `${OUT}/${tag}-cs3.png` });
  // ARCHIVE
  await p.evaluate(() => document.querySelector('#archive').scrollIntoView()); await W(2500);
  R.archiveDefault = await p.evaluate(() => window.__site.archive.state());
  await p.screenshot({ path: `${OUT}/${tag}-archive.png` });
  await p.click('#ar-browse'); await W(1500);
  R.archiveAll = await p.evaluate(() => window.__site.archive.state());
  await p.click('.ar-filters [data-f="render"]'); await W(1200);
  R.archiveRender = await p.evaluate(() => window.__site.archive.state());
  await p.click('.ar-cell'); await W(1500);
  R.viewerOpen = await p.evaluate(() => document.querySelector('#viewer, .viewer, [role="dialog"][aria-modal]')?.className || 'n/a');
  await p.screenshot({ path: `${OUT}/${tag}-viewer.png` });
  await p.keyboard.press('Escape'); await W(800);
  // CV
  R.cv = await p.evaluate(async () => { const r = await fetch('/cv/jatin-shinde-cv.pdf'); const b = await r.arrayBuffer(); return { status: r.status, type: r.headers.get('content-type'), bytes: b.byteLength, head: String.fromCharCode(...new Uint8Array(b.slice(0, 8))), links: [...document.querySelectorAll('[data-cv]')].map(a => a.getAttribute('href') + '|' + a.getAttribute('download')) }; });
  // Contact / Fin
  await p.evaluate(() => document.querySelector('#contact').scrollIntoView()); await W(1500);
  await p.click('#end-top'); await W(2600);
  R.returnTop = await p.evaluate(() => ({ y: scrollY, focus: document.activeElement.className }));
  R.overflowX = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  R.errs = errs; R.siteErrors = await p.evaluate(() => window.__site.errors);
  console.log(JSON.stringify(R, null, 1));
  await b.close();
})();
