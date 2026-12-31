// v3 vs v3.1 performance instrumentation (headless Chromium, real R2 media).
// usage: node perf.cjs <page.html> <out.json> [suite...]
// suites: opening-desktop opening-mobile worlds-desktop worlds-mobile startup
const { chromium } = require('playwright');
const fs = require('fs');
const PAGE = process.argv[2] || 'jatin-portfolio-final-v3.html';
const OUT = process.argv[3] || '/tmp/perf.json';
const SUITES = process.argv.slice(4).length ? process.argv.slice(4) : ['startup', 'opening-desktop', 'opening-mobile', 'worlds-desktop', 'worlds-mobile'];
const BASE = 'http://localhost:8770/';
const NET = {
  wifi: null,
  '4g': { offline: false, latency: 80, downloadThroughput: 4e6 / 8, uploadThroughput: 1.5e6 / 8 },
  '3g': { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: .75e6 / 8 },
};
const DESK = { viewport: { width: 1440, height: 900 } };
const MOB = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1, userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36' };

// Injected before page scripts: counts every media operation the page performs.
const INSTR = () => {
  const M = window.__perf = { seeks: 0, seeksWhilePending: 0, fastSeeks: 0, plays: 0, pauses: 0, rateSets: 0, ev: [], seekMs: [], longTasks: [], t0: performance.now() };
  const P = HTMLMediaElement.prototype;
  const ct = Object.getOwnPropertyDescriptor(P, 'currentTime');
  Object.defineProperty(P, 'currentTime', { get() { return ct.get.call(this); }, set(v) { M.seeks++; if (this.seeking) M.seeksWhilePending++; this.__sk = performance.now(); return ct.set.call(this, v); }, configurable: true });
  const pr = Object.getOwnPropertyDescriptor(P, 'playbackRate');
  Object.defineProperty(P, 'playbackRate', { get() { return pr.get.call(this); }, set(v) { M.rateSets++; return pr.set.call(this, v); }, configurable: true });
  if (P.fastSeek) { const fs0 = P.fastSeek; P.fastSeek = function (t) { M.fastSeeks++; M.seeks++; if (this.seeking) M.seeksWhilePending++; this.__sk = performance.now(); return fs0.call(this, t); }; }
  const pl = P.play, pa = P.pause;
  P.play = function () { M.plays++; return pl.call(this); };
  P.pause = function () { M.pauses++; return pa.call(this); };
  const key = el => (el.id || '') + '|' + String(el.currentSrc || el.src || '').split('/').pop().split('?')[0];
  ['waiting', 'stalled', 'playing', 'seeked', 'ended', 'error', 'loadeddata', 'canplaythrough'].forEach(t => document.addEventListener(t, e => {
    const el = e.target; if (!(el instanceof HTMLMediaElement)) return;
    if (t === 'seeked' && el.__sk) { M.seekMs.push(performance.now() - el.__sk); el.__sk = 0; }
    M.ev.push({ t, k: key(el), at: Math.round(performance.now()) });
  }, true));
  try { new PerformanceObserver(l => l.getEntries().forEach(e => M.longTasks.push(Math.round(e.duration)))).observe({ type: 'longtask', buffered: true }); } catch (e) {}
};

const stat = a => { if (!a.length) return { n: 0 }; const s = [...a].sort((x, y) => x - y); const q = p => s[Math.min(s.length - 1, Math.floor(p * s.length))]; return { n: a.length, mean: +(a.reduce((x, y) => x + y, 0) / a.length).toFixed(1), p50: +q(.5).toFixed(1), p95: +q(.95).toFixed(1), max: +s[s.length - 1].toFixed(1) }; };

async function open(b, opts, net, cpu) {
  const ctx = await b.newContext(opts);
  await ctx.addInitScript(INSTR);
  const p = await ctx.newPage();
  const cdp = await ctx.newCDPSession(p);
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  if (net) await cdp.send('Network.emulateNetworkConditions', net);
  if (cpu) await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu });
  const bytes = {}; const reqUrl = {};
  cdp.on('Network.requestWillBeSent', e => { reqUrl[e.requestId] = e.request.url; });
  cdp.on('Network.dataReceived', e => { const u = reqUrl[e.requestId]; if (u) bytes[u] = (bytes[u] || 0) + e.encodedDataLength + 0; });
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 160)); });
  const t0 = Date.now();
  await p.goto(BASE + PAGE, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => { const l = document.getElementById('loader'); return l && getComputedStyle(l).display === 'none'; }, null, { timeout: 90000 });
  const loaderMs = Date.now() - t0;
  return { ctx, p, cdp, bytes, errs, loaderMs };
}
const mb = n => +(n / 1048576).toFixed(2);
const sumBytes = (bytes, re) => Object.entries(bytes).filter(([u]) => re.test(u)).reduce((a, [, n]) => a + n, 0);

