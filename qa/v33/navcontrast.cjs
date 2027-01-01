// World navigation label legibility over each world's footage: screenshots the label area
// while each world plays and estimates text contrast from the label glyph pixels vs the
// pixels around them (WCAG ratio of the median glyph luminance against the local
// background). usage: node navcontrast.cjs <url> <desktop|mobile> <outdir>
const { chromium } = require('playwright');
const fs = require('fs');
const [url, dev = 'desktop', out = 'nav'] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const DEV = dev === 'desktop' ? { viewport: { width: 1440, height: 900 } } : { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  const p = await (await b.newContext(DEV)).newPage();
  await p.goto(url, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => window.__site && window.__site.worlds, null, { timeout: 60000 });
  await sleep(2500);
  await p.evaluate(() => document.querySelector('#worlds').scrollIntoView());
  const res = [];
  for (let w = 0; w < 5; w++) {
    await p.evaluate(i => window.__site.worlds.go(i), w);
    for (let k = 0; k < 30; k++) { const s = await p.evaluate(() => window.__site.worlds.state()); if (s.proven && s.cur === w) break; await sleep(400); }
    await sleep(1800);
    for (let shot = 0; shot < 3; shot++) {
      // measure every inactive label: glyph pixels (text mask from a render with the video hidden)
      const boxes = await p.evaluate(() => [...document.querySelectorAll('.w-btn')].map((b, i) => { const r = b.querySelector('.w-btn-name').getBoundingClientRect(); return { i, cur: b.getAttribute('aria-current') === 'true', x: r.x, y: r.y, w: r.width, h: r.height }; }));
      const png = await p.screenshot({ type: 'png' });
      // mask: same frame with the stage blacked out, so only the labels remain
      await p.addStyleTag({ content: '#w-stage,#w-stage *{visibility:hidden!important} #worlds{background:#000!important} .hud-scrim,#hud-scrim{display:none!important}' });
      const mask = await p.screenshot({ type: 'png' }); if (w === 0 && shot === 0) fs.writeFileSync(`${out}/mask-${dev}.png`, mask);
      await p.evaluate(() => { const s = [...document.querySelectorAll('style')].pop(); s.remove(); });
      const r = await p.evaluate(async ([a, m, boxes]) => {
        const load = async b64 => { const im = new Image(); im.src = 'data:image/png;base64,' + b64; await im.decode(); const c = new OffscreenCanvas(im.width, im.height); const x = c.getContext('2d'); x.drawImage(im, 0, 0); return x.getImageData(0, 0, im.width, im.height); };
        const A = await load(a), M = await load(m);
        const lin = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; };
        const L = (d, i) => .2126 * lin(d[i]) + .7152 * lin(d[i + 1]) + .0722 * lin(d[i + 2]);
        return boxes.map(bx => {
          const g = [], bg = [];
          for (let y = Math.floor(bx.y - 6); y < bx.y + bx.h + 6; y++) for (let x = Math.floor(bx.x - 6); x < bx.x + bx.w + 6; x++) {
            if (x < 0 || y < 0 || x >= A.width || y >= A.height) continue;
            const i = (y * A.width + x) * 4, mk = L(M.data, i);
            if (mk > .03) g.push(L(A.data, i)); else if (mk < .0015) bg.push(L(A.data, i));
          }
          g.sort((p, q) => p - q); bg.sort((p, q) => p - q);
          const med = a => a.length ? a[a.length >> 1] : 0, p90 = a => a.length ? a[Math.floor(a.length * .9)] : 0;
          const fg = med(g), back = p90(bg); // text vs the brighter part of what is behind it
          const cr = (Math.max(fg, back) + .05) / (Math.min(fg, back) + .05);
          const bm = med(bg), crm = (Math.max(fg, bm) + .05) / (Math.min(fg, bm) + .05);
          return { i: bx.i, cur: bx.cur, glyphPx: g.length, contrast: +cr.toFixed(2), contrastMedianBg: +crm.toFixed(2) };
        });
      }, [png.toString('base64'), mask.toString('base64'), boxes]);
      res.push({ world: w, shot, labels: r });
      if (shot === 0) fs.writeFileSync(`${out}/nav-${dev}-w${w}.png`, png);
      await sleep(1500);
    }
  }
  const inactive = res.flatMap(x => x.labels.filter(l => !l.cur && l.glyphPx > 20).map(l => ({ world: x.world, ...l })));
  const st = (a, k) => { const v = a.map(l => l[k]).sort((x, y) => x - y); return { min: v[0], median: v[v.length >> 1], below3: v.filter(x => x < 3).length, n: v.length }; };
  const active = res.flatMap(x => x.labels.filter(l => l.cur && l.glyphPx > 20));
  const summary = { inactiveVsBrightBg: st(inactive, 'contrast'), inactiveVsMedianBg: st(inactive, 'contrastMedianBg'), activeVsBrightBg: st(active, 'contrast'), activeVsMedianBg: st(active, 'contrastMedianBg') };
  console.log(dev, JSON.stringify(summary));
  fs.writeFileSync(`${out}/navcontrast-${dev}.json`, JSON.stringify({ url, dev, summary, res }, null, 1));
  await b.close();
})();
