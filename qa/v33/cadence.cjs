// Worlds cadence probe: for each world, once it is proven playing, counts distinct frames
// presented (requestVideoFrameCallback mediaTime changes), currentTime advance, waiting /
// stalled events and dropped frames over a window. Distinct frames per second of media
// time is the cadence the visitor sees: ~6.25 for the original media, ~25 for smooth.
// usage: node cadence.cjs <url> <desktop|mobile|landscape> <out.json> [worlds=0,1,2,3,4] [ms=4000]
const { launch: launchBrowser } = require('./browser.cjs');
const fs = require('fs');
const [url, dev = 'desktop', out = 'cadence.json', list = '0,1,2,3,4', ms = '4000'] = process.argv.slice(2);
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
const DEV = {
  desktop: { viewport: { width: 1440, height: 900 } },
  mobile: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, userAgent: UA },
  landscape: { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, userAgent: UA },
}[dev];
const sleep = t => new Promise(r => setTimeout(r, t));
(async () => {
  const b = await launchBrowser();
  const p = await (await b.newContext(DEV)).newPage();
  const errors = []; p.on('pageerror', e => errors.push(String(e)));
  await p.goto(url, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => window.__site && window.__site.worlds, null, { timeout: 60000 });
  await sleep(2500);
  await p.evaluate(() => document.querySelector('#worlds').scrollIntoView());
  await sleep(1500);
  const res = [];
  for (const w of list.split(',').map(Number)) {
    const t0 = Date.now();
    await p.evaluate(i => window.__site.worlds.go(i), w);
    let st;
    for (let k = 0; k < 80; k++) { st = await p.evaluate(() => window.__site.worlds.state()); if (st.proven && st.cur === w && st.slotWorld[st.top] === w && !st.paused && !st.poster) break; await sleep(250); }
    const firstMotionMs = Date.now() - t0;
    const r = await p.evaluate(async T => {
      const v = [...document.querySelectorAll('#worlds video')].find(x => x.classList.contains('top'));
      if (!v) return null;
      let distinct = 0, last = -1, cbs = 0, mt0 = -1, mt1 = -1, waits = 0, stalls = 0;
      const on = e => { if (e.type === 'waiting') waits++; else stalls++; };
      v.addEventListener('waiting', on); v.addEventListener('stalled', on);
      const q0 = v.getVideoPlaybackQuality ? v.getVideoPlaybackQuality() : {};
      const ct0 = v.currentTime;
      let live = true;
      const step = (_, m) => { if (!live) return; cbs++; if (mt0 < 0) mt0 = m.mediaTime; mt1 = m.mediaTime; if (m.mediaTime !== last) { distinct++; last = m.mediaTime; } v.requestVideoFrameCallback(step); };
      v.requestVideoFrameCallback(step);
      await new Promise(r => setTimeout(r, T));
      live = false; v.removeEventListener('waiting', on); v.removeEventListener('stalled', on);
      const q1 = v.getVideoPlaybackQuality ? v.getVideoPlaybackQuality() : {};
      let span = mt1 - mt0; if (span < 0) span += v.duration; // looped
      return { src: (v.currentSrc || '').split('/').pop(), w: v.videoWidth, h: v.videoHeight, rate: v.playbackRate, paused: v.paused, wallMs: T, mediaAdvance: +(((v.currentTime - ct0) + v.duration) % v.duration).toFixed(2), distinctFrames: distinct, distinctPerMediaSecond: span > 0 ? +(distinct / span).toFixed(2) : null, waits, stalls, dropped: (q1.droppedVideoFrames || 0) - (q0.droppedVideoFrames || 0), decoded: (q1.totalVideoFrames || 0) - (q0.totalVideoFrames || 0) };
    }, +ms);
    res.push({ world: w, name: ['Aurum', 'Verdant', 'Ashfall', 'Luminara', 'Helios'][w], motion: st.motion, kind: st.kind, firstMotionMs, ...r });
    console.log(JSON.stringify(res[res.length - 1]));
  }
  fs.writeFileSync(out, JSON.stringify({ url, dev, errors, res }, null, 1));
  await b.close();
})();
