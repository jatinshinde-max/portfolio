#!/usr/bin/env python3
"""Build jatin-portfolio-final-v3.2.html from v3.1 (commit 6af3b14).

v3.2 repairs the media regressions only; everything else is v3.1 as approved.
v3 and v3.1 stay untouched for rollback. Every change is an exact-string
replacement that must match once; the build fails loudly otherwise.
"""
import pathlib, sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
HERE = pathlib.Path(__file__).resolve().parent
SRC = ROOT / 'jatin-portfolio-final-v3.1.html'
OUT = ROOT / 'jatin-portfolio-final-v3.2.html'
s = SRC.read_text()


def rep(old, new, count=1):
    global s
    n = s.count(old)
    if n != count:
        sys.exit(f'expected {count} match(es), found {n}: {old[:90]!r}')
    s = s.replace(old, new)


def swap(start, end, new, keep_end=False):
    """Replace from start up to end (end included unless keep_end)."""
    global s
    if s.count(start) != 1 or s.count(end) != 1:
        sys.exit(f'swap anchors not unique: {start[:60]!r} / {end[:60]!r}')
    a = s.index(start)
    b = s.index(end, a) + (0 if keep_end else len(end))
    s = s[:a] + new + s[b:]


frag = lambda n: (HERE / n).read_text()

# Phone media on public CDNs, never the access-protected preview origin. The derivatives
# are the v3.1 files, served by jsDelivr pinned to the commit that added them.
JSD = 'https://cdn.jsdelivr.net/gh/jatinshinde-max/portfolio@6af3b14b5d03b78d5ada27678be5173ce4832543/assets/media/'

# ── media manifest ──
swap("  // v3.1 web derivatives (qa/v31/media.md).", "  },\n  worlds: {", "", keep_end=True)
rep("  },\n  worlds: {\n    full: slug => `${CDN}/world-previews/${slug}-preview.mp4`,\n    portrait: slug => `/assets/media/${slug}-portrait.mp4`,",
    f"""  // v3.2: desktop Opening = the v3 source; phones = v3.1 derivatives via jsDelivr (public,
  // byte ranges, pinned to a commit), R2 master as fallback; stills are same-origin images.
  opening: {{
    master: r2('environment-sequence-01/Sequence1.mp4'),
    portrait: '{JSD}opening-portrait.mp4',
    landscape: '{JSD}opening-720.mp4',
  }},
  worlds: {{
    full: slug => `${{CDN}}/world-previews/${{slug}}-preview.mp4`,
    master: slug => `${{CDN}}/world-previews/${{slug}}-preview.mp4`,
    portrait: slug => `{JSD}${{slug}}-portrait.mp4`,
    poster: slug => `/assets/media/v32/${{slug}}-poster.webp`,
    posterPortrait: slug => `/assets/media/v32/${{slug}}-poster-portrait.webp`,""")

# ── Opening markup: still frame (picked by aspect ratio) above the video + tap-to-play ──
rep('''<!-- A. OPENING — scroll-scrubbed on desktop, buffered playback on phones (v3.1) -->''',
    '''<!-- A. OPENING — scroll-scrubbed on desktop (v3), muted inline loop on phones (v3.2) -->''')
rep('''    <video id="seq1-video" muted playsinline disablepictureinpicture
      aria-label="Cinematic environment sequence built in Unreal Engine 5"></video>''',
    '''    <video id="seq1-video" muted playsinline disablepictureinpicture
      aria-label="Cinematic environment sequence built in Unreal Engine 5"></video>
    <picture>
      <source media="(max-aspect-ratio: 4/5)" srcset="/assets/media/opening-poster-portrait.webp">
      <img id="seq1-still" src="/assets/media/opening-poster.webp" alt="" fetchpriority="high" decoding="async" draggable="false">
    </picture>
    <button class="media-play" id="seq1-play" type="button" hidden data-cursor="hover" aria-label="Play the opening film"><svg viewBox="0 0 10 10" aria-hidden="true"><path d="M1 0l9 5-9 5z"/></svg></button>''')

# ── Worlds markup: tap-to-play ──
rep('''  <div id="w-dip"></div>\n''', '''  <div id="w-dip"></div>
  <button class="media-play" id="w-play" type="button" hidden data-cursor="hover" aria-label="Play the world film"><svg viewBox="0 0 10 10" aria-hidden="true"><path d="M1 0l9 5-9 5z"/></svg></button>\n''')

