#!/usr/bin/env python3
"""Build jatin-portfolio-final-v3.1.html from the approved v3 file.

v3 stays untouched as the rollback. Every change is an exact-string replacement that
must match once; the build fails loudly otherwise.
"""
import pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
HERE = pathlib.Path(__file__).resolve().parent
SRC = ROOT / 'jatin-portfolio-final-v3.html'
OUT = ROOT / 'jatin-portfolio-final-v3.1.html'
s = SRC.read_text()


def rep(old, new, count=1):
    global s
    n = s.count(old)
    if n != count:
        sys.exit(f'expected {count} match(es), found {n}: {old[:90]!r}')
    s = s.replace(old, new)


def cut(start, end):
    """Return (before, block, after) where block runs from start up to (not incl.) end."""
    a = s.index(start)
    b = s.index(end, a)
    return s[:a], s[a:b], s[b:]


def swap(start, end, new):
    global s
    a, _, b = cut(start, end)
    s = a + new + b


frag = lambda n: (HERE / n).read_text()

# ── media manifest: moved to the top of the module (the Opening needs it first) ──
before, manifest, after = cut('// ── MEDIA MANIFEST', '// ── TABS — WAI-ARIA tablist')
s = before + after
manifest = manifest.replace("  cv: '/cv/jatin-shinde-cv.pdf',\n};", """  cv: '/cv/jatin-shinde-cv.pdf',
  // v3.1 web derivatives (qa/v31/media.md). Same frames and composition as the R2 masters.
  opening: {
    master: r2('environment-sequence-01/Sequence1.mp4'),
    desktop: { url: '/assets/media/opening-1080.mp4', poster: '/assets/media/opening-poster.webp' },
    landscape: { url: '/assets/media/opening-720.mp4', poster: '/assets/media/opening-poster.webp' },
    portrait: { url: '/assets/media/opening-portrait.mp4', poster: '/assets/media/opening-poster-portrait.webp' },
  },
  worlds: {
    full: slug => `${CDN}/world-previews/${slug}-preview.mp4`,
    portrait: slug => `/assets/media/${slug}-portrait.mp4`,
  },
};""")
rep("addEventListener('error', e => window.__site.errors.push(String(e.message || e)));\n",
    "addEventListener('error', e => window.__site.errors.push(String(e.message || e)));\n\n" + manifest)

# ── 00 Opening ──
rep('''    <video id="seq1-video" preload="auto" muted playsinline
      src="https://pub-88341f47988743aba3154d2af5c6327e.r2.dev/environment-sequence-01/Sequence1.mp4"
      aria-label''', '''    <video id="seq1-video" muted playsinline disablepictureinpicture
      aria-label''')
rep('<!-- A. SEQUENCE 1 — preserved scroll-scrubbed opening -->', '<!-- A. OPENING — scroll-scrubbed on desktop, buffered playback on phones (v3.1) -->')
swap('// ── SEQUENCE 1 SCRUB (preserved verbatim) ────', '// ── WORLDS — direct video, clean cuts ────────', frag('opening.js') + '\n')
# loader hands over to the Opening once its curtain has gone
rep(".add(() => { lEl.style.display = 'none'; })", ".add(() => { lEl.style.display = 'none'; window.__site.opening && window.__site.opening.onLoaderDone(); })")
rep("    } else { lEl.style.display = 'none'; }\n  }", "    } else { lEl.style.display = 'none'; setTimeout(() => window.__site.opening && window.__site.opening.onLoaderDone(), 0); }\n  }")

# ── 01 Worlds ──
rep('<h2 id="w-name" aria-label="Ashfall">Ashfall</h2>', '<h2 id="w-name" aria-label="Aurum">Aurum</h2>')
swap('// ── WORLDS — direct video, clean cuts ────────', '// ── BEFORE / AFTER — queued, decode-gated group transitions ──', frag('worlds.js'))

# ── 02 / 03 skip buttons ──
rep('''      <div id="ba-foot">
        <div id="ba-progress" aria-hidden="true"><span class="on"></span><span></span><span></span><span></span></div>
        <div id="ba-hint">Scroll to advance sets</div>
      </div>''', '''      <div id="ba-foot">
        <div id="ba-progress" aria-hidden="true"><span class="on"></span><span></span><span></span><span></span></div>
        <div class="ba-foot-r"><div id="ba-hint">Scroll to advance sets</div><button class="skip-ch" data-skip="#commercial" data-cursor="hover">Skip to Commercial CGI <i aria-hidden="true">↓</i></button></div>
      </div>''')
rep('''        <span class="lbl" style="color:var(--ink-mute)">Scroll to advance · Select to screen</span>
      </div>''', '''        <span class="lbl" style="color:var(--ink-mute)">Scroll to advance · Select to screen</span>
        <button class="skip-ch" data-skip="#comfy" data-cursor="hover">Skip to ComfyUI <i aria-hidden="true">↓</i></button>
      </div>''')

