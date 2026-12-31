// ── CURSOR RING (always-on, desktop only; was part of the Opening loop) ──
if (!isMob && !isTouch) (function ring() {
  requestAnimationFrame(ring);
  if (Math.abs(mx - rx) < .1 && Math.abs(my - ry) < .1) return;
  rx += (mx - rx) * .12; ry += (my - ry) * .12; cRing.style.left = rx + 'px'; cRing.style.top = ry + 'px';
})();

// ── 00 OPENING (v3.1) ─────────────────────────
// Diagnosis (qa/v31): the v3 source was 1920×1080 30 fps at 16 Mbps with a keyframe
// only every 30 frames. On desktop every backward step issued a new seek, often while
// the previous one was still decoding (13–20 overlapping seeks per backward pass, each
// decoding up to 29 frames). On phones the same 16 Mbps file was simply played, so on
// a 4 Mbps connection it froze for ~5 of every 9 seconds.
// v3.1: per-device encodes with short GOPs, one seek in flight at a time, the loop runs
// only while the Opening is on screen, and phones play a buffered file instead of scrubbing.
const opening = (() => {
  const wrap = $('#seq1-wrap'), video = $('#seq1-video'), bar = $('#seq1-progress-bar'), hint = $('#seq1-hint');
  const saveData = !!(navigator.connection && navigator.connection.saveData);
  const portrait = innerWidth / innerHeight < .8;
  const SRC = MEDIA.opening;
  const variant = isMob ? (portrait ? SRC.portrait : SRC.landscape) : (saveData ? SRC.landscape : SRC.desktop);
  const MODE = reduce ? 'still' : (isMob ? 'play' : 'scrub');
  video.poster = variant.poster;
  video.preload = MODE === 'still' ? 'metadata' : 'auto'; // reduced motion: the first frame only
  video.src = variant.url;
  const S = { mode: MODE, src: variant.url, dur: 0, mt: 0, queued: null, ready: false, started: false, ended: false, inView: true, loaderDone: false, seeks: 0, coalesced: 0, waits: 0 };
  video.addEventListener('loadedmetadata', () => { S.dur = video.duration || 0; }, { once: true });
  video.addEventListener('waiting', () => { S.waits++; });
  video.addEventListener('error', () => { S.error = true; video.removeAttribute('src'); video.load(); }, { once: true }); // keeps the poster, never a black frame

  // one seek in flight: later targets replace the queued one and run on 'seeked'
  function seekTo(t) {
    t = clamp(t, 0, Math.max(0, S.dur - .04));
    if (video.seeking) { if (S.queued !== null) S.coalesced++; S.queued = t; return; }
    if (Math.abs(video.currentTime - t) < .015) return;
    S.seeks++; video.currentTime = t;
  }
  video.addEventListener('seeked', () => {
    if (S.queued === null) return;
    const t = S.queued; S.queued = null;
    if (Math.abs(video.currentTime - t) > .02) { S.seeks++; video.currentTime = t; }
  });
  if (typeof video.requestVideoFrameCallback === 'function') {
    const onFrame = (_, md) => { S.mt = md.mediaTime; if (S.inView) video.requestVideoFrameCallback(onFrame); else S.rvfc = false; };
    S.armFrames = () => { if (!S.rvfc) { S.rvfc = true; video.requestVideoFrameCallback(onFrame); } };
    S.armFrames();
  }

  const progress = () => { const total = wrap.offsetHeight - innerHeight; return total <= 0 ? 0 : clamp(scrollY / total, 0, 1); };

  // phones: play once the file is buffered (poster holds until then), never seek backwards
  const buffered = () => { const b = video.buffered; return S.dur > 0 && b.length && b.end(b.length - 1) >= S.dur - .25; };
  function tryPlay() {
    if (MODE !== 'play' || !S.ready || !S.loaderDone || !S.inView || S.ended || !video.paused) return;
    video.play().then(() => { S.started = true; }).catch(() => { S.blocked = true; /* autoplay refused (e.g. low-power mode): the poster stays */ });
  }
  if (MODE === 'play') {
    // start when the rest of the file will arrive before playback reaches it (measured
    // download speed in media-seconds per second, 25 % margin); fully buffered always counts
    const samples = [];
    const bufEnd = () => { const b = video.buffered; return b.length ? b.end(b.length - 1) : 0; };
    const check = () => {
      if (S.ready || !S.dur) return;
      const now = performance.now(), e = bufEnd();
      samples.push([now, e]); while (samples.length > 2 && now - samples[0][0] > 3000) samples.shift();
      let ok = buffered();
      if (!ok && samples.length >= 2 && now - samples[0][0] > 900) {
        const speed = (e - samples[0][1]) / ((now - samples[0][0]) / 1000);
        ok = speed > 0 && e > 1 && (S.dur - e) / speed * 1.25 < S.dur;
        S.speed = +speed.toFixed(2);
      }
      if (ok) { S.ready = true; S.readyAt = Math.round(now); tryPlay(); }
    };
    video.addEventListener('progress', check);
    video.addEventListener('loadeddata', check);
    const poll = setInterval(() => { if (S.ready) clearInterval(poll); else check(); }, 300);
    video.addEventListener('ended', () => { S.ended = true; });
  }
  // the loader calls this when its curtain has gone
  S.onLoaderDone = () => { S.loaderDone = true; tryPlay(); };

  let raf = 0;
  function tick() {
    raf = requestAnimationFrame(tick);
    const p = progress();
    hint.classList.toggle('hide', scrollY > 80);
    bar.style.transform = `scaleX(${p.toFixed(4)})`;
    if (!isMob && !reduce) { curPX += (targetPX - curPX) * PDAMP; curPY += (targetPY - curPY) * PDAMP; }
    else { curPX *= .92; curPY *= .92; }
    const endP = p < .85 ? 0 : Math.min(1, (p - .85) / .15);
    const vscale = (1.08 + endP * .03).toFixed(4);
    if (Math.abs(curPX - lastPX) > PTHRESH || Math.abs(curPY - lastPY) > PTHRESH || vscale !== video.dataset.ls) {
      lastPX = curPX; lastPY = curPY; video.dataset.ls = vscale;
      video.style.transform = !isMob ? `translate(${curPX.toFixed(2)}px,${curPY.toFixed(2)}px) scale(${vscale})` : `scale(${vscale})`;
    }
    if (!S.dur) return;
    if (MODE === 'scrub') {
      const tgt = p * S.dur;
      const ref = (S.mt > 0 && Math.abs(S.mt - video.currentTime) < .1) ? S.mt : video.currentTime;
      const diff = tgt - ref;
      if (video.seeking) { if (Math.abs(diff) > .05) S.queued = clamp(tgt, 0, S.dur - .04); return; }
      if (Math.abs(diff) > 1) { if (!video.paused) video.pause(); seekTo(tgt); }
      else if (diff > .05) {
        const rate = Math.min(3.5, .4 + diff * 5);
        if (Math.abs(video.playbackRate - rate) > .04) video.playbackRate = rate;
        if (video.paused) video.play().catch(() => {});
      } else if (diff < -.05) { if (!video.paused) video.pause(); seekTo(tgt); }
      else if (!video.paused) { video.pause(); video.playbackRate = 1; }
    } else if (MODE === 'play' && S.started && !video.paused) {
      // gently keep up with a visitor who scrolls ahead: rate only, no seeking
      // only speed up when the file is fully buffered, so a boost can never cause a stall
      const ahead = p * S.dur - video.currentTime;
      const rate = ahead > .6 && buffered() ? Math.min(2, 1 + ahead * .35) : 1;
      if (Math.abs(video.playbackRate - rate) > .1) video.playbackRate = rate;
    } else if (MODE === 'play' && S.ended && p < .02) {
      // back at the very top after it finished: replay once from the start
      S.ended = false; video.playbackRate = 1; video.currentTime = 0; tryPlay();
    }
  }
  // the loop (and frame callbacks) run only while the Opening is on screen
  new IntersectionObserver(([e]) => {
    S.inView = e.isIntersecting;
    if (S.inView) { if (!raf) raf = requestAnimationFrame(tick); S.armFrames && S.armFrames(); tryPlay(); }
    else { cancelAnimationFrame(raf); raf = 0; if (!video.paused) video.pause(); }
  }, { threshold: 0 }).observe(wrap);
  raf = requestAnimationFrame(tick);
  return { state: () => ({ speed: S.speed, readyAt: S.readyAt, mode: S.mode, src: S.src.split('/').pop(), ready: S.ready, started: S.started, ended: S.ended, inView: S.inView, seeks: S.seeks, coalesced: S.coalesced, waits: S.waits, t: +video.currentTime.toFixed(2), paused: video.paused, blocked: !!S.blocked, error: !!S.error }), onLoaderDone: S.onLoaderDone, reset: () => { S.ended = false; S.queued = null; if (MODE !== 'scrub') { video.pause(); video.playbackRate = 1; if (video.currentTime > .05) video.currentTime = 0; } } };
})();
window.__site.opening = opening;
