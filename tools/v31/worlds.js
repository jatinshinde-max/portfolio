// ── 01 WORLDS (v3.1) ──────────────────────────
// Order: Aurum, Verdant, Ashfall, Luminara, Helios. Source folders keep their original
// R2 identities (world-05, world-03, world-01, world-02, world-04).
// The previews are genuine 6.25 fps sequences (one frame per sampled UE5 frame); this
// controller does not blend, interpolate or drift them.
// v3.1 fixes found in qa/v31: v3 dropped any input within 160 ms of the previous one, so
// the last click of a rapid sequence could be lost; a fade killed mid-way never resolved
// its promise; posters were fetched only on demand (black while loading); phones streamed
// the 4–10 Mbps 1920×1080 files. Now: inputs coalesce and the latest always wins, one
// transition runs at a time, every await is cancellable, posters are prefetched and
// decoded before the lift, phones in portrait get 608×1080 crops of exactly the visible
// area (1.5–2.6 Mbps), and the next world preloads only once the current one is buffered.
const WORLDS = [
  { slug: 'world-05', name: 'Aurum',    accent: '#c4a028', poster: 'frame_0002.webp' },
  { slug: 'world-03', name: 'Verdant',  accent: '#3a8c52', poster: 'frame_0061.webp' },
  { slug: 'world-01', name: 'Ashfall',  accent: '#c46428', poster: 'frame_0002.webp' },
  { slug: 'world-02', name: 'Luminara', accent: '#7c5cc4', poster: 'frame_0002.webp' },
  { slug: 'world-04', name: 'Helios',   accent: '#2872c4', poster: 'frame_0004.webp' },
];
const worlds = (() => {
  const sec = $('#worlds'), stage = $('#w-stage'), dip = $('#w-dip');
  const vids = [$('#w-vid-a'), $('#w-vid-b')];
  const vidWorld = [-1, -1], vidSrc = ['', ''];
  const posters = [$('#w-poster-0'), $('#w-poster-1')];
  const nameEl = $('#w-name'), curEl = $('#w-cur'), idxWrap = $('#w-index'), progWrap = $('#w-progress');
  const conn = navigator.connection || {};
  const portraitMQ = matchMedia('(orientation: portrait)');
  const usePortrait = () => isMob && portraitMQ.matches && innerWidth / innerHeight < .8;
  // each video starts on its poster's frame (media fragment #t=), so the poster → video
  // handoff is the same image; the loop then continues from the start of the sequence
  const FPS = 6.25;
  const posterT = i => ((+WORLDS[i].poster.match(/\d+/)[0] - 1) / FPS).toFixed(2);
  const srcOf = i => (usePortrait() ? MEDIA.worlds.portrait(WORLDS[i].slug) : MEDIA.worlds.full(WORLDS[i].slug)) + `#t=${posterT(i)}`;
  const posterOf = i => `${CDN}/${WORLDS[i].slug}/${WORLDS[i].poster}`;
  let want = 0, shown = -1, act = -1, inView = false, near = false, started = false, running = false, seq = 0;
  let preloadTimer = 0;
  const err = new Map(); // world → failure time
  const log = [];

  WORLDS.forEach((w, i) => {
    const b = document.createElement('button');
    b.className = 'w-btn'; b.dataset.w = i; b.setAttribute('role', 'tab');
    b.setAttribute('aria-current', String(i === 0));
    b.dataset.cursor = 'hover';
    b.innerHTML = `<span class="w-btn-bar"></span><span class="sr-only">World </span><span class="w-btn-num">${pad(i + 1)}</span> <span class="w-btn-name">${w.name}</span>`;
    b.addEventListener('click', () => go(i));
    idxWrap.appendChild(b);
    const s = document.createElement('span'); s.innerHTML = '<i></i>'; progWrap.appendChild(s);
  });
  const progBars = $$('#w-progress i');
  posters[0].src = posterOf(0); posters[0].dataset.w = 0; posters[0].alt = `${WORLDS[0].name} — Unreal Engine 5 environment`;
  sec.style.setProperty('--accent', WORLDS[0].accent);

  // posters for all five, fetched once when the section is approached (~1 MB total)
  const posterCache = new Map();
  function prefetchPosters() {
    WORLDS.forEach((_, i) => { if (posterCache.has(i)) return; const im = new Image(); im.decoding = 'async'; im.src = posterOf(i); posterCache.set(i, im.decode ? im.decode().catch(() => {}) : Promise.resolve()); });
  }

  function splitName(name) {
    nameEl.setAttribute('aria-label', name);
    nameEl.innerHTML = [...name].map(c => `<span class="ch" aria-hidden="true">${c}</span>`).join('');
    return $$('.ch', nameEl);
  }
  splitName(WORLDS[0].name);

  const wait = ms => new Promise(r => setTimeout(r, ms));
  // fades always settle, even when interrupted
  const fade = (to, d, ease) => new Promise(r => {
    if (!hasGSAP || reduce) { dip.style.opacity = to; return r(); }
    gsap.killTweensOf(dip);
    if (Math.abs(+getComputedStyle(dip).opacity - to) < .01) return r();
    gsap.to(dip, { opacity: to, duration: d, ease, onComplete: r, onInterrupt: r });
  });

  // resolves true once `v` presents a frame of the source it had when called
  function frameReady(v) {
    return new Promise(res => {
      const src = v.src; let done = false;
      const fin = ok => { if (!done) { done = true; res(ok && v.src === src); } };
      if (typeof v.requestVideoFrameCallback === 'function') v.requestVideoFrameCallback(() => fin(true));
      else v.addEventListener('playing', () => setTimeout(() => fin(true), 50), { once: true });
      v.addEventListener('error', () => fin(false), { once: true });
      setTimeout(() => fin(v.readyState >= 2), 8000);
      v.play().catch(() => { if (v.readyState >= 2) fin(true); else v.addEventListener('loadeddata', () => fin(true), { once: true }); });
    });
  }

  function loadInto(slot, i) {
    const v = vids[slot], src = srcOf(i);
    if (vidWorld[slot] !== i || vidSrc[slot] !== src) {
      if (slot === act) { act = -1; }
      v.classList.remove('on'); v.pause();
      v.preload = 'auto'; v.src = src; vidWorld[slot] = i; vidSrc[slot] = src;
      v.onerror = () => { if (vidWorld[slot] === i) { err.set(i, Date.now()); vidWorld[slot] = -1; vidSrc[slot] = ''; } };
    }
    v.style.visibility = '';
    return v;
  }

  async function showPoster(i) {
    const p = posters[0];
    posters[1].classList.remove('on');
    if (p.dataset.w !== String(i)) { p.dataset.w = i; p.alt = `${WORLDS[i].name} — Unreal Engine 5 environment`; p.src = posterOf(i); }
    try { await Promise.race([p.decode ? p.decode() : Promise.resolve(), wait(900)]); } catch (e) {}
    if (want === i) p.classList.add('on');
  }

  function reveal(slot) {
    vids.forEach((v, k) => { v.classList.toggle('on', k === slot); if (k !== slot) v.pause(); });
    vids[slot].style.visibility = '';
    posters.forEach(p => p.classList.remove('on'));
    act = slot; shown = vidWorld[slot];
    if (!inView) vids[slot].pause(); // revealed while approaching: hold the first frame
  }
  function hideVideos() { vids.forEach(v => { v.classList.remove('on'); v.pause(); }); act = -1; }

  function go(i) {
    i = (i + WORLDS.length) % WORLDS.length;
    if (i === want && started) return;
    want = i; animateUI(i);
    if (!running) run();
  }

  async function run() {
    running = true;
    try {
      while (!started || shown !== want || (act >= 0 && vidWorld[act] !== want)) {
        started = true;
        const i = want, my = ++seq, t0 = performance.now();
        const entry = { to: WORLDS[i].name, t: Math.round(t0) };
        const first = shown < 0 && act < 0;
        const stale = () => my !== seq || want !== i;
        // failed recently: poster only, retry after 20 s or when the connection returns
        if (err.has(i) && Date.now() - err.get(i) < 20000) {
          await fade(1, .25, 'power2.in'); if (stale()) continue;
          hideVideos(); await showPoster(i); shown = i; if (stale()) continue;
          fade(0, .5, 'power2.out'); entry.readyMs = 'poster (media failed)'; log.unshift(entry); break;
        }
        err.delete(i);
        const slot = vidWorld[0] === i ? 0 : vidWorld[1] === i ? 1 : act === 0 ? 1 : 0;
        const v = loadInto(slot, i);
        const ready = slot === act ? Promise.resolve(true) : frameReady(v);
        if (slot === act) v.play().catch(() => {});
        if (!first) await fade(1, .28, 'power2.in');
        if (stale()) continue;
        entry.dipMs = Math.round(performance.now() - t0);
        // the poster decodes in parallel; it is only waited for if the video is late
        let posterP = null;
        if (act < 0 || vidWorld[act] !== i) { hideVideos(); posterP = showPoster(i); }
        // hold the dip briefly; if the first frame is not there yet, lift onto the poster (same frame)
        const r = await Promise.race([ready, wait(first ? 1200 : 350).then(() => 'late')]);
        if (stale()) continue;
        if (r !== true && posterP) { await posterP; if (stale()) continue; }
        if (r === true) reveal(slot);
        entry.readyMs = r === true ? Math.round(performance.now() - t0) : r;
        fade(0, .6, 'power2.out');
        if (r !== true) {
          // lifted onto the correct poster; swap to video in place when its first frame arrives
          shown = i;
          ready.then(ok => { if (my !== seq || want !== i || !ok) return; reveal(slot); entry.readyMs = Math.round(performance.now() - t0) + ' (after lift)'; });
        }
        log.unshift(entry); log.length = Math.min(log.length, 8);
        break;
      }
    } finally { running = false; }
    if (want !== shown) run(); else schedulePreload();
  }

  // next world: only once the current one is fully buffered (no competing downloads)
  function schedulePreload() {
    clearTimeout(preloadTimer);
    if (conn.saveData) return;
    const n = (want + 1) % WORLDS.length;
    const t0 = performance.now();
    const fast = conn.effectiveType ? conn.effectiveType === '4g' && !(conn.downlink && conn.downlink < 5) : !isMob;
    const check = () => {
      if (!inView || act < 0 || running) return;
      const v = vids[act], b = v.buffered, done = v.duration && b.length && b.end(b.length - 1) >= v.duration - .5;
      // or, on a fast connection, after a few seconds of playback (browsers may never buffer a long file to the end)
      const waited = performance.now() - t0 > (isMob ? 10000 : 4000) && fast;
      const slot = 1 - act;
      if (vidWorld[slot] === n || err.has(n)) return;
      if (done || waited) { loadInto(slot, n); vids[slot].load(); vids[slot].classList.remove('on'); return; }
      preloadTimer = setTimeout(check, 1500);
    };
    preloadTimer = setTimeout(check, 2000);
  }

  function animateUI(i) {
    curEl.textContent = pad(i + 1);
    nameEl.setAttribute('aria-label', WORLDS[i].name); // announced at once; the letters follow
    $$('.w-btn', idxWrap).forEach((b, k) => b.setAttribute('aria-current', String(k === i)));
    sec.style.setProperty('--accent', WORLDS[i].accent);
    if (hasGSAP && !reduce) {
      const old = $$('.ch', nameEl);
      gsap.killTweensOf(old);
      gsap.to(old, { yPercent: -110, duration: .26, stagger: .015, ease: 'power2.in', overwrite: true, onComplete: () => {
        if (want !== i) return; // a later input already owns the title
        const n = splitName(WORLDS[i].name);
        gsap.fromTo(n, { yPercent: 110 }, { yPercent: 0, duration: .9, stagger: .03, ease: EXPO });
      } });
    } else splitName(WORLDS[i].name);
  }

  // mouse parallax only (no time-based drift)
  let tx = 0, ty = 0, px = 0, py = 0;
  if (!isTouch) sec.addEventListener('mousemove', e => {
    const r = sec.getBoundingClientRect();
    tx = ((e.clientX - r.left) / r.width - .5) * 2; ty = ((e.clientY - r.top) / r.height - .5) * 2;
  }, { passive: true });
  sec.addEventListener('mouseleave', () => { tx = 0; ty = 0; });

  let raf = 0;
  function frame() {
    raf = requestAnimationFrame(frame);
    const v = act >= 0 ? vids[act] : null;
    if (!reduce && !isTouch) {
      px = lerp(px, tx, .045); py = lerp(py, ty, .045);
      stage.style.transform = `perspective(1400px) translate3d(${(-px * 14).toFixed(2)}px,${(-py * 9).toFixed(2)}px,0) rotateY(${(px * 1.2).toFixed(3)}deg) rotateX(${(-py * .8).toFixed(3)}deg)`;
    }
    const d = v ? v.duration : 0;
    progBars.forEach((b, k) => { b.style.transform = `scaleX(${k === want && d && vidWorld[act] === want ? (v.currentTime / d).toFixed(4) : k < want ? 1 : 0})`; });
  }

  new IntersectionObserver(([e]) => {
    near = e.isIntersecting;
    if (near) { prefetchPosters(); if (!started) go(0); }
  }, { rootMargin: '60% 0px 60% 0px' }).observe(sec);
  new IntersectionObserver(([e]) => {
    inView = e.isIntersecting;
    if (inView) {
      if (!raf) raf = requestAnimationFrame(frame);
      if (act >= 0 && vidWorld[act] === want) vids[act].play().catch(() => {});
      else if (started && !running) run();
      schedulePreload();
    } else { cancelAnimationFrame(raf); raf = 0; vids.forEach(x => x.pause()); clearTimeout(preloadTimer); }
  }, { threshold: 0.05 }).observe(sec);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) vids.forEach(x => x.pause());
    else if (inView && act >= 0 && vidWorld[act] === want) vids[act].play().catch(() => {});
  });
  addEventListener('online', () => { err.clear(); if (inView && shown !== want) run(); });
  // rotating a phone switches between the portrait crop and the full frame
  if (isMob && portraitMQ.addEventListener) portraitMQ.addEventListener('change', () => {
    if (act < 0 || vidSrc[act] === srcOf(vidWorld[act])) return;
    vidWorld[act] = -1; vidSrc[act] = ''; shown = -1;
    if (inView && !running) run();
  });

  document.addEventListener('keydown', e => {
    if (!inView || e.target.closest('input,textarea,[role="slider"]') || document.body.classList.contains('vw-open')) return;
    const r = sec.getBoundingClientRect();
    if (r.top > innerHeight * .4 || r.bottom < innerHeight * .6) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); go(want + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(want - 1); }
  });
  let t0x = 0, t0y = 0;
  sec.addEventListener('touchstart', e => { t0x = e.touches[0].clientX; t0y = e.touches[0].clientY; }, { passive: true });
  sec.addEventListener('touchend', e => {
    const dx = e.changedTouches[0].clientX - t0x, dy = e.changedTouches[0].clientY - t0y;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.3) go(want + (dx < 0 ? 1 : -1));
  }, { passive: true });

  return { go, pause: () => vids.forEach(x => x.pause()), state: () => ({ cur: want, shown, act, running, live: act >= 0 && vidWorld[act] === want && vids[act].classList.contains('on'), vidWorld: [...vidWorld], src: act >= 0 ? vidSrc[act].split('/').pop() : '', err: [...err.keys()], visible: vids.map(v => v.classList.contains('on')), log: log.slice() }) };
})();
window.__site.worlds = worlds;