# ── 04 ComfyUI: Pixal3D / Trellis2 first (default), MiniMax second, InfiniteTalk third ──
rep('''    <button class="lab-tab" role="tab" id="lab-t0" aria-controls="lab-p0" aria-selected="true" tabindex="0" data-cursor="hover"><span class="n">01 · Video</span><span class="t">Wan InfiniteTalk</span><span class="m">Speech-driven characters</span></button>
    <button class="lab-tab" role="tab" id="lab-t1" aria-controls="lab-p1" aria-selected="false" tabindex="-1" data-cursor="hover"><span class="n">02 · 3D</span><span class="t">Pixal3D / Trellis2</span><span class="m">Image to 3D asset</span></button>
    <button class="lab-tab" role="tab" id="lab-t2" aria-controls="lab-p2" aria-selected="false" tabindex="-1" data-cursor="hover"><span class="n">03 · Film</span><span class="t">MiniMax H3 Long Video</span><span class="m">Long-form narrative</span></button>''',
    '''    <button class="lab-tab" role="tab" id="lab-t0" aria-controls="lab-p0" aria-selected="true" tabindex="0" data-cursor="hover"><span class="n">01 · 3D</span><span class="t">Pixal3D / Trellis2</span><span class="m">Image to 3D asset</span></button>
    <button class="lab-tab" role="tab" id="lab-t1" aria-controls="lab-p1" aria-selected="false" tabindex="-1" data-cursor="hover"><span class="n">02 · Film</span><span class="t">MiniMax H3 Long Video</span><span class="m">Long-form narrative</span></button>
    <button class="lab-tab" role="tab" id="lab-t2" aria-controls="lab-p2" aria-selected="false" tabindex="-1" data-cursor="hover"><span class="n">03 · Video</span><span class="t">Wan InfiniteTalk</span><span class="m">Speech-driven characters</span></button>''')
_, it, rest = cut('    <!-- 01 InfiniteTalk -->', '    <!-- 02 Trellis / Salamander -->')
_, tr, _ = cut('    <!-- 02 Trellis / Salamander -->', '    <!-- 03 MiniMax -->')
_, mm, _ = cut('    <!-- 03 MiniMax -->', '  </div>\n\n  <div class="caps">')


def sub1(txt, old, new):
    assert txt.count(old) == 1, (old, txt[:60])
    return txt.replace(old, new)


tr = sub1(tr, '<!-- 02 Trellis / Salamander -->', '<!-- 01 Pixal3D / Trellis2 · Salamander (default) -->')
tr = sub1(tr, 'id="lab-p1" aria-labelledby="lab-t1" tabindex="0" hidden>', 'id="lab-p0" aria-labelledby="lab-t0" tabindex="0" data-case="trellis">')
tr = sub1(tr, 'Case study 02 · Pixal3D / Trellis2', 'Case study 01 · Pixal3D / Trellis2')
tr = sub1(tr, 'Interactive 3D loads when opened', 'Interactive 3D loads when this section is on screen')
mm = sub1(mm, '<!-- 03 MiniMax -->', '<!-- 02 MiniMax -->')
mm = sub1(mm, 'id="lab-p2" aria-labelledby="lab-t2" tabindex="0" hidden>', 'id="lab-p1" aria-labelledby="lab-t1" tabindex="0" data-case="minimax" hidden>')
mm = sub1(mm, 'id="lab-v2"', 'id="lab-v1"')
mm = sub1(mm, 'data-v="lab-v2"', 'data-v="lab-v1"')
mm = sub1(mm, 'Case study 03 · MiniMax H3', 'Case study 02 · MiniMax H3')
it = sub1(it, '<!-- 01 InfiniteTalk -->', '<!-- 03 InfiniteTalk -->')
it = sub1(it, 'id="lab-p0" aria-labelledby="lab-t0" tabindex="0">', 'id="lab-p2" aria-labelledby="lab-t2" tabindex="0" data-case="infinitetalk" hidden>')
it = sub1(it, 'id="lab-v0"', 'id="lab-v2"')
it = sub1(it, 'data-v="lab-v0"', 'data-v="lab-v2"')
it = sub1(it, 'Case study 01 · Wan 2.1 InfiniteTalk', 'Case study 03 · Wan 2.1 InfiniteTalk')
swap('    <!-- 01 InfiniteTalk -->', '  </div>\n\n  <div class="caps">', tr + mm + it)

# graphs keyed by case, not by position
_, wf, _ = cut('const WF = [', "const OUT_LABEL = [")
lines = [l for l in wf.splitlines() if l.startswith('  [[')]
assert len(lines) == 3
rep(wf, 'const WF = {\n  trellis: ' + lines[1].strip().rstrip(',') + ',\n  minimax: ' + lines[2].strip().rstrip(',') + ',\n  infinitetalk: ' + lines[0].strip().rstrip(',') + ',\n};\n')
rep("const OUT_LABEL = ['Output · talking-character video', 'Output · interactive GLB above', 'Output · 2 min 23 s short'];",
    "const OUT_LABEL = { trellis: 'Output · interactive GLB above', minimax: 'Output · 2 min 23 s short', infinitetalk: 'Output · talking-character video' };\n// tab order, by case key (the default selected tab is CASES[0])\nconst CASES = ['trellis', 'minimax', 'infinitetalk'];")
