// ── 00 OPENING ON TOUCH DEVICES (v3.3.2): scroll-scrubbed frame sequence ──
// Phones and tablets scrub the Opening with the scroll, like the desktop, but from a
// sequence of still frames drawn to a canvas, not by seeking a <video>. The earlier
// iPhone failures were all video-element lifecycle problems (nothing rendered before
// play(), an early seek dropped the poster, Low Power Mode refuses even muted play(),
// each seek waits on the decoder). Drawing a decoded frame has none of them: the
// picture follows the finger in both directions and stops the moment scrolling stops.
// Frames: all 240 frames of the Opening master (8 s, 30 fps), untouched in timing,
// as WebP: 608×1080 (the same centre crop as the old portrait file) for portrait screens
// and 1280×720 for landscape ones. Frame 1 is the still already on screen.
// Loading: the frame for the current position first, then every 32nd, 16th … frame, so
// the whole range scrubs early and fills in; six requests at a time; nothing is fetched
// while the Opening is off screen (or only a sliver of it shows) or the page is hidden. If no frame can be shown, the
// still stays and the play button offers the film, started only by a tap.
// Progress uses the sticky stage's height (the large viewport), so Safari's toolbar
// showing or hiding does not move the picture.
const openingFrames = (() => {
  if (opening.state().mode !== 'frames') return null;
  const wrap = $('#seq1-wrap'), sticky = $('#seq1-sticky'), cv = $('#seq1-canvas');
  const still = $('#seq1-still'), video = $('#seq1-video'), btn = $('#seq1-play');
  const ctx = cv.getContext('2d', { alpha: false });
  const N = 240, CONC = 6, LAG = .35;
  const SETS = { p: { dir: '/assets/media/v332/op', w: 608, h: 1080 }, l: { dir: '/assets/media/v332/ol', w: 1280, h: 720 } };
  const which = () => innerWidth / innerHeight <= .8 ? 'p' : 'l'; // the still's <picture> rule
  document.documentElement.classList.add('op-frames');
  let gen = 0, set = '', imgs = [], have = null, queue = [], inflight = 0, count = 0, errors = 0, pending = new Map();
  let drawn = -1, cur = 0, target = 0, ready = false, fellBack = false, inView = true, near = true, raf = 0;
  let span = 1, top0 = 0;

  const measure = () => { top0 = wrap.offsetTop; span = Math.max(1, wrap.offsetHeight - sticky.offsetHeight); };
  const progress = () => Math.max(0, Math.min(1, (scrollY - top0) / span));
  function order(first) {
    const seen = new Uint8Array(N), out = [];
    const add = i => { if (i >= 0 && i < N && !seen[i]) { seen[i] = 1; out.push(i); } };
    add(first); add(0); add(N - 1);
    for (const s of [32, 16, 8, 4, 2, 1]) for (let i = 0; i < N; i += s) add(i);
    return out;
  }
  function use(k) {
    gen++; set = k; const S = SETS[k];
    cv.width = S.w; cv.height = S.h;
    cancel(false);
    imgs = new Array(N); have = new Uint8Array(N); count = 0; errors = 0; inflight = 0;
    drawn = -1; ready = false; still.classList.remove('off');
    target = cur = progress() * (N - 1);
    queue = order(Math.round(target));
    pump();
  }
  function pump() {
    while (inflight < CONC && queue.length && near && !document.hidden && !fellBack) {
      const i = queue.shift(); if (!have[i]) load(i);
    }
  }
  function load(i) {
    const g = gen, im = new Image(); inflight++; pending.set(i, im);
    im.decoding = 'async';
    im.onload = () => {
      if (g !== gen) return;
      pending.delete(i); inflight--; have[i] = 1; imgs[i] = im; count++;
      kick(); pump();
    };
    im.onerror = () => {
      if (g !== gen) return;
      pending.delete(i); inflight--; errors++;
      if (!ready && errors >= 12) return fallback();
      queue.push(i); pump(); // one more try later in the queue
    };
    im.src = `${SETS[set].dir}/f${String(i + 1).padStart(3, '0')}.webp`;
  }
  // leaving the Opening cancels the frame requests in flight (they go back to the front of the queue)
  function cancel(requeue) {
    for (const [i, im] of pending) { im.onload = im.onerror = null; im.src = ''; if (requeue) queue.unshift(i); }
    pending.clear(); inflight = 0;
  }
  function nearest(f) {
    if (have[f]) return f;
    for (let d = 1; d < N; d++) { if (f - d >= 0 && have[f - d]) return f - d; if (f + d < N && have[f + d]) return f + d; }
    return -1;
  }
  function draw(i) {
    try { ctx.drawImage(imgs[i], 0, 0, cv.width, cv.height); } catch (e) { return; }
    drawn = i;
    if (!ready) { ready = true; requestAnimationFrame(() => still.classList.add('off')); }
  }
  function step() {
    raf = 0;
    if (!inView || fellBack) return;
    target = progress() * (N - 1);
    cur += (target - cur) * LAG;
    if (Math.abs(target - cur) < .35) cur = target;
    const f = nearest(Math.round(cur));
    if (f >= 0 && f !== drawn) draw(f);
    if (cur !== target) kick(); // image loads kick again when a closer frame arrives
  }
  function kick() { if (!raf) raf = requestAnimationFrame(step); }
  function fallback() {
    if (fellBack) return; fellBack = true; cancel(false); queue = [];
    still.classList.remove('off'); btn.hidden = false;
  }
  // the film only when asked for: a tap on the play button
  btn.addEventListener('click', () => {
    if (!fellBack) return;
    const src = which() === 'p' ? MEDIA.opening.portrait : MEDIA.opening.landscape;
    video.hidden = false; video.muted = true; video.loop = true; video.playsInline = true;
    video.setAttribute('playsinline', ''); video.src = src;
    video.addEventListener('playing', () => { still.classList.add('off'); btn.hidden = true; }, { once: true });
    video.play().catch(() => {});
  });

  addEventListener('scroll', kick, { passive: true });
  let rt = 0;
  addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { measure(); if (!fellBack && which() !== set) use(which()); kick(); }, 150); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { pump(); kick(); } });
  // drawing: while any part of the Opening is on screen. Downloads: only while it covers the middle
  // of the screen, so the last sliver above the Worlds (or an edge touching the viewport) fetches nothing
  new IntersectionObserver(([e]) => { inView = e.isIntersecting; if (inView) kick(); }, { threshold: 0 }).observe(wrap);
  new IntersectionObserver(([e]) => { near = e.isIntersecting; if (near) pump(); else cancel(true); }, { rootMargin: '-10% 0px -10% 0px', threshold: 0 }).observe(wrap);
  measure(); use(which());
  setTimeout(() => { if (!ready) fallback(); }, 15000);

  return {
    state: () => ({ set, drawn, target: Math.round(target), progress: +progress().toFixed(4), loaded: count, queued: queue.length, inflight, ready, fellBack, inView, near, still: !still.classList.contains('off') }),
  };
})();
window.__site.openingFrames = openingFrames;