// Samples |scroll target − presented frame| for the Opening on every rAF.
const LAG_SAMPLER = () => {
  const v = document.getElementById('seq1-video'), w = document.getElementById('seq1-wrap');
  const S = window.__lag = { s: [], frames: 0, last: -1 };
  let mt = 0;
  const cb = (now, md) => { mt = md.mediaTime; if (md.mediaTime !== S.last) { S.frames++; S.last = md.mediaTime; } v.requestVideoFrameCallback(cb); };
  if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(cb);
  (function f() {
    const tot = w.offsetHeight - innerHeight, p = Math.max(0, Math.min(1, scrollY / tot));
    const d = v.duration || 0;
    if (d) S.s.push({ at: performance.now(), lag: Math.abs(p * d - mt), y: scrollY });
    if (S.s.length < 20000) requestAnimationFrame(f);
  })();
};

async function wheel(p, total, steps, gap) {
  const dy = total / steps;
  for (let i = 0; i < steps; i++) { await p.mouse.wheel(0, dy); await p.waitForTimeout(gap); }
}
async function touchScroll(p, cdp, total, ms) {
  // real touch drags (Input.dispatchTouchEvent); 400px per stroke, the finger lifts between strokes
  const strokes = Math.max(1, Math.round(Math.abs(total) / 400)), dy = total / strokes, per = ms / strokes;
  for (let s = 0; s < strokes; s++) {
    const y0 = dy > 0 ? 720 : 120;
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 195, y: y0 }] });
    for (let i = 1; i <= 8; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 195, y: y0 - dy * i / 8 }] }); await p.waitForTimeout(Math.max(8, per / 10)); }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await p.waitForTimeout(Math.max(20, per / 5));
  }
}