rep("    ol.innerHTML = '<span class=\"rail\" aria-hidden=\"true\"></span>' + WF[i].map(",
    "    const key = p.dataset.case;\n    ol.innerHTML = '<span class=\"rail\" aria-hidden=\"true\"></span>' + WF[key].map(")
rep("`<li class=\"out\"><span class=\"gi\">OUT</span><span class=\"gt\">${OUT_LABEL[i]}</span></li>`;", "`<li class=\"out\"><span class=\"gi\">OUT</span><span class=\"gt\">${OUT_LABEL[key]}</span></li>`;")
rep('''  const vids = [0, 2].map(i => {
    const v = $(`#lab-v${i}`), m = i === 0 ? MEDIA.infinitetalk : MEDIA.minimax, btn = $(`.lab-snd[data-v="lab-v${i}"]`);
    const S = { v, i, userPaused: false, ours: false };''', '''  const SAL = CASES.indexOf('trellis');
  const vids = ['minimax', 'infinitetalk'].map(key => {
    const i = CASES.indexOf(key), v = $(`#lab-v${i}`), m = MEDIA[key], btn = $(`.lab-snd[data-v="lab-v${i}"]`);
    const S = { v, i, key, userPaused: false, ours: false };''')
rep('''    if (active === 1 && inView) { sal.build(); sal.setVisible(true); } else sal.setVisible(false);
    if (active !== 1) sal.dispose();''', '''    if (active === SAL && inView) { sal.build(); sal.setVisible(true); } else sal.setVisible(false);
    if (active !== SAL) sal.dispose();''')
rep("return { state: () => ({ active, inView, videos:", "return { cases: CASES, state: () => ({ active, case: CASES[active], inView, videos:")

# ── 08 closing signature (Fin. removed) ──
rep('''  <div class="ct-fin">
    <div class="end-fin" aria-hidden="true">Fin.</div>
    <div class="ct-fin-r">
      <div class="end-sign">Jatin Shinde — CGI &amp; VFX Artist</div>
      <button class="btn" id="end-top" data-cursor="hover">Return to the beginning ↑</button>
    </div>
  </div>''', '''  <div class="ct-sign">
    <p class="sg-line"><span class="sg-name">Jatin Shinde</span><span class="sg-dash" aria-hidden="true"></span><span class="sr-only"> — </span><span class="sg-role">CGI &amp; VFX Artist</span></p>
    <button class="sg-top" id="end-top" data-cursor="hover">Return to the beginning <i aria-hidden="true">↑</i></button>
  </div>''')
rep('<!-- J. CONTACT + FIN -->', '<!-- J. CONTACT + CLOSING SIGNATURE -->')
_, fincss, _ = cut('.ct-fin{position:relative;', 'footer{background:#000;')
rep(fincss, frag('closing.css'))
rep('/* ── J. CONTACT + FIN (v3: one compact closing section, no 220vh credits) ── */', '/* ── J. CONTACT + CLOSING SIGNATURE (v3.1: "Fin." removed) ── */')
swap('// ── FIN — return to the beginning ────────────', "if (hasST) {\n  ScrollTrigger.refresh();", frag('nav.js'))

# chapter skip + HUD scrim CSS
rep('/* ── REDUCED MOTION ─────────────────────────── */', frag('skip.css') + '\n/* ── REDUCED MOTION ─────────────────────────── */')

# index overlay: jump with the same short veil instead of smooth-scrolling through every chapter
rep('''    const el = document.querySelector(a.getAttribute('href'));
    if (el) el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });''', '''    const el = document.querySelector(a.getAttribute('href'));
    if (el) setTimeout(() => window.__site.nav.jump(el), 120);''')

# ComfyUI visibility: a 20 % ratio of the tall panel stack is never reached on short
# landscape phones, so the lab never started there; use a viewport band instead
rep("  }, { threshold: .2 }).observe($('#comfy .lab-panels'));", "  }, { rootMargin: '-15% 0px' }).observe($('#comfy .lab-panels'));")

# version marker
rep('<html lang="en">', '<html lang="en" data-build="v3.1">')

OUT.write_text(s)
print('wrote', OUT, len(s))
for bad in ['Fin.</div>', 'end-fin', "{ slug: 'world-01', name: 'Ashfall',  accent: '#c46428', poster: 'frame_0002.webp' },\n  { slug: 'world-02', name: 'Luminara', accent: '#7c5cc4', poster: 'frame_0002.webp' },\n  { slug: 'world-03'", 'lastSwitch < 160']:
    if bad in s:
        sys.exit('leftover: ' + bad)
