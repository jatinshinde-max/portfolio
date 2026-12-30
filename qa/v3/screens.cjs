// User-facing screenshots at deviceScaleFactor 2 (desktop 1440x900, mobile 390x844)
const { chromium } = require('playwright');
const OUT = '/home/user/portfolio/qa/v3/screens';
const W = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  require('fs').mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  for (const [name, opts] of [['desktop', { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 }], ['mobile', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }]]) {
    const p = await (await b.newContext(opts)).newPage();
    await p.goto('http://localhost:8770/jatin-portfolio-final-v3.html'); await p.waitForFunction(() => window.__site && window.__site.ready, null, { timeout: 90000 }); await W(2500);
    const shot = async (n) => { await p.screenshot({ path: `${OUT}/${name}-${n}.jpg`, type: 'jpeg', quality: 82 }); };
    const to = async (sel, off = 0) => { await p.evaluate(([s, o]) => scrollTo(0, document.querySelector(s).getBoundingClientRect().top + scrollY - o), [sel, off]); };
    await to('#comfy'); await W(1500); await shot('04-lab-head');
    await to('#lab-tabs', name === 'mobile' ? 80 : 140); await W(3500); await shot('04-infinitetalk');
    await p.click('#lab-t1'); await p.waitForFunction(() => ['ready', 'error'].includes(window.__site.salamander.status.state), null, { timeout: 120000 }); await W(3000); await shot('04-salamander');
    await p.click('#lab-t2'); await W(3500); await shot('04-minimax');
    await to('.caps'); await p.click('#caps-comfy details:nth-child(4) summary'); await W(600); await shot('04-capabilities');
    await to('#ai'); await W(1500); await shot('05-head');
    await to('#cs-tabs', name === 'mobile' ? 80 : 140); await W(1500); await p.click('#ps-run'); await W(4500); await to('#ai-1', 120); await W(500); await shot('05-cs1-poststudio');
    await to('#cs-tabs', name === 'mobile' ? 80 : 140); await p.click('#cs-t1'); await W(2500); await shot('05-cs2');
    await to('#cs2-views', 100); await p.click('#cs2-vb'); await W(1500); await shot('05-cs2-storyboard');
    await to('#cs-tabs', name === 'mobile' ? 80 : 140); await p.click('#cs-t2'); await W(2000); await shot('05-cs3');
    await to('#archive'); await W(3000); await shot('06-archive');
    await to('#about'); await p.waitForFunction(() => document.querySelector('#jon-load').classList.contains('done') || document.querySelector('#jon-fallback').classList.contains('vis'), null, { timeout: 120000 }); await W(5000); await shot('07-about');
    await to('.ab-ai', 100); await W(1000); await shot('07-about-text');
    await to('#contact'); await W(2000); await shot('08-contact');
    await p.evaluate(() => scrollTo(0, document.documentElement.scrollHeight)); await W(1500); await shot('08-fin');
    await p.close();
  }
  await b.close();
})();
