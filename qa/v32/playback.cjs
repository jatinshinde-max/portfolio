// v3.2 playback QA: measures real playback, not readiness.
// For each media element shown it records: paused, currentTime advance over a window,
// frames presented (requestVideoFrameCallback), playbackRate, waiting/stalled events,
// dropped frames, and black / frozen intervals from screenshots of the stage.
// usage: node playback.cjs <url> <desktop|mobile|landscape> <outdir> [--blocked] [--reduce]
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const [url, dev = 'desktop', out = 'out', ...flags] = process.argv.slice(2);
const BLOCKED = flags.includes('--blocked'), REDUCE = flags.includes('--reduce');
fs.mkdirSync(out, { recursive: true });
const DEV = {
  desktop: { viewport: { width: 1440, height: 900 } },
  mobile: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' },
  landscape: { viewport: { width: 844, height: 390 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' },
}[dev];

// instruments every <video>: frame counter via rVFC + event counters. Read-only.
const INSTRUMENT = `(() => {
  const seen = new WeakSet();
  const hook = v => { if (seen.has(v)) return; seen.add(v);
    v.__q = { frames: 0, mt: -1, waits: 0, stalls: 0, plays: 0, errors: 0 };
    ['waiting','stalled','play','error'].forEach(ev => v.addEventListener(ev, () => { const k = {waiting:'waits',stalled:'stalls',play:'plays',error:'errors'}[ev]; v.__q[k]++; }));
    if (v.requestVideoFrameCallback) { const f = (n, m) => { v.__q.frames++; v.__q.mt = m.mediaTime; v.requestVideoFrameCallback(f); }; v.requestVideoFrameCallback(f); }
  };
  new MutationObserver(() => document.querySelectorAll('video').forEach(hook)).observe(document, { subtree: true, childList: true });
  addEventListener('DOMContentLoaded', () => document.querySelectorAll('video').forEach(hook));
  window.__vq = sel => [...document.querySelectorAll(sel)].map(v => { hook(v); const q = v.getVideoPlaybackQuality ? v.getVideoPlaybackQuality() : {}; const cs = getComputedStyle(v);
    return { id: v.id, src: (v.currentSrc || '').split('/').pop().slice(0, 40), paused: v.paused, t: v.currentTime, rate: v.playbackRate, rs: v.readyState, frames: v.__q.frames, waits: v.__q.waits, stalls: v.__q.stalls, errors: v.__q.errors, dropped: q.droppedVideoFrames || 0, total: q.totalVideoFrames || 0, opacity: +cs.opacity, vis: cs.visibility, cls: v.className }; });
})();`;
// simulated autoplay refusal (as in iOS Low Power Mode): play() rejects until a real click
const BLOCK = `(() => { let ok = false; addEventListener('pointerdown', () => { ok = true; }, true); addEventListener('click', () => { ok = true; }, true);
  const orig = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () { if (!ok) { const e = new DOMException('blocked', 'NotAllowedError'); return Promise.reject(e); } return orig.call(this); }; })();`;

const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await b.newContext({ ...DEV, reducedMotion: REDUCE ? 'reduce' : 'no-preference' });
  await ctx.addInitScript(INSTRUMENT);
  if (BLOCKED) await ctx.addInitScript(BLOCK);
  const page = await ctx.newPage();
  const errors = []; page.on('pageerror', e => errors.push(String(e)));
  const R = { url, dev, flags, build: null, opening: {}, worlds: [], errors };
  const t0 = Date.now();
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  R.build = await page.evaluate(() => document.documentElement.dataset.build || 'v3');
  await page.waitForFunction(() => { const l = document.getElementById('loader'); return !l || getComputedStyle(l).display === 'none'; }, null, { timeout: 15000 }).catch(() => {});
  R.opening.loaderMs = Date.now() - t0;

  // shoot a window of screenshots of a region; returns file list for the analyser
  async function shots(tag, n, every, clip) {
    const files = [];
    for (let k = 0; k < n; k++) { const f = path.join(out, `${tag}-${String(k).padStart(2, '0')}.jpg`); await page.screenshot({ path: f, type: 'jpeg', quality: 70, clip }); files.push(f); await sleep(every); }
    return files;
  }
  async function windowStats(sel, ms, tag, clip) {
    const a = await page.evaluate(s => window.__vq(s), sel);
    const files = await shots(tag, Math.round(ms / 250), 250, clip);
    const z = await page.evaluate(s => window.__vq(s), sel);
    return { before: a, after: z, delta: z.map((v, k) => ({ id: v.id, src: v.src, paused: v.paused, rate: v.rate, dt: +(v.t - (a[k] ? a[k].t : 0)).toFixed(2), frames: v.frames - (a[k] ? a[k].frames : 0), waits: v.waits - (a[k] ? a[k].waits : 0), stalls: v.stalls - (a[k] ? a[k].stalls : 0), dropped: v.dropped - (a[k] ? a[k].dropped : 0), opacity: v.opacity, cls: v.cls })), files };
  }
  const vw = DEV.viewport.width, vh = DEV.viewport.height;
  const stageClip = { x: Math.round(vw * .1), y: Math.round(vh * .08), width: Math.round(vw * .8), height: Math.round(vh * .45) };

  // ── Opening ──
  R.opening.state0 = await page.evaluate(() => window.__site && window.__site.opening && window.__site.opening.state ? window.__site.opening.state() : null);
  if (BLOCKED) R.opening.playButtonVisible = await page.evaluate(() => { const b = document.getElementById('seq1-play'); return !!b && !b.hidden; });
  if (dev !== 'desktop') {
    R.opening.window = await windowStats('#seq1-video', 5000, 'open', stageClip);
    R.opening.state1 = await page.evaluate(() => window.__site.opening && window.__site.opening.state ? window.__site.opening.state() : null);
    if (BLOCKED) {
      // a real tap on the button must start it
      const btn = await page.$('#seq1-play:not([hidden])');
      if (btn) { await btn.tap(); await sleep(2500); R.opening.afterTap = await windowStats('#seq1-video', 3000, 'open-tap', stageClip); }
    }
    // background / resume: the page is hidden (the OS pauses media), then shown again
    await page.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); document.querySelectorAll('video').forEach(v => v.pause()); });
    await sleep(800);
    await page.evaluate(() => { delete document.hidden; delete document.visibilityState; document.dispatchEvent(new Event('visibilitychange')); });
    await sleep(2500);
    R.opening.afterResume = await windowStats('#seq1-video', 2500, 'open-resume', stageClip);
  } else {
    // desktop scrub: drive the wheel through the Opening and log target vs presented time per frame
    await page.evaluate(() => {
      const v = document.getElementById('seq1-video'), w = document.getElementById('seq1-wrap');
      window.__lag = []; let mt = -1;
      const f = (n, m) => { mt = m.mediaTime; v.requestVideoFrameCallback(f); }; if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(f);
      const loop = () => { if (!window.__lagOn) return; const total = w.offsetHeight - innerHeight, p = Math.max(0, Math.min(1, scrollY / total)), d = v.duration || 0;
        window.__lag.push({ t: performance.now(), tgt: p * d, mt, ct: v.currentTime }); requestAnimationFrame(loop); };
      window.__lagStart = () => { window.__lagOn = true; requestAnimationFrame(loop); };
    });
    await page.mouse.move(vw / 2, vh / 2);
    await sleep(1500);
    await page.evaluate(() => window.__lagStart());
    const passes = [];
    for (const dir of [1, -1]) {
      const start = await page.evaluate(() => performance.now());
      for (let k = 0; k < 60; k++) { await page.mouse.wheel(0, dir * 45); await sleep(33); } // ~2 s of steady scrolling
      const scrolled = await page.evaluate(() => performance.now());
      await sleep(1500);
      const end = await page.evaluate(() => performance.now());
      passes.push({ dir, start, scrolled, end });
    }
    R.opening.lag = await page.evaluate(() => { window.__lagOn = false; return window.__lag; });
    R.opening.passes = passes;
    R.opening.scrub = await page.evaluate(() => window.__vq('#seq1-video'));
    await page.evaluate(() => scrollTo(0, 0)); await sleep(800);
    R.opening.atTop = await windowStats('#seq1-video', 1000, 'open-top', stageClip);
  }

  // ── Worlds: each world individually ──
  await page.evaluate(() => document.getElementById('worlds').scrollIntoView());
  await sleep(2500);
  const names = await page.evaluate(() => [...document.querySelectorAll('.w-btn')].map(b => b.textContent.trim()));
  if (BLOCKED) R.worldsPlayButton = await page.evaluate(() => { const b = document.getElementById('w-play'); return !!b && !b.hidden; });
  for (let i = 0; i < names.length; i++) {
    const t = Date.now();
    if (dev === 'desktop') await page.click(`.w-btn[data-w="${i}"]`); else await page.tap(`.w-btn[data-w="${i}"]`);
    // time until the stage shows motion: poll the shown video's frame counter
    let firstMotionMs = null;
    for (let k = 0; k < 60; k++) {
      await sleep(150);
      const ok = await page.evaluate(() => { const st = window.__site.worlds && window.__site.worlds.state ? window.__site.worlds.state() : null; if (st && 'proven' in st) return st.proven && !st.paused; const on = [...document.querySelectorAll('#worlds video')].find(v => v.classList.contains('on') || +getComputedStyle(v).opacity > 0 && getComputedStyle(v).zIndex === '3'); return !!on && !on.paused && on.__q.frames > 2; });
      if (ok) { firstMotionMs = Date.now() - t; break; }
    }
    await sleep(800); // past the designed dip to black (0.25 s in, 0.5 s out)
    const w = await windowStats('#worlds video', 4000, `w${i}`, stageClip);
    const st = await page.evaluate(() => window.__site.worlds && window.__site.worlds.state ? window.__site.worlds.state() : null);
    R.worlds.push({ i, name: await page.evaluate(() => document.getElementById('w-name').getAttribute('aria-label')), firstMotionMs, window: w, state: st && { cur: st.cur, top: st.top, proven: st.proven, src: st.src, t: st.t, paused: st.paused, poster: st.poster, err: st.err, fellBack: st.fellBack, live: st.live, visible: st.visible } });
  }
  // rapid switching: the last selection must win and play
  for (const i of [1, 3, 2, 4, 0, 3]) { if (dev === 'desktop') await page.click(`.w-btn[data-w="${i}"]`); else await page.tap(`.w-btn[data-w="${i}"]`); await sleep(90); }
  await sleep(4000);
  R.rapid = { expect: 3, name: await page.evaluate(() => document.getElementById('w-name').getAttribute('aria-label')), window: await windowStats('#worlds video', 3000, 'rapid', stageClip), state: await page.evaluate(() => window.__site.worlds.state ? window.__site.worlds.state() : null) };
  // off-screen pause and resume
  await page.evaluate(() => scrollTo(0, document.getElementById('worlds').offsetTop + innerHeight * 2)); await sleep(1500);
  R.offscreen = await page.evaluate(() => window.__vq('#worlds video').map(v => ({ id: v.id, paused: v.paused })));
  await page.evaluate(() => document.getElementById('worlds').scrollIntoView()); await sleep(3000);
  R.backOnScreen = await windowStats('#worlds video', 2500, 'back', stageClip);
  fs.writeFileSync(path.join(out, 'result.json'), JSON.stringify(R, null, 1));
  await b.close();
  console.log('done', R.build, dev, flags.join(' '), 'errors', errors.length);
})().catch(e => { console.error(e); process.exit(1); });
