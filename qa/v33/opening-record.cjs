// v3.3.2: screen recording of the phone Opening driven by real touch swipes (Chromium, CDP).
// A small overlay (added by this script only, not part of the site) prints the frame on screen.
// usage: node opening-record.cjs <url> <outdir>
const { chromium } = require('playwright');
const fs = require('fs');
const [url, outdir] = process.argv.slice(2);
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, recordVideo: { dir: outdir, size: { width: 390, height: 844 } } });
  const p = await ctx.newPage();
  await p.goto(url, { waitUntil: 'load' });
  await p.waitForFunction(() => window.__site && window.__site.openingFrames && window.__site.openingFrames.state().loaded >= 240, null, { timeout: 60000 });
  await p.evaluate(() => {
    const d = document.createElement('div');
    d.style.cssText = 'position:fixed;top:64px;left:8px;z-index:99999;font:600 12px/1.3 monospace;color:#0f0;background:rgba(0,0,0,.65);padding:4px 6px;border-radius:4px;pointer-events:none';
    document.body.appendChild(d); let lastY = scrollY, still = 0;
    (function t() { const s = window.__site.openingFrames.state(); const moving = Math.abs(scrollY - lastY) > .5; lastY = scrollY; still = moving ? 0 : still + 1;
      d.textContent = `TEST OVERLAY · frame ${String(s.drawn + 1).padStart(3, '0')}/240 · scroll ${Math.round(s.progress * 100)}% · ${still > 20 ? 'stopped' : 'scrolling'}`; requestAnimationFrame(t); })();
  });
  const cdp = await ctx.newCDPSession(p);
  // a finger drag: dy < 0 moves the finger up (page scrolls down); no fling at the end
  const swipe = async (dy, ms) => {
    const y0 = dy < 0 ? 700 : 150, n = Math.max(8, Math.round(ms / 16));
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 195, y: y0 }] });
    for (let k = 1; k <= n; k++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 195, y: y0 + dy * k / n }] }); await sleep(16); }
    await sleep(120); // hold still before lifting, so the page does not fling
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  };
  await sleep(2200);                          // stationary: nothing moves
  for (let k = 0; k < 4; k++) { await swipe(-300, 900); await sleep(1100); } // down, pausing between swipes
  await sleep(1000);
  for (let k = 0; k < 3; k++) { await swipe(300, 900); await sleep(1100); }  // back up
  await sleep(1000);
  for (let k = 0; k < 6; k++) { await swipe(-520, 700); await sleep(500); } // on through the end, into the Worlds
  await sleep(1800);
  for (let k = 0; k < 3; k++) { await swipe(520, 700); await sleep(500); }  // and back into the Opening
  await sleep(1500);
  const v = p.video(); await ctx.close(); await b.close();
  const f = await v.path(); fs.renameSync(f, `${outdir}/opening-mobile-scrub.webm`);
  console.log('saved', `${outdir}/opening-mobile-scrub.webm`);
})();
