// v3.3 Worlds transition QA: samples the stage continuously through world switches and
// reports the darkest moment of each switch against the two worlds it connects, so a dip
// to black (v3.2) or an uncovered empty layer shows up as a luma drop.
// usage: node transition.cjs <url> <desktop|mobile> <out.json> [--slow] [--reduce]
const { chromium } = require('playwright');
const fs = require('fs');
const [url, dev = 'desktop', out = 'transition.json', ...flags] = process.argv.slice(2);
const SLOW = flags.includes('--slow'), REDUCE = flags.includes('--reduce');
const DEV = {
  desktop: { viewport: { width: 1440, height: 900 } },
  mobile: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' },
}[dev];
const sleep = ms => new Promise(r => setTimeout(r, ms));

// mean luma of the stage, measured in the page from a screenshot (cheap enough for ~15 Hz)
async function luma(p, clip) {
  const buf = await p.screenshot({ clip, type: 'jpeg', quality: 40, scale: 'css' });
  return p.evaluate(async b64 => {
    const im = new Image(); im.src = 'data:image/jpeg;base64,' + b64; await im.decode();
    const c = new OffscreenCanvas(64, 36), x = c.getContext('2d'); x.drawImage(im, 0, 0, 64, 36);
    const d = x.getImageData(0, 0, 64, 36).data; let s = 0;
    for (let i = 0; i < d.length; i += 4) s += .2126 * d[i] + .7152 * d[i + 1] + .0722 * d[i + 2];
    return s / (d.length / 4);
  }, buf.toString('base64'));
}

(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await b.newContext({ ...DEV, reducedMotion: REDUCE ? 'reduce' : 'no-preference' });
  const p = await ctx.newPage();
  if (SLOW) { const c = await ctx.newCDPSession(p); await c.send('Network.enable'); await c.send('Network.emulateNetworkConditions', { offline: false, latency: 300, downloadThroughput: 1.6e6 / 8, uploadThroughput: 750e3 / 8 }); }
  await p.goto(url, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => window.__site && window.__site.worlds, null, { timeout: 60000 });
  await sleep(3000);
  await p.evaluate(() => document.querySelector('#worlds').scrollIntoView());
  const r = await p.evaluate(() => { const e = document.querySelector('#w-stage').getBoundingClientRect(); return { x: Math.max(0, e.x), y: Math.max(0, e.y), width: Math.min(innerWidth, e.width), height: Math.min(innerHeight, e.height) }; });
  const clip = { x: r.x + r.width * .1, y: r.y + r.height * .15, width: r.width * .8, height: r.height * .7 };
  const W = () => p.evaluate(() => window.__site.worlds.state());
  // wait for the first world to play (or settle on its poster)
  for (let k = 0; k < 60; k++) { const s = await W(); if (s.proven || (REDUCE && s.poster)) break; await sleep(500); }
  await sleep(1500);

  const switches = [];
  async function sw(to, label, watch = 3500) {
    const before = []; for (let k = 0; k < 4; k++) { before.push(await luma(p, clip)); await sleep(60); }
    const t0 = Date.now(); const trace = [];
    await p.evaluate(i => window.__site.worlds.go(i), to);
    while (Date.now() - t0 < watch) trace.push([Date.now() - t0, +(await luma(p, clip)).toFixed(1)]);
    const after = trace.slice(-5).map(x => x[1]);
    const s = await W();
    const lo = Math.min(...trace.map(x => x[1])), ref = Math.min(Math.min(...before), Math.min(...after));
    const rec = { label, to, lumaBefore: +Math.min(...before).toFixed(1), lumaAfter: +Math.min(...after).toFixed(1), darkest: lo, darkestVsEndpoints: +(lo / Math.max(ref, 1)).toFixed(2), samples: trace.length, state: { proven: s.proven, poster: s.poster, src: s.src, paused: s.paused }, log: s.log[0], trace };
    switches.push(rec);
    console.log(label, 'darkest', lo, 'endpoints', rec.lumaBefore, rec.lumaAfter, 'ratio', rec.darkestVsEndpoints, s.log[0]);
  }
  await sw(1, 'Aurum→Verdant');
  await sleep(2500);
  await sw(2, 'Verdant→Ashfall');
  await sleep(2500);
  await sw(3, 'Ashfall→Luminara');
  await sleep(2500);
  await sw(4, 'Luminara→Helios');
  await sleep(2500);
  await sw(0, 'Helios→Aurum (cached slot?)');
  await sleep(2500);
  // rapid: three selections inside 400 ms, the last must win
  const t0 = Date.now(); const trace = [];
  for (const i of [1, 2, 3]) { await p.evaluate(k => window.__site.worlds.go(k), i); trace.push([Date.now() - t0, +(await luma(p, clip)).toFixed(1)]); await sleep(120); }
  while (Date.now() - t0 < 6000) trace.push([Date.now() - t0, +(await luma(p, clip)).toFixed(1)]);
  const s = await W();
  switches.push({ label: 'rapid →Verdant→Ashfall→Luminara', darkest: Math.min(...trace.map(x => x[1])), final: { cur: s.cur, proven: s.proven, poster: s.poster, src: s.src, paused: s.paused, t: s.t }, log: s.log.slice(0, 3), trace });
  console.log('rapid final', s.cur, s.proven, s.src, 'darkest', Math.min(...trace.map(x => x[1])));
  fs.writeFileSync(out, JSON.stringify({ url, dev, flags, switches }, null, 1));
  await b.close();
})();
