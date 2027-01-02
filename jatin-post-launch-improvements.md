# imaginatorstudio.com: post-launch improvements (non-critical)

v3.3.2 is live (`dpl_FUWn43BhkaY8Rkm2efG1TQzRgFin`, 2 Jan 2027). Nothing here blocks the site.

Do each item in its own preview, check it, then promote. The rollback target stays `dpl_4CGsNiKGVL1EVEuXsvWzdzQ7mgMe` until a newer production is confirmed.

## Housekeeping (do first)
1. **Bring `main` up to date with production.**
   - Production was built from branch `claude/busy-volta-5rtmib` (commit `c755475`). `main` still holds the old site (`f28c3fc`).
   - Vercel builds a new production deployment on every push to `main`. An unrelated push there would put the old site back online.
   - Fix: merge the branch into `main` through a reviewed pull request, or change the production branch in Vercel (portfolio-p9cf → Settings → Git).
2. **www redirect** (optional):
   - Vercel: add `www.imaginatorstudio.com` with a 308 redirect to the apex.
   - Wix DNS: add one record, `CNAME www → cname.vercel-dns.com`. Touch no other record.
3. **Search Console:** submit `https://imaginatorstudio.com/sitemap.xml`.

## Check on real devices
4. **iPhone Safari and an Android Chrome phone**, on mobile data:
   - the Opening scrub feel;
   - Worlds playback;
   - all 11 Commercial films, especially whether any restarts a second or two after opening. Linux WebKit does this occasionally (see the report, section 8); Chromium and Firefox never do.
   - Automated QA so far used headless browsers only.

## Media and performance
5. **Native 25 fps World renders** to replace the RIFE interpolation: 1920×1080 frames from the same UE5 cameras.
   - Aurum 1500, Verdant 496, Ashfall 444, Luminara 664, Helios 716 frames.
6. **R2 migration** of the v3.3 World films, the v3.3.1 Commercial encodes and (optionally) the v3.3.2 Opening frames. File list and checksums: `qa/v33/media.md`.
7. **Phone-sized versions** of the two 4K Commercial films (Moisturizer & Cleanser 58 MB, RR Ad 39 MB). Also a lighter World set for connections under about 3 Mb/s.
8. **Opening data on phones:** a full scroll through the Opening downloads up to 10.8 MB of frames (portrait).
   - If analytics show many mobile-data visitors, a second, lighter frame set (for example q55, or 120 frames) could be served on slow connections.
   - Tablets in portrait would benefit from a sharper set (the current one is 608 px wide).
9. **Desktop CLS** of about 1.87 from the Commercial section pin (`#cm-pin`). It is pre-existing.
   - `pinType: 'transform'` removes it in tests, but it must be checked for scroll jitter first.
10. **Slow connections:** on 1.6 Mb/s the first World starts 0.4–1.2 s later than in v3.3.1 when the visitor has just left the Opening. Worth re-measuring on a real phone.

## Content and accessibility
11. **InfiniteTalk captions** (needs a transcript).
12. **Screen reader pass** (VoiceOver on iPhone, NVDA on Windows).
13. **Helios phone labels** over white cloud: contrast is still under 3:1 in places.
14. **JON:** the `?jon=quad` candidate, only if you want it (needs your approval).

## QA tooling
15. **Film checks:** the section sweep's "all 11 films play" check subtracts two playhead times. It cannot tell a normal loop from a restart. `qa/v33/film-trace.cjs` traces the playhead properly and could replace it.
16. **Firefox:** headless Firefox in the QA container has no WebGL, so "JON renders" always fails there. This is a container limit, not a site issue.
