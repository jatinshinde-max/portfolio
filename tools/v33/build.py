#!/usr/bin/env python3
"""Build jatin-portfolio-final-v3.3.html from v3.2 (commit 69d7d35).

v3.3 changes only: Worlds switch without the black dip (crossfade), the Worlds media
manifest, and the two CVs. The Opening and every other section are v3.2 as approved.
v3.2, v3.1 and v3 stay untouched for rollback. Every change is an exact-string
replacement that must match once; the build fails loudly otherwise.
"""
import pathlib, sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
HERE = pathlib.Path(__file__).resolve().parent
SRC = ROOT / 'jatin-portfolio-final-v3.2.html'
OUT = ROOT / 'jatin-portfolio-final-v3.3.html'
s = SRC.read_text()


def rep(old, new, count=1):
    global s
    n = s.count(old)
    if n != count:
        sys.exit(f'expected {count} match(es), found {n}: {old[:90]!r}')
    s = s.replace(old, new)


def swap(start, end, new, keep_end=False):
    global s
    if s.count(start) != 1 or s.count(end) != 1:
        sys.exit(f'swap anchors not unique: {start[:60]!r} / {end[:60]!r}')
    a = s.index(start)
    b = s.index(end, a) + (0 if keep_end else len(end))
    s = s[:a] + new + s[b:]


frag = lambda n: (HERE / n).read_text()

# ── Worlds controller: crossfade instead of the black dip ──
swap('// ── 01 WORLDS (v3.2) ──────────────────────────', 'window.__site.worlds = worlds;\n', frag('worlds.js'))
rep('  <div id="w-dip"></div>\n', '')
rep('#w-dip{position:absolute;inset:0;z-index:6;background:#000;opacity:0;pointer-events:none}', '')

# ── Worlds media (see media.py / qa/v33/media.md) ──
# smooth files live in assets/media/v33/; each is served by jsDelivr pinned to MEDIA_COMMIT
# when it fits jsDelivr's 20 MB file limit (public, byte ranges), else same-origin by Vercel.
# After an upload to R2 (qa/v33/media.md), set R2_V33 to serve every file from there.
import json, os
MEDIA_COMMIT = os.environ.get('MEDIA_COMMIT', '536c4bde990a21b6e8cb876977dc6ca721f3cb5f')  # commit that holds all five v3.3 films
R2_V33 = os.environ.get('R2_V33', '')  # e.g. https://pub-….r2.dev/world-previews-v33
SMOOTH_DEFAULT = json.loads((HERE / 'smooth-default.json').read_text())
V33 = ROOT / 'assets' / 'media' / 'v33'
files = {}
for slug in ['world-01', 'world-02', 'world-03', 'world-04', 'world-05']:
    names = {'full': f'{slug}-1080.mp4', 'landscape': f'{slug}-720.mp4', 'portrait': f'{slug}-portrait.mp4'}
    if not all((V33 / n).exists() for n in names.values()):
        continue
    def url(n):
        if R2_V33:
            return f'{R2_V33}/{n}'
        if MEDIA_COMMIT and (V33 / n).stat().st_size <= 19_500_000:
            return f'https://cdn.jsdelivr.net/gh/jatinshinde-max/portfolio@{MEDIA_COMMIT}/assets/media/v33/{n}'
        return f'/assets/media/v33/{n}'
    files[slug] = {k: url(n) for k, n in names.items()}
WORLD_MEDIA = ((HERE / 'world-media.js').read_text().rstrip('\n')
               .replace('__SMOOTH__', json.dumps(SMOOTH_DEFAULT))
               .replace('__FILES__', json.dumps(files, indent=6).replace('\n}', '\n    }')))
print('smooth files:', {k: list(v.values()) for k, v in files.items()})
swap('  worlds: {\n    full: slug =>', '  },\n};\nwindow.__site.media = MEDIA;', WORLD_MEDIA + '\n};\nwindow.__site.media = MEDIA;')

