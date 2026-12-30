// Initial-load request audit + throttled load (≈1.6 Mbps / 150 ms RTT)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const out = {};
  for (const [tag, throttle] of [['fast', false], ['slow', true]]) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); const p = await ctx.newPage();
    if (throttle) { const c = await ctx.newCDPSession(p); await c.send('Network.enable'); await c.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 200000, uploadThroughput: 90000 }); }
    const reqs = []; p.on('request', r => reqs.push(r.url()));
    const t0 = Date.now();
    await p.goto('http://localhost:8770/jatin-portfolio-final-v3.html', { waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => window.__site && window.__site.ready, null, { timeout: 180000 });
    const readyMs = Date.now() - t0;
    await p.waitForTimeout(throttle ? 8000 : 4000);
    const glb = reqs.filter(u => /\.glb/i.test(u)), comfy = reqs.filter(u => /Comfyui/.test(u)), cv = reqs.filter(u => /\.pdf/.test(u));
    out[tag] = { readyMs, totalRequests: reqs.length, glb, comfyVideos: comfy, pdf: cv, errors: await p.evaluate(() => window.__site.errors) };
    await ctx.close();
  }
  console.log(JSON.stringify(out, null, 1)); await b.close();
})();
