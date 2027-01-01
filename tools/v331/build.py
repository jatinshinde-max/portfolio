#!/usr/bin/env python3
"""Build jatin-portfolio-final-v3.3.1.html from v3.3.

v3.3.1 changes only:
  - Commercial CGI: 911 Commercial plays a web encode (1080 on desktop, 720 on phones) instead of
    the 113 MB original; Pepsi, Chocolate Bar, Facewash and Shoe play re-encodes with 1–2 second
    keyframes (their originals, with a keyframe every ~6 s, stall in WebKit). All fall back to the
    untouched R2 originals if the web file fails.
  - Downloads: a World switched away from stops downloading; the phone Opening stops downloading
    off screen, and no longer counts as visible when only its bottom edge touches the screen.
  - Phones and tablets keep the visitor's place across a rotation.
  - Phones: World navigation labels get a slightly stronger local band and a higher resting
    opacity, so the inactive labels read over bright sky.
Everything else is v3.3 as approved. v3.3 and older files stay untouched for rollback.
Every change is an exact-string replacement that must match once; the build fails otherwise.
"""
import os, pathlib, sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
SRC = ROOT / 'jatin-portfolio-final-v3.3.html'
OUT = ROOT / 'jatin-portfolio-final-v3.3.1.html'
s = SRC.read_text()

# commit that holds assets/media/v331 (jsDelivr serves a pinned commit of the public repository)
FILM_COMMIT = os.environ.get('FILM_COMMIT', 'fe1171ac5dea9e7096038351e5c0b257d79fdf0e')
FILM_BASE = os.environ.get('FILM_BASE', f'https://cdn.jsdelivr.net/gh/jatinshinde-max/portfolio@{FILM_COMMIT}/assets/media/v331')


def rep(old, new, count=1):
    global s
    n = s.count(old)
    if n != count:
        sys.exit(f'expected {count} match(es), found {n}: {old[:90]!r}')
    s = s.replace(old, new)


# ── Commercial CGI: web versions for Pepsi and 911, R2 originals as fallback ──
for key, web in [('chocolate-bar', 'chocolate-bar-web.mp4'), ('facewash', 'facewash-web.mp4'), ('shoe', 'shoe-web.mp4')]:
    rep(f"  {{ src: 'gallery/ads/{key}.mp4', title:", f"  {{ src: 'gallery/ads/{key}.mp4', web: '{web}', title:")
rep("  { src: 'gallery/ads/pepsi.mp4', title: 'Pepsi',",
    "  { src: 'gallery/ads/pepsi.mp4', web: 'pepsi-1080.mp4', title: 'Pepsi',")
rep("  { src: 'gallery/ads/911%20Commercial.mp4', title: '911 Commercial',",
    "  { src: 'gallery/ads/911%20Commercial.mp4', web: '911-commercial-1080.mp4', mob: '911-commercial-720.mp4', title: '911 Commercial',")
rep("const commercial = (() => {\n",
    f"const FILM_BASE = '{FILM_BASE}';\n"
    "// web version where one exists (720 on phones when there is one); the R2 original is the fallback\n"
    "const filmSrc = f => f.mob && (isMob || isTouch) ? `${FILM_BASE}/${f.mob}` : f.web ? `${FILM_BASE}/${f.web}` : `${CDN}/${f.src}`;\n"
    "const commercial = (() => {\n")
rep("  const items = FILMS.map(f => ({ type: 'video', src: `${CDN}/${f.src}`, title: f.title, w: f.w, h: f.h, audio: f.audio, dur: f.dur }));",
    "  const items = FILMS.map(f => ({ type: 'video', src: filmSrc(f), fallback: f.web ? `${CDN}/${f.src}` : '', title: f.title, w: f.w, h: f.h, audio: f.audio, dur: f.dur }));")
rep("    o.loaded = true; o.v.preload = preload; o.v.src = `${CDN}/${o.f.src}#t=0.1`;",
    "    o.loaded = true; o.v.preload = preload; o.v.src = `${filmSrc(o.f)}#t=0.1`;\n"
    "    if (o.f.web) o.v.addEventListener('error', () => { const fb = `${CDN}/${o.f.src}#t=0.1`; if (o.v.src !== fb) { o.v.src = fb; if (o.b.classList.contains('focus') && !paused) o.v.play().catch(() => {}); } }, { once: true });")
# viewer: same fallback
rep("      v.src = it.src;\n      v.addEventListener('waiting', () => buf.classList.add('on'));",
    "      v.src = it.src;\n"
    "      if (it.fallback) v.addEventListener('error', () => { if (media === v && v.src !== it.fallback) { v.src = it.fallback; v.play().catch(() => {}); } }, { once: true });\n"
    "      v.addEventListener('waiting', () => buf.classList.add('on'));")

