// Scroll-distance measurement: total document scroll and the distance from the end of 03 Commercial CGI to the footer.
const { chromium } = require('playwright');
const file = process.argv[2] || 'jatin-portfolio-final-v2.html', base = process.argv[3] || 'http://localhost:8770/';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const out = {};
  for (const [name, vp, mobile] of [['desktop', { width: 1440, height: 900 }, false], ['mobile', { width: 390, height: 844 }, true]]) {
    const ctx = await b.newContext({ viewport: vp, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1 });
    const p = await ctx.newPage();
    await p.goto(base + file, { waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => window.__site && window.__site.ready, null, { timeout: 60000 });
    await p.waitForTimeout(4000);
    out[name] = await p.evaluate(() => {
      if (window.ScrollTrigger) ScrollTrigger.refresh();
      const top = el => { const s = el.closest('.pin-spacer') || el; return s.getBoundingClientRect().top + scrollY; };
      const bot = el => { const s = el.closest('.pin-spacer') || el; return s.getBoundingClientRect().bottom + scrollY; };
      const max = document.documentElement.scrollHeight - innerHeight;
      const cmEnd = bot(document.querySelector('#commercial'));
      const footBot = bot(document.querySelector('footer'));
      const secs = {};
      ['comfy', 'ai', 'archive', 'about', 'contact', 'ending'].forEach(id => { const e = document.getElementById(id); if (e) secs[id] = Math.round(bot(e) - top(e)); });
      return { vh: innerHeight, docScroll: Math.round(max), afterCommercial: Math.round(footBot - cmEnd - innerHeight > 0 ? footBot - cmEnd : 0), afterCommercialScroll: Math.round(max - (cmEnd - innerHeight)), sections: secs };
    });
    await ctx.close();
  }
  console.log(JSON.stringify(out, null, 1));
  await b.close();
})();