# ── CVs: International (primary, every general CV link) and Creative (Contact only).
#    Both are the unmodified PDFs on R2 (CV/), served same-origin by vercel.json rewrites
#    so the download filename is honoured; fetched only when a visitor asks for one. ──
INTL = ('/cv/Jatin_Shinde_International_CV.pdf', 'Jatin_Shinde_International_CV.pdf')
CREA = ('/cv/creative/Jatin-Shinde-CV.pdf', 'Jatin-Shinde-CV.pdf')
old = 'href="/cv/jatin-shinde-cv.pdf" download="Jatin-Shinde-CV.pdf"'
rep(old, f'href="{INTL[0]}" download="{INTL[1]}"', count=4)
rep('''    <a class="btn" href="/cv/Jatin_Shinde_International_CV.pdf" download="Jatin_Shinde_International_CV.pdf" data-cursor="hover" data-cv>Download CV ↓</a>
  </div>''', f'''    <a class="btn" href="{INTL[0]}" download="{INTL[1]}" data-cursor="hover" data-cv>Download CV ↓</a>
    <a class="btn" href="{CREA[0]}" download="{CREA[1]}" data-cursor="hover" data-cv-creative>Creative CV ↓</a>
  </div>''')
rep("  cv: '/cv/jatin-shinde-cv.pdf',", f"  cv: '{INTL[0]}',\n  cvCreative: '{CREA[0]}',")
rep("  window.__site.cv = { url: MEDIA.cv, links: $$('[data-cv]').length };",
    "  window.__site.cv = { url: MEDIA.cv, creative: MEDIA.cvCreative, links: $$('[data-cv]').length, creativeLinks: $$('[data-cv-creative]').length };")

# ── World navigation legibility: the labels sit straight on the footage and measured
#    1.9–2.4:1 (inactive) and down to 1.75:1 (active, Verdant). Same type, size and place;
#    a soft local shadow behind the letters and a higher resting opacity (qa/v33/navcontrast). ──
rep('.w-btn{display:flex;align-items:center;gap:.9rem;padding:.4rem 0;opacity:.42;transition:opacity .35s}',
    '.w-btn{display:flex;align-items:center;gap:.9rem;padding:.4rem 0;opacity:.62;transition:opacity .35s;text-shadow:0 0 14px rgba(6,5,12,.75),0 0 4px rgba(6,5,12,.6),0 1px 2px rgba(6,5,12,.55)}')
rep('.w-btn:hover,.w-btn:focus-visible{opacity:.8}', '.w-btn:hover,.w-btn:focus-visible{opacity:.88}')
# a soft, shapeless darkening behind the label column only (like the HUD scrim), no panel
rep('#w-index{position:absolute;right:var(--g);bottom:clamp(4.5rem,11vh,7.5rem);z-index:10;display:flex;flex-direction:column;gap:.35rem;align-items:flex-end}',
    '#w-index{position:absolute;right:var(--g);bottom:clamp(4.5rem,11vh,7.5rem);z-index:10;display:flex;flex-direction:column;gap:.35rem;align-items:flex-end}'
    '#w-index::before{content:"";position:absolute;inset:-3rem -2rem -3rem -6rem;z-index:-1;pointer-events:none;background:radial-gradient(farthest-side at 62% 50%,rgba(6,5,12,.62),rgba(6,5,12,.42) 45%,rgba(6,5,12,.14) 78%,rgba(6,5,12,0))}')

# phones: the label row sits over the sky of the portrait frame; the same scrim as a soft
# band behind the row, continuing the HUD scrim, fading out below it
rep('#w-index{left:var(--g);right:auto;bottom:auto;top:calc(var(--hud-h) + 1rem);flex-direction:row;flex-wrap:wrap;gap:.25rem 1rem;align-items:center}',
    '#w-index{left:var(--g);right:auto;bottom:auto;top:calc(var(--hud-h) + 1rem);flex-direction:row;flex-wrap:wrap;gap:.25rem 1rem;align-items:center}'
    '#w-index::before{inset:calc(-1 * (var(--hud-h) + 1rem)) calc(-1 * var(--g)) -2.75rem;background:linear-gradient(180deg,rgba(6,5,12,0),rgba(6,5,12,.5) 34%,rgba(6,5,12,.55) 62%,rgba(6,5,12,.3) 82%,rgba(6,5,12,0))}')

# ── version marker ──
rep('<html lang="en" data-build="v3.2">', '<html lang="en" data-build="v3.3">')

OUT.write_text(s)
print('wrote', OUT, len(s))
for bad in ['jatin-shinde-cv.pdf', 'UK_CV', 'Premium', 'w-dip', "fade(1, .25"]:
    if bad in s:
        sys.exit('leftover: ' + bad)
