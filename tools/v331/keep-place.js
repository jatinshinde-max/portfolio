// ── keep the visitor's place when a phone or tablet rotates (v3.3.1) ──
// Pinned sections change height with the viewport, so the same scroll offset lands in a
// different section after a rotation. Remember the chapter under the middle of the screen and
// how far through it, and return there once ScrollTrigger has re-measured the page.
// Only a real portrait/landscape flip triggers it (not the phone's address bar resizing).
const keepPlace = (() => {
  const secs = $$('[data-chapter]');
  const box = el => { const p = el.parentElement; const t = p && p.classList.contains('pin-spacer') ? p : el; const r = t.getBoundingClientRect(); return { top: r.top + scrollY, h: r.height }; };
  let anchor = null, land = innerWidth > innerHeight, frozen = false, last = null, tk = false;
  const capture = () => {
    if (frozen) return;
    const mid = scrollY + innerHeight / 2;
    anchor = null;
    for (const s of secs) { const b = box(s); if (mid >= b.top && mid < b.top + b.h) { anchor = { s, f: (mid - b.top) / Math.max(1, b.h) }; return; } }
  };
  addEventListener('scroll', () => { if (!tk) { tk = true; requestAnimationFrame(() => { tk = false; capture(); }); } }, { passive: true });
  capture();
  const restore = () => {
    if (!anchor) return;
    const b = box(anchor.s);
    const y = Math.max(0, Math.round(b.top + anchor.f * b.h - innerHeight / 2));
    if (Math.abs(scrollY - y) > 2) scrollTo({ top: y, behavior: 'instant' });
    last = { id: anchor.s.id || anchor.s.dataset.chapter, f: +anchor.f.toFixed(3), y };
  };
  let timers = [], onRefresh = null;
  const release = () => { timers.forEach(clearTimeout); timers = []; if (onRefresh && hasST) ScrollTrigger.removeEventListener('refresh', onRefresh); onRefresh = null; frozen = false; capture(); };
  const flip = () => {
    const l = innerWidth > innerHeight; if (l === land) return; land = l;
    if (frozen) release(); // a second rotation: start again from the place kept so far
    frozen = true; // keep the place captured before the rotation
    // ScrollTrigger re-measures the pinned sections in the same resize event (its listener runs
    // first), so the new layout is ready on the next frame; return to the place then, and again
    // after any later refresh (fonts, media) within a short window, then resume tracking
    let idle = 0;
    const again = () => requestAnimationFrame(() => { restore(); clearTimeout(idle); idle = setTimeout(release, 700); timers.push(idle); });
    onRefresh = again;
    if (hasST) ScrollTrigger.addEventListener('refresh', onRefresh);
    again();
    timers.push(setTimeout(() => { restore(); release(); }, 2500));
  };
  // the visitor takes over: stop restoring at once
  ['touchstart', 'wheel', 'keydown'].forEach(n => addEventListener(n, () => { if (frozen) release(); }, { passive: true }));
  addEventListener('resize', flip);
  addEventListener('orientationchange', () => setTimeout(flip, 60));
  return { state: () => ({ anchor: anchor && { id: anchor.s.id || anchor.s.dataset.chapter, f: +anchor.f.toFixed(3) }, last, land, frozen }) };
})();
window.__site.keepPlace = keepPlace;