const R = { page: PAGE, at: new Date().toISOString() };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  try {
    if (SUITES.includes('startup')) {
      for (const [name, opts, net] of [['desktop-wifi', DESK, null], ['mobile-4g', MOB, NET['4g']]]) {
        const o = await open(b, opts, net, name.startsWith('mobile') ? 4 : 0);
        await o.p.waitForTimeout(12000);
        R['startup-' + name] = { loaderMs: o.loaderMs, mbFirst12s: mb(Object.values(o.bytes).reduce((a, n) => a + n, 0)), mbVideo: mb(sumBytes(o.bytes, /\.mp4/)), mbWorlds: mb(sumBytes(o.bytes, /world/)), mbGlb: mb(sumBytes(o.bytes, /\.glb/)), longTasks: stat(await o.p.evaluate(() => window.__perf.longTasks)), errs: o.errs.slice(0, 5) };
        await o.ctx.close();
      }
    }
    if (SUITES.includes('opening-desktop')) {
      for (const cpu of [0, 4]) {
        const o = await open(b, DESK, null, cpu);
        await o.p.evaluate(LAG_SAMPLER);
        await o.p.mouse.move(700, 450);
        await o.p.waitForTimeout(1500);
        const phases = {};
        const run = async (name, fn) => {
          const a = await o.p.evaluate(() => ({ n: window.__lag.s.length, seeks: window.__perf.seeks, pend: window.__perf.seeksWhilePending, fr: window.__lag.frames, sm: window.__perf.seekMs.length, w: window.__perf.ev.filter(e => e.t === 'waiting').length, lt: window.__perf.longTasks.length }));
          await fn();
          const tEnd = await o.p.evaluate(() => performance.now());
          await o.p.waitForTimeout(1500);
          phases[name] = await o.p.evaluate(([a, tEnd]) => {
            const s = window.__lag.s.slice(a.n), during = s.filter(x => x.at <= tEnd).map(x => x.lag), after = s.filter(x => x.at > tEnd);
            const settle = after.find(x => x.lag < 0.08); const P = window.__perf;
            return { seeks: P.seeks - a.seeks, seeksWhilePending: P.seeksWhilePending - a.pend, presentedFrames: window.__lag.frames - a.fr, lagDuringScroll: during, settleMs: settle ? Math.round(settle.at - tEnd) : '>1500', seekMs: P.seekMs.slice(a.sm), waiting: P.ev.filter(e => e.t === 'waiting').length - a.w, longTasks: P.longTasks.slice(a.lt) };
          }, [a, tEnd]);
        };
        await run('forward-slow', () => wheel(o.p, 2700, 45, 80));
        await run('backward-slow', () => wheel(o.p, -2700, 45, 80));
        await run('forward-fast', () => wheel(o.p, 2700, 6, 40));
        await run('backward-fast', () => wheel(o.p, -2700, 6, 40));
        for (const k in phases) { const ph = phases[k]; ph.lagDuringScroll = stat(ph.lagDuringScroll); ph.seekMs = stat(ph.seekMs); ph.longTasks = stat(ph.longTasks); }
        const q = await o.p.evaluate(() => { const v = document.getElementById('seq1-video'); const q = v.getVideoPlaybackQuality(); return { src: v.currentSrc.split('/').pop(), w: v.videoWidth, dropped: q.droppedVideoFrames, decoded: q.totalVideoFrames }; });
        R['opening-desktop-cpu' + (cpu || 1) + 'x'] = { ...q, mbSeq: mb(sumBytes(o.bytes, /Sequence1|seq1|opening/i)), phases, errs: o.errs.slice(0, 5) };
        await o.ctx.close();
      }
    }
    if (SUITES.includes('opening-mobile')) {
      for (const [nn, net] of [['4g', NET['4g']], ['3g', NET['3g']]]) {
        const o = await open(b, MOB, net, 4);
        await o.p.evaluate(LAG_SAMPLER);
        // the visitor reads the hero, then scrolls through the Opening with touch
        const tl = [];
        const sample = async ms => { const end = Date.now() + ms; while (Date.now() < end) { tl.push(await o.p.evaluate(() => { const v = document.getElementById('seq1-video'); return { t: +v.currentTime.toFixed(2), rs: v.readyState, paused: v.paused, ended: v.ended, y: scrollY }; })); await o.p.waitForTimeout(250); } };
        await sample(2500);
        await touchScroll(o.p, o.cdp, 1500, 1500); await sample(1500);
        await touchScroll(o.p, o.cdp, 1500, 1500); await sample(1500);
        await touchScroll(o.p, o.cdp, -2400, 1200); await sample(2000);
        const P = await o.p.evaluate(() => { const v = document.getElementById('seq1-video'); const q = v.getVideoPlaybackQuality(); return { src: v.currentSrc.split('/').pop(), w: v.videoWidth, h: v.videoHeight, dropped: q.droppedVideoFrames, decoded: q.totalVideoFrames, seeks: window.__perf.seeks, seeksWhilePending: window.__perf.seeksWhilePending, waiting: window.__perf.ev.filter(e => e.t === 'waiting' && /seq1/.test(e.k)).length, stalled: window.__perf.ev.filter(e => e.t === 'stalled' && /seq1/.test(e.k)).length, presented: window.__lag.frames, poster: v.poster ? v.poster.split('/').pop() : '' }; });
        // frozen = consecutive samples where time does not advance while not paused/ended
        let frozen = 0; for (let i = 1; i < tl.length; i++) if (!tl[i].paused && !tl[i].ended && tl[i].t === tl[i - 1].t) frozen += 250;
        R['opening-mobile-' + nn] = { loaderMs: o.loaderMs, ...P, frozenMsWhilePlaying: frozen, mbSeq: mb(sumBytes(o.bytes, /Sequence1|seq1|opening/i)), mbAll: mb(Object.values(o.bytes).reduce((a, n) => a + n, 0)), timeline: tl.filter((_, i) => i % 2 === 0).map(x => `${x.t}${x.paused ? 'p' : ''}${x.ended ? 'e' : ''}@${x.y}`).join(' '), errs: o.errs.slice(0, 5) };
        await o.ctx.close();
      }
    }
    for (const [suite, opts, net, cpu] of [['worlds-desktop', DESK, null, 0], ['worlds-mobile', MOB, NET['4g'], 4]]) {
      if (!SUITES.includes(suite)) continue;
      const o = await open(b, opts, net, cpu);
      const tIn = Date.now();
      await o.p.evaluate(() => document.getElementById('worlds').scrollIntoView({ block: 'start' }));
      const firstFrame = await o.p.waitForFunction(() => { const s = window.__site.worlds.state(); return s.live; }, null, { timeout: 45000, polling: 50 }).then(() => Date.now() - tIn).catch(() => 'timeout');
      const firstName = await o.p.evaluate(() => document.getElementById('w-name').getAttribute('aria-label'));
      const order = await o.p.evaluate(() => [...document.querySelectorAll('.w-btn-name')].map(e => e.textContent));
      const switches = [];
      for (let k = 1; k <= 5; k++) {
        await o.p.waitForTimeout(2500);
        const i = k % 5;
        const t = Date.now();
        // black screen time: sample dip opacity and whether any layer (poster or video) is visible
        const sampler = o.p.evaluate(() => new Promise(res => { const dip = document.getElementById('w-dip'); let black = 0, last = performance.now(); const end = last + 4000; (function f(now) { const dt = now - last; last = now; const op = +getComputedStyle(dip).opacity; const vis = [...document.querySelectorAll('.w-vid.on,.w-poster.on')].some(e => getComputedStyle(e).visibility !== 'hidden'); if (op > .85 || !vis) black += dt; if (now < end) requestAnimationFrame(f); else res(Math.round(black)); })(last); }));
        await o.p.click(`.w-btn[data-w="${i}"]`, { force: true });
        const live = await o.p.waitForFunction(i => { const s = window.__site.worlds.state(); return s.cur === i && s.live; }, i, { timeout: 30000, polling: 50 }).then(() => Date.now() - t).catch(() => 'timeout');
        const blackMs = await sampler;
        switches.push({ to: i, liveMs: live, blackMs });
      }
      // rapid input: 6 clicks within ~700ms, latest must win
      const seqIdx = [2, 4, 1, 3, 0, 2];
      for (const i of seqIdx) { await o.p.click(`.w-btn[data-w="${i}"]`, { force: true }); await o.p.waitForTimeout(120); }
      await o.p.waitForTimeout(6000);
      const rapid = await o.p.evaluate(() => window.__site.worlds.state());
      // visibility change while playing
      await o.p.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
      await o.p.waitForTimeout(500);
      const hiddenPaused = await o.p.evaluate(() => [...document.querySelectorAll('.w-vid')].every(v => v.paused));
      await o.p.evaluate(() => { Object.defineProperty(document, 'hidden', { value: false, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
      await o.p.waitForTimeout(1200);
      const resumed = await o.p.evaluate(() => { const v = document.querySelector('.w-vid.on'); return !!v && !v.paused; });
      const q = await o.p.evaluate(() => [...document.querySelectorAll('.w-vid')].map(v => { const q = v.getVideoPlaybackQuality(); return { src: (v.currentSrc || '').split('/').pop(), w: v.videoWidth, dropped: q.droppedVideoFrames, decoded: q.totalVideoFrames }; }));
      const waits = await o.p.evaluate(() => window.__perf.ev.filter(e => /w-vid/.test(e.k) && (e.t === 'waiting' || e.t === 'stalled')).length);
      R[suite] = { firstName, order, firstFrameMs: firstFrame, switches, rapid: { expected: seqIdx[seqIdx.length - 1], cur: rapid.cur, live: rapid.live, visible: rapid.visible }, hiddenPaused, resumed, waitingStalled: waits, videos: q, mbWorlds: mb(sumBytes(o.bytes, /world/)), perUrl: Object.fromEntries(Object.entries(o.bytes).filter(([u]) => /world/.test(u)).map(([u, n]) => [u.split('/').slice(-2).join('/'), mb(n)])), errs: o.errs.slice(0, 5) };
      await o.ctx.close();
    }
  } catch (e) { R.fatal = String(e.stack || e); }
  await b.close();
  fs.writeFileSync(OUT, JSON.stringify(R, null, 1));
  console.log(JSON.stringify(R, null, 1).slice(0, 6000));
})();
