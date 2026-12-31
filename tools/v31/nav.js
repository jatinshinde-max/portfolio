// ── NAVIGATION JUMPS (v3.1): chapter skips, Index links, return to the beginning ──
// One short veil, an instant jump, then ScrollTrigger is resynced. No smooth scroll
// through pinned chapters, so skipped films and images are neither played nor loaded.
const nav = (() => {
  const veil = document.createElement('div');
  veil.className = 'jump-veil'; veil.setAttribute('aria-hidden', 'true');
  document.body.appendChild(veil);
  let busy = false;
  const topOf = el => Math.max(0, Math.round(el.getBoundingClientRect().top + scrollY));
  function killSnap() {
    if (!hasST) return;
    ScrollTrigger.getAll().forEach(t => { const tw = t.getTween && t.getTween(true); if (tw) tw.kill(); });
  }
  function land(y) {
    killSnap();
    scrollTo({ top: y, behavior: 'auto' });
    // iOS can keep momentum from a flick; settle on the next frame as well
    requestAnimationFrame(() => { if (Math.abs(scrollY - y) > 2) scrollTo({ top: y, behavior: 'auto' }); if (hasST) ScrollTrigger.update(); });
  }
  function pauseMediaIn(root) { if (root) root.querySelectorAll('video').forEach(v => { if (!v.paused) v.pause(); }); }
  // target: element or 0 (top). focusEl receives focus afterwards (keyboard users land in place).
  function jump(target, focusEl) {
    if (busy) return; busy = true;
    const y = () => target === 0 ? 0 : topOf(target);
    const done = () => {
      busy = false;
      const f = focusEl || (target && target.querySelector && target.querySelector('h2'));
      if (f) { if (!f.hasAttribute('tabindex') && !/^(A|BUTTON)$/.test(f.tagName)) f.setAttribute('tabindex', '-1'); f.focus({ preventScroll: true }); }
    };
    if (!hasGSAP || reduce) { land(y()); done(); return; }
    gsap.killTweensOf(veil);
    gsap.timeline({ onComplete: done })
      .to(veil, { opacity: 1, duration: .2, ease: 'power1.in' })
      .add(() => land(y()))
      .to(veil, { opacity: 0, duration: .4, ease: 'power2.out', delay: .06 });
  }
  $$('[data-skip]').forEach(b => b.addEventListener('click', () => {
    const el = $(b.dataset.skip); if (!el) return;
    pauseMediaIn(b.closest('section'));
    jump(el);
  }));
  // return to the beginning: reset the Opening, land on the identity, focus the name mark
  $('#end-top').addEventListener('click', () => {
    pauseMediaIn($('#main'));
    window.__site.opening && window.__site.opening.reset();
    jump(0, $('.hud-mark'));
  });
  if (hasST && !reduce) gsap.from('.ct-sign > *', { opacity: 0, y: 18, duration: 1, stagger: .1, ease: EXPO, scrollTrigger: { trigger: '.ct-sign', start: 'top 94%', once: true } });

  // HUD scrim from chapter 04 on, so headings scrolling under the fixed HUD stay legible
  const comfy = $('#comfy'), body = document.body;
  let ticking = false;
  const sync = () => { ticking = false; body.classList.toggle('hud-scrim', comfy.getBoundingClientRect().top < 40); };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(sync); } }, { passive: true });
  sync();
  return { jump, get busy() { return busy; } };
})();
window.__site.nav = nav;

