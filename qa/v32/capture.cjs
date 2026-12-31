// Screenshots + short screen recordings of the Opening and all five Worlds (headless Chromium).
// usage: node capture.cjs <url> <desktop|mobile> <outdir> <tag>
const { chromium } = require('playwright');
const fs = require('fs');
const [url, dev, out, tag] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const DEV = dev === 'desktop'
  ? { viewport: { width: 1440, height: 900 } }
  : { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await b.newContext({ ...DEV, recordVideo: { dir: out, size: DEV.viewport } });
  const p = await ctx.newPage();
  await p.goto(url, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => { const l = document.getElementById('loader'); return !l || getComputedStyle(l).display === 'none'; }, null, { timeout: 15000 }).catch(() => {});
  await sleep(2500);
  await p.screenshot({ path: `${out}/${tag}-${dev}-00-opening.jpg`, type: 'jpeg', quality: 80 });
  if (dev === 'desktop') {
    await p.mouse.move(720, 450);
    for (let k = 0; k < 50; k++) { await p.mouse.wheel(0, 40); await sleep(40); }
    await sleep(600);
    await p.screenshot({ path: `${out}/${tag}-${dev}-00-opening-mid.jpg`, type: 'jpeg', quality: 80 });
  } else await sleep(2500);
  await p.evaluate(() => document.getElementById('worlds').scrollIntoView());
  await sleep(3000);
  for (let i = 0; i < 5; i++) {
    if (i) { if (dev === 'desktop') await p.click(`.w-btn[data-w="${i}"]`); else await p.tap(`.w-btn[data-w="${i}"]`); }
    await sleep(2600);
    const name = await p.evaluate(() => document.getElementById('w-name').getAttribute('aria-label'));
    await p.screenshot({ path: `${out}/${tag}-${dev}-01-world-${i + 1}-${name}.jpg`, type: 'jpeg', quality: 80 });
  }
  const v = p.video();
  await ctx.close(); await b.close();
  if (v) fs.renameSync(await v.path(), `${out}/${tag}-${dev}.webm`);
  console.log('captured', tag, dev);
})().catch(e => { console.error(e); process.exit(1); });