# ── Competing downloads on phones (measured at 5 Mb/s: qa/v33/competing.cjs) ──
# 1. A World that has been switched away from kept downloading (1.5 MB in 6 s while the next
#    World played); release its file once it is dropped. The preload of the next World is unchanged.
rep("""  function dropOthers(slot) {
    vids.forEach((x, k) => { if (k !== slot) { x.classList.remove('sel', 'top'); x.pause(); } });
  }""", """  function dropOthers(slot) {
    vids.forEach((x, k) => { if (k !== slot) { x.classList.remove('sel', 'top'); x.pause(); release(k); } });
  }
  // stop a dropped layer's download (v3.3.1): it no longer competes with the World on screen
  function release(k) {
    if (!slotSrc[k]) return;
    const x = vids[k]; x.onerror = null; slotSrc[k] = ''; slotWorld[k] = -1;
    x.removeAttribute('src'); x.load();
  }""")
# 2. The phone Opening kept downloading after the visitor scrolled past it. Off screen and not
#    yet fully buffered, it now stops; back on screen it restarts through the same path as a
#    rotation (the still covers it until frames advance).
rep("""    video.addEventListener('error', () => {
      S.error = video.error ? 'code ' + video.error.code : 'error';""", """    video.addEventListener('error', () => {
      if (S.parked) return;
      S.error = video.error ? 'code ' + video.error.code : 'error';""")
# the Opening's box ends exactly at the top edge when the Worlds reach the top of the screen; a
# zero-area edge counted as visible, so it kept playing off screen. Visible now means some area.
rep("  }, { threshold: 0 }).observe(wrap);", "  }, { threshold: [0, .01] }).observe(wrap);")
rep("""    S.inView = e.isIntersecting;
    if (MODE !== 'play') return;
    if (S.inView) tryPlay(); else if (!video.paused) video.pause();""", """    S.inView = e.isIntersecting && e.intersectionRatio > 0;
    if (MODE !== 'play') return;
    if (S.inView) {
      if (S.parked) { S.parked = false; showStill(); setSrc(S.src); }
      tryPlay();
    } else {
      if (!video.paused) video.pause();
      const b = video.buffered, full = video.duration && b.length && b.end(b.length - 1) >= video.duration - .5;
      if (!full && S.src) { S.parked = true; video.removeAttribute('src'); video.load(); }
    }""")
rep("state: () => ({ mode: S.mode, src: S.src.split('/').pop(), proven: S.proven,", "state: () => ({ mode: S.mode, src: S.src.split('/').pop(), parked: !!S.parked, proven: S.proven,")

# ── Phones: World navigation label legibility (same type, size and place) ──
rep('#w-index::before{inset:calc(-1 * (var(--hud-h) + 1rem)) calc(-1 * var(--g)) -2.75rem;background:linear-gradient(180deg,rgba(6,5,12,0),rgba(6,5,12,.5) 34%,rgba(6,5,12,.55) 62%,rgba(6,5,12,.3) 82%,rgba(6,5,12,0))}',
    '#w-index::before{inset:calc(-1 * (var(--hud-h) + 1rem)) calc(-1 * var(--g)) -3.25rem;background:linear-gradient(180deg,rgba(6,5,12,0),rgba(6,5,12,.58) 30%,rgba(6,5,12,.7) 50%,rgba(6,5,12,.7) 68%,rgba(6,5,12,.36) 86%,rgba(6,5,12,0))}'
    '.w-btn{opacity:.88;text-shadow:0 0 10px rgba(6,5,12,.85),0 0 3px rgba(6,5,12,.75),0 1px 2px rgba(6,5,12,.6)}')

# ── Phones and tablets: keep the visitor's place across a rotation ──
rep("window.__site.ready = true;\n</script>", (pathlib.Path(__file__).resolve().parent / 'keep-place.js').read_text() + "window.__site.ready = true;\n</script>")

# ── version marker ──
# Phones: the strip observer's root is the strip itself, so at load film 0 counts as visible inside it
# although Commercial is far below. Act only while the section is on screen (it focuses film 0 on arrival).
rep("es.forEach(e => { if (e.isIntersecting && e.intersectionRatio > .6) setFocus(films.findIndex(o => o.b === e.target)); });",
    "es.forEach(e => { if (inView && e.isIntersecting && e.intersectionRatio > .6) setFocus(films.findIndex(o => o.b === e.target)); });")
rep('<html lang="en" data-build="v3.3">', '<html lang="en" data-build="v3.3.1">')

OUT.write_text(s)
print('wrote', OUT, len(s))
for bad in ['jatin-shinde-cv.pdf', 'UK_CV', 'Premium']:
    if bad in s:
        sys.exit('leftover: ' + bad)
