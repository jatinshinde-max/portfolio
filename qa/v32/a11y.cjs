// axe-core (WCAG 2.1 A/AA) on sections 04–08 + scripted keyboard pass
const { chromium } = require('playwright');
const fs = require('fs');
const AXE = fs.readFileSync(process.env.AXE || '/tmp/claude-0/s/804914489029/scratchpad/gt/node_modules/axe-core/axe.min.js', 'utf8');
const W = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const out = {};
  for (const [name, opts] of [['desktop', { viewport: { width: 1440, height: 900 } }], ['mobile', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }]]) {
    const p = await (await b.newContext(opts)).newPage();
    await p.goto('http://localhost:8770/jatin-portfolio-final-v3.2.html'); await p.waitForFunction(() => window.__site && window.__site.ready, null, { timeout: 60000 });
    for (const s of ['opening','worlds','before-after','commercial','comfy', 'ai', 'archive', 'about', 'contact']) { await p.evaluate(x => { const e = document.getElementById(x); if (e) e.scrollIntoView(); }, s); await W(1200); }
    await W(1500);
    await p.addScriptTag({ content: AXE });
    const res = await p.evaluate(async () => {
      const r = await axe.run({ include: [['main'], ['#hud'], ['#comfy'], ['#ai'], ['#archive'], ['#about'], ['#contact'], ['footer'], ['#index'].filter(Boolean)] }, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } });
      return { violations: r.violations.map(v => ({ id: v.id, impact: v.impact, help: v.help, n: v.nodes.length, nodes: v.nodes.slice(0, 60).map(n => n.target.join(' ') + ' :: ' + (n.failureSummary || '').split('\n').slice(1, 2).join(''))})), passes: r.passes.length, incomplete: r.incomplete.map(v => v.id + ':' + v.nodes.length) };
    });
    out[name] = res;
    await p.close();
  }
  // keyboard pass (desktop)
  const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  await p.goto('http://localhost:8770/jatin-portfolio-final-v3.2.html'); await p.waitForFunction(() => window.__site && window.__site.ready, null, { timeout: 60000 });
  await p.evaluate(() => scrollTo(0, document.querySelector('#comfy').offsetTop)); await W(800);
  await p.focus('#lab-t0'); const seq = [];
  for (let i = 0; i < 26; i++) {
    const d = await p.evaluate(() => { const e = document.activeElement; const cs = getComputedStyle(e); return (e.id ? '#' + e.id : e.tagName.toLowerCase() + '.' + (e.className || '').toString().split(' ')[0]) + ' «' + (e.getAttribute('aria-label') || e.textContent || '').trim().slice(0, 28) + '» outline=' + (cs.outlineStyle !== 'none' && cs.outlineWidth !== '0px' ? cs.outlineWidth + ' ' + cs.outlineColor : 'NONE'); });
    seq.push(d); await p.keyboard.press('Tab');
  }
  out.tabOrderFromLab = seq;
  // Enter on details summary, Escape out of expanded 3D
  await p.focus('#lab-t0'); await p.keyboard.press('End'); await W(200);
  out.endKey = await p.evaluate(() => document.activeElement.id);
  await p.focus('#lab-p2 .lab-tech summary'); await p.keyboard.press('Enter');
  out.detailsOpen = await p.evaluate(() => [...document.querySelectorAll('.lab-tech')].some(d => d.open));
  console.log(JSON.stringify(out, null, 1));
  await b.close();
})();