# ── loader: mouse/trackpad desktops keep the v3 first-frame seek; touch devices and reduced motion never seek
#    the video (on iOS that drops the poster and leaves black) and wait for the still only ──
rep('''  if (seq1) {
    seq1.addEventListener('loadedmetadata', () => { seq1.currentTime = 0.001; }, { once: true });
    seq1.addEventListener('seeked', dismiss, { once: true });
    seq1.addEventListener('error', dismiss, { once: true });
    setTimeout(dismiss, 4500);
  } else setTimeout(dismiss, 400);''', '''  const still = $('#seq1-still');
  if (seq1 && !isMob && !isTouch && !reduce) {
    seq1.addEventListener('loadedmetadata', () => { seq1.currentTime = 0.001; }, { once: true });
    seq1.addEventListener('seeked', dismiss, { once: true });
    seq1.addEventListener('error', dismiss, { once: true });
    setTimeout(dismiss, 4500);
  } else if (still) {
    if (still.complete && still.naturalWidth) setTimeout(dismiss, 400);
    else { still.addEventListener('load', dismiss, { once: true }); still.addEventListener('error', dismiss, { once: true }); }
    setTimeout(dismiss, 2500);
  } else setTimeout(dismiss, 400);''')

# ── controllers ──
swap('// ── 00 OPENING (v3.1) ─────────────────────────', 'window.__site.opening = opening;\n', frag('opening.js'))
swap('// ── 01 WORLDS (v3.1) ──────────────────────────', 'window.__site.worlds = worlds;\n', frag('worlds.js'))

# ── CSS ──
rep('.w-vid.on{z-index:3}\n', '')
rep('/* ── REDUCED MOTION ─────────────────────────── */', frag('media.css') + '\n/* ── REDUCED MOTION ─────────────────────────── */')
rep('<link rel="preconnect" href="https://pub-88341f47988743aba3154d2af5c6327e.r2.dev" crossorigin>',
    '<link rel="preconnect" href="https://pub-88341f47988743aba3154d2af5c6327e.r2.dev" crossorigin>\n'
    '<link rel="preconnect" href="https://pub-88341f47988743aba3154d2af5c6327e.r2.dev">\n'
    '<link rel="preconnect" href="https://cdn.jsdelivr.net">')

# ── Section 03 accessibility: tertiary labels at 2:1 contrast → 5.3:1; accessible names
#    that include the visible text. Same type, size and placement. ──
rep('--ink-mute:rgba(255,255,255,.24);', '--ink-mute:rgba(255,255,255,.24);--ink-mute-aa:rgba(255,255,255,.5);')
rep('#cm-specs dt{color:var(--ink-mute)}', '#cm-specs dt{color:var(--ink-mute-aa)}')
rep('letter-spacing:.12em;color:var(--ink-mute);transition:color .3s}', 'letter-spacing:.12em;color:var(--ink-mute-aa);transition:color .3s}')
rep('<span class="lbl" style="color:var(--ink-mute)">Scroll to advance · Select to screen</span>', '<span class="lbl" style="color:var(--ink-mute-aa)">Scroll to advance · Select to screen</span>')
rep('<span class="lbl" style="color:var(--ink-mute)">Esc · ← → in viewer</span>', '<span class="lbl" style="color:var(--ink-mute-aa)">Esc · ← → in viewer</span>')
rep("b.setAttribute('aria-label', `Screen film ${pad(i + 1)}: ${f.title}`);",
    "b.setAttribute('aria-label', `Screen film ${pad(i + 1)}: ${f.title}${f.heavy ? ` (${f.w >= 2160 ? '4K' : 'HQ'}, plays on focus)` : ''}`);")
rep('<a href="#top" class="hud-mark" data-cursor="hover" aria-label="Jatin Shinde — back to top"><b>Jatin Shinde</b><span>CGI &amp; VFX Artist</span></a>',
    '<a href="#top" class="hud-mark" data-cursor="hover"><b>Jatin Shinde</b><span>CGI &amp; VFX Artist</span><span class="sr-only"> (back to top)</span></a>')

rep('<span class="cm-heavy">${f.w >= 2160', '<span class="cm-heavy" aria-hidden="true">${f.w >= 2160')  # its text is in the button's name
# a space between number and title so the visible caption ("01 Chocolate Bar") is part of the
# button's accessible name; the caption is a flex row, so the space does not change the layout
rep('<div class="cm-cap"><span>${pad(i + 1)}</span><span>${f.title}</span></div>', '<div class="cm-cap"><span>${pad(i + 1)}</span> <span>${f.title}</span></div>')

# ── version marker ──
rep('<html lang="en" data-build="v3.1">', '<html lang="en" data-build="v3.2">')

OUT.write_text(s)
print('wrote', OUT, len(s))
for bad in ['#t=${', 'hideVideos', 'S.ready', '/assets/media/opening-1080.mp4', "'/assets/media/${slug}-portrait.mp4'", '.w-vid.on']:
    if bad in s:
        sys.exit('leftover: ' + bad)
