// ── 01 WORLDS (v3.2) ──────────────────────────
// Order: Aurum, Verdant, Ashfall, Luminara, Helios. Source folders keep their original
// R2 identities (world-05, world-03, world-01, world-02, world-04).
// Cadence: the previews hold each rendered frame for 160 ms (6.25 fps). The oldest copy
// of these frames (the animated world-0N/frame_0001.webp files on R2, 19 May 2026)
// already carries exactly 160 ms per frame, the timing of every 4th frame of a 25 fps
// render, so the durations are left as they are and playback runs at rate 1.
// ?worldrate=N (0.25–4) is a review-only override; it is not linked anywhere.
// v3.2 lifecycle (fixes found in v3.1): the switch paused the video it had just
// started and could reveal it paused; readiness was taken from readyState or one frame
// callback; inactive layers sat above the poster; #t= fragments set the start frame.
// Now: the selected video is never paused by a switch, play() is handled explicitly,
// a world counts as playing only once its currentTime and presented frames advance,
// the poster (that video's first frame) stays on top until then, inactive layers
// are invisible, and the latest selection always wins. At most two videos exist.
const WORLDS = [
  { slug: 'world-05', name: 'Aurum',    accent: '#c4a028' },
  { slug: 'world-03', name: 'Verdant',  accent: '#3a8c52' },
  { slug: 'world-01', name: 'Ashfall',  accent: '#c46428' },
  { slug: 'world-02', name: 'Luminara', accent: '#7c5cc4' },
  { slug: 'world-04', name: 'Helios',   accent: '#2872c4' },
];
const worlds = (() => {
  const sec = $('#worlds'), stage = $('#w-stage'), dip = $('#w-dip'), btn = $('#w-play');
  const vids = [$('#w-vid-a'), $('#w-vid-b')];
  const slotWorld = [-1, -1], slotSrc = ['', ''];
  const poster = $('#w-poster-0');
  const nameEl = $('#w-name'), curEl = $('#w-cur'), idxWrap = $('#w-index'), progWrap = $('#w-progress');
  const conn = navigator.connection || {};
  const qs = new URLSearchParams(location.search);
  const RATE = clamp(+qs.get('worldrate') || 1, .25, 4);
  const usePortrait = () => isMob && innerWidth / innerHeight < .8;
  const srcOf = i => usePortrait() ? MEDIA.worlds.portrait(WORLDS[i].slug) : MEDIA.worlds.full(WORLDS[i].slug);
  const posterOf = i => usePortrait() ? MEDIA.worlds.posterPortrait(WORLDS[i].slug) : MEDIA.worlds.poster(WORLDS[i].slug);
  let want = 0, top = -1, proven = false, inView = false, started = false, token = 0;
  let blocked = false, userStarted = false, preloadTimer = 0;
  const err = new Map(); // world → failure time
  const fellBack = new Set(); // worlds whose derivative failed and now use the R2 master
  const log = [];

  vids.forEach(v => {
    v.muted = true; v.defaultMuted = true; v.playsInline = true; v.loop = true;
    v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('webkit-playsinline', '');
    v.defaultPlaybackRate = RATE;
    v.addEventListener('loadedmetadata', () => { v.playbackRate = RATE; });
    v.stats = { waits: 0, stalls: 0 };
    v.addEventListener('waiting', () => v.stats.waits++);
    v.addEventListener('stalled', () => v.stats.stalls++);
  });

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
  poster.src = posterOf(0); poster.dataset.w = 0; poster.alt = `${WORLDS[0].name} — Unreal Engine 5 environment`;
  sec.style.setProperty('--accent', WORLDS[0].accent);

  // posters for all five, fetched once on approach: each is its video's first frame, except
  // Luminara (night scene, near-black for its first 4 s), which uses frame 53 so no still is black
  const posterCache = new Map();
  function prefetchPosters() {
    WORLDS.forEach((_, i) => { const u = posterOf(i); if (posterCache.has(u)) return; const im = new Image(); im.decoding = 'async'; im.src = u; posterCache.set(u, im.decode ? im.decode().catch(() => {}) : Promise.resolve()); });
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

  function setSrc(slot, i) {
    const v = vids[slot];
    const src = fellBack.has(i) ? MEDIA.worlds.master(WORLDS[i].slug) : srcOf(i);
    if (slotSrc[slot] !== src) {
      v.classList.remove('sel', 'top'); v.pause();
      v.preload = 'auto'; v.src = src; slotWorld[slot] = i; slotSrc[slot] = src;
      v.onerror = () => {
        if (slotWorld[slot] !== i) return;
        if (!fellBack.has(i) && src !== MEDIA.worlds.master(WORLDS[i].slug)) { fellBack.add(i); slotSrc[slot] = ''; if (want === i) go(i, true); return; }
        err.set(i, Date.now()); slotWorld[slot] = -1; slotSrc[slot] = '';
      };
    }
    return v;
  }

  // Resolves 'ok' once v's currentTime has advanced and two distinct frames were presented
  // while playing; 'blocked' if play() is refused (autoplay policy, Low Power Mode);
  // 'error'; 'timeout'; 'stale' when a later selection took over.
  function playAndProve(v, my, ms = 9000) {
    return new Promise(res => {
      let done = false, frames = 0, last = -1, t0 = -1;
      const fin = r => { if (done) return; done = true; res(r); };
      const check = () => {
        if (my !== token) return fin('stale');
        if (t0 < 0 && v.readyState >= 2) t0 = v.currentTime;
        if (frames >= 2 && t0 >= 0 && Math.abs(v.currentTime - t0) > .05 && !v.paused) fin('ok');
      };
      if (typeof v.requestVideoFrameCallback === 'function') {
        const step = (_, m) => { if (done) return; if (m.mediaTime !== last) { last = m.mediaTime; frames++; } check(); if (!done) v.requestVideoFrameCallback(step); };
        v.requestVideoFrameCallback(step);
      } else {
        const tu = () => { if (done) return v.removeEventListener('timeupdate', tu); frames++; check(); };
        v.addEventListener('timeupdate', tu);
      }
      v.addEventListener('error', () => fin('error'), { once: true });
      setTimeout(() => fin(my !== token ? 'stale' : 'timeout'), ms);
      const p = v.play();
      if (p && p.catch) p.catch(e => { if (e && e.name === 'NotAllowedError') fin('blocked'); });
    });
  }

  function showPoster(i) {
    if (poster.dataset.w !== String(i) || poster.dataset.src !== posterOf(i)) {
      poster.dataset.w = i; poster.dataset.src = posterOf(i);
      poster.alt = `${WORLDS[i].name} — Unreal Engine 5 environment`; poster.src = posterOf(i);
    }
    poster.classList.add('on');
    const d = posterCache.get(posterOf(i)) || (poster.decode ? poster.decode().catch(() => {}) : Promise.resolve());
    return Promise.race([d, wait(700)]);
  }

  function go(i, force) {
    i = (i + WORLDS.length) % WORLDS.length;
    if (i === want && started && !force) return;
    want = i; animateUI(i); started = true;
    show(i);
  }

  // One switch. Everything that touches playback starts synchronously, so a click, key or
  // swipe still counts as the user gesture that play() may need.
  async function show(i) {
    const my = ++token, t0 = performance.now();
    const entry = { to: WORLDS[i].name, t: Math.round(t0) };
    log.unshift(entry); log.length = Math.min(log.length, 10);
    clearTimeout(preloadTimer);
    const first = top < 0;
    if (err.has(i) && Date.now() - err.get(i) < 20000) {
      // failed recently: its poster only, retried after 20 s or when the connection returns
      if (!first) await fade(1, .25, 'power2.in'); if (my !== token) return;
      vids.forEach(v => { v.classList.remove('sel', 'top'); v.pause(); }); top = -1; proven = false;
      await showPoster(i); if (my !== token) return;
      fade(0, .5, 'power2.out'); entry.result = 'poster (media failed)'; return;
    }
    err.delete(i);
    // reuse the slot already holding this world, else the one not on screen
    const slot = slotWorld[0] === i && slotSrc[0] ? 0 : slotWorld[1] === i && slotSrc[1] ? 1 : top === 0 ? 1 : 0;
    const v = setSrc(slot, i);
    v.classList.add('sel'); // visible to the browser (beneath the layer on screen), so it may autoplay
    const autoplay = inView && !document.hidden && !(reduce && !userStarted);
    const proof = autoplay ? playAndProve(v, my) : null;
    if (!first) await fade(1, .25, 'power2.in');
    if (my !== token) return;
    entry.dipMs = Math.round(performance.now() - t0);
    // under the dip: the old world's video stops, this world's first frame goes on top
    vids.forEach((x, k) => { if (k !== slot) { x.classList.remove('sel', 'top'); x.pause(); } });
    top = slot; proven = false; v.classList.add('top');
    await showPoster(i);
    if (my !== token) return;
    if (!proof) {
      fade(0, .5, 'power2.out');
      entry.result = reduce && !userStarted ? 'poster (reduced motion)' : 'poster (off screen)';
      if (reduce && !userStarted) btn.hidden = false;
      return;
    }
    // lift straight onto the video if it is already moving, else onto its first frame
    const r = await Promise.race([proof, wait(first ? 900 : 300).then(() => 'late')]);
    if (my !== token) return;
    if (r === 'ok') reveal(slot, entry, t0);
    fade(0, .5, 'power2.out');
    const final = r === 'late' ? await proof : r;
    if (my !== token) return;
    settle(final, slot, entry, t0, my);
  }

  function settle(r, slot, entry, t0, my) {
    if (r === 'ok') { reveal(slot, entry, t0); schedulePreload(); return; }
    entry.result = r;
    if (r === 'blocked') {
      // refused, yet running anyway: prove it like any other start (not paused ≠ playing)
      if (!vids[slot].paused) { playAndProve(vids[slot], my).then(r2 => { if (my === token && r2 !== 'stale' && r2 !== 'blocked') settle(r2, slot, entry, t0, my); }); return; }
      blocked = true; btn.hidden = false; return;
    }
    if (r === 'error') return; // onerror has switched to the master or recorded the failure
    if (r === 'timeout' && inView && !document.hidden) {
      // slow network: the poster stays (it is this world's first frame); keep waiting for motion
      playAndProve(vids[slot], my, 20000).then(r2 => { if (my === token && r2 !== 'stale') settle(r2 === 'timeout' ? 'timeout (2)' : r2, slot, entry, t0, my); });
    }
  }

  function reveal(slot, entry, t0) {
    if (slot !== top || proven) return;
    proven = true; blocked = false; btn.hidden = true;
    poster.classList.remove('on');
    entry.result = 'playing'; entry.playingMs = Math.round(performance.now() - t0);
  }

  btn.addEventListener('click', () => {
    userStarted = true; blocked = false; btn.hidden = true;
    if (top < 0) return go(want, true);
    const my = token, slot = top;
    playAndProve(vids[slot], my).then(r => { if (my === token) settle(r, slot, log[0] || {}, performance.now(), my); });
  });

  // next world: once the current one has played a while (desktop) or is fully buffered (phones)
  function schedulePreload() {
    clearTimeout(preloadTimer);
    if (conn.saveData || /(^|-)2g$/.test(conn.effectiveType || '')) return;
    const n = (want + 1) % WORLDS.length, t0 = performance.now();
    const check = () => {
      if (!inView || top < 0 || !proven) return;
      const v = vids[top], b = v.buffered, full = v.duration && b.length && b.end(b.length - 1) >= v.duration - .5;
      const slot = 1 - top;
      if (slotWorld[slot] === n && slotSrc[slot]) return;
      if (full || (!isMob && performance.now() - t0 > 4000)) { setSrc(slot, n); vids[slot].load(); return; }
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
    if (!reduce && !isTouch) {
      px = lerp(px, tx, .045); py = lerp(py, ty, .045);
      stage.style.transform = `perspective(1400px) translate3d(${(-px * 14).toFixed(2)}px,${(-py * 9).toFixed(2)}px,0) rotateY(${(px * 1.2).toFixed(3)}deg) rotateX(${(-py * .8).toFixed(3)}deg)`;
    }
    const v = top >= 0 && proven && slotWorld[top] === want ? vids[top] : null, d = v ? v.duration : 0;
    progBars.forEach((b, k) => { b.style.transform = `scaleX(${k === want && d ? (v.currentTime / d).toFixed(4) : k < want ? 1 : 0})`; });
  }

  // resume in place (no dip) when the selected world is loaded but paused; else run a switch
  function resume() {
    if (!inView || document.hidden || (reduce && !userStarted)) return;
    if (!started) return go(0);
    if (top < 0 || slotWorld[top] !== want || !slotSrc[top]) return go(want, true);
    const v = vids[top];
    if (!v.paused && proven) return;
    const my = token, slot = top;
    playAndProve(v, my).then(r => { if (my === token && r !== 'stale') settle(r, slot, log[0] || {}, performance.now(), my); });
  }
  // something else paused it (the system, the skip buttons, a stall): pick it up again
  setInterval(() => { if (!blocked && top >= 0 && vids[top].paused) resume(); }, 1500);

  new IntersectionObserver(([e]) => {
    if (e.isIntersecting) { prefetchPosters(); if (!started) go(0); }
  }, { rootMargin: '60% 0px 60% 0px' }).observe(sec);
  new IntersectionObserver(([e]) => {
    inView = e.isIntersecting;
    if (inView) {
      if (!raf) raf = requestAnimationFrame(frame);
      resume();
    } else { cancelAnimationFrame(raf); raf = 0; vids.forEach(x => x.pause()); clearTimeout(preloadTimer); }
  }, { threshold: 0.05 }).observe(sec);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) vids.forEach(x => x.pause());
    else resume();
  });
  addEventListener('pageshow', e => { if (e.persisted) resume(); });
  addEventListener('online', () => { err.clear(); if (inView && started) go(want, true); });
  // rotating a phone switches between the portrait crop and the full frame
  let rt = 0;
  addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => {
    if (!isMob || top < 0 || fellBack.has(want) || slotSrc[top] === srcOf(want)) return;
    slotSrc[top] = ''; if (started) go(want, true);
  }, 300); });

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

  return {
    go, pause: () => vids.forEach(x => x.pause()),
    state: () => {
      const v = top >= 0 ? vids[top] : null;
      return { cur: want, top, proven, blocked, rate: RATE, slotWorld: [...slotWorld], src: v ? slotSrc[top].split('/').pop() : '', t: v ? +v.currentTime.toFixed(2) : 0, paused: v ? v.paused : true, poster: poster.classList.contains('on'), err: [...err.keys()], fellBack: [...fellBack], waits: v ? v.stats.waits : 0, stalls: v ? v.stats.stalls : 0, log: log.slice() };
    },
  };
})();
window.__site.worlds = worlds;
