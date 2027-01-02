#!/usr/bin/env python3
"""Build jatin-portfolio-final-v3.3.2.html from v3.3.1.

v3.3.2 changes only (phones and tablets; the desktop Opening is untouched):
  - Opening on touch devices is scrubbed by the scroll, forwards and backwards, from a
    240-frame sequence drawn to a canvas (tools/v332/opening-frames.js). It no longer plays
    by itself. If no frame can be shown, the still stays and a tap plays the film.
  - Phone Opening text block is more compact (smaller type and spacing, lower position),
    so more of the artwork is visible. Desktop typography is unchanged.
Everything else is v3.3.1 as approved. v3.3.1 and older files stay untouched for rollback.
Every change is an exact-string replacement that must match once; the build fails otherwise.
"""
import pathlib, sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
SRC = ROOT / 'jatin-portfolio-final-v3.3.1.html'
OUT = ROOT / 'jatin-portfolio-final-v3.3.2.html'
HERE = pathlib.Path(__file__).resolve().parent
s = SRC.read_text()


def rep(old, new, count=1):
    global s
    n = s.count(old)
    if n != count:
        sys.exit(f'expected {count} match(es), found {n}: {old[:90]!r}')
    s = s.replace(old, new)


# ── Opening: touch devices scrub frames instead of playing the film ──
rep("const MODE = reduce ? 'still' : (isMob || isTouch) ? 'play' : 'scrub';",
    "const MODE = reduce ? 'still' : (isMob || isTouch) ? 'frames' : 'scrub'; // v3.3.2: touch scrubs frames")
# no film is requested in frames mode (the frame controller owns the picture)
rep("  if (MODE === 'still') {\n    video.removeAttribute('src'); video.hidden = true;",
    "  if (MODE === 'still' || MODE === 'frames') {\n    video.removeAttribute('src'); video.hidden = true;")
rep('''    <video id="seq1-video" muted playsinline disablepictureinpicture
      aria-label="Cinematic environment sequence built in Unreal Engine 5"></video>''',
    '''    <video id="seq1-video" muted playsinline disablepictureinpicture
      aria-label="Cinematic environment sequence built in Unreal Engine 5"></video>
    <canvas id="seq1-canvas" width="608" height="1080" aria-hidden="true"></canvas>''')
rep("window.__site.opening = opening;",
    "window.__site.opening = opening;\n\n" + (HERE / 'opening-frames.js').read_text().rstrip())
# the canvas takes the same scale as the still and the video
rep("  const seq1Still=document.getElementById('seq1-still');",
    "  const seq1Still=document.getElementById('seq1-still');\n  const seq1Canvas=document.getElementById('seq1-canvas')||{style:{}};")
rep("seq1Video.style.transform=seq1Still.style.transform=!isMob",
    "seq1Video.style.transform=seq1Still.style.transform=seq1Canvas.style.transform=!isMob")

# ── CSS: the canvas layer, and the compact phone Opening ──
CSS = '''
/* v3.3.2: Opening frames on touch devices (below the still until the first frame is drawn) */
#seq1-canvas{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:1;pointer-events:none;will-change:transform;display:none;background:var(--bg)}
.op-frames #seq1-canvas{display:block}
/* v3.3.2: phone Opening text, artwork first: smaller type, tighter rhythm, lower on the screen */
@media(max-width:700px){
  #seq1-identity{gap:.8rem;bottom:calc(4.75rem + env(safe-area-inset-bottom,0px))}
  #seq1-identity::before{height:48vh;bottom:-8vh}
  .seq1-tag{font-size:.64rem;letter-spacing:.2em;margin-bottom:.5rem}
  .seq1-name{font-size:clamp(2.55rem,11.6vw,3.1rem);line-height:.9}
  .seq1-role{font-size:1rem;line-height:1.34;margin-top:.55rem;max-width:none}
  .seq1-aside{padding-top:.55rem;gap:.6rem}
  .seq1-aside b{font-size:2.05rem}
  .seq1-aside span{font-size:.95rem}
  #seq1-hint{bottom:1.05rem;gap:.45rem}
  #seq1-hint .hint-line{height:22px}
  @supports (height:100lvh){
    #seq1-identity{bottom:calc(4.75rem + env(safe-area-inset-bottom,0px) + var(--bar))}
    #seq1-hint{bottom:calc(1.05rem + var(--bar))}
  }
}
'''
rep('</style>', CSS + '</style>')

rep('<html lang="en" data-build="v3.3.1">', '<html lang="en" data-build="v3.3.2">')

OUT.write_text(s)
print('wrote', OUT, len(s))
