# Jatin Shinde portfolio — v3.3.1 launch candidate

Build: `jatin-portfolio-final-v3.3.1.html`, made by `tools/v331/build.py` from v3.3. Every change is an exact-string replacement on the approved v3.3 file. v3.3, v3.2, v3.1 and v3 are kept for rollback.

## 1. Preview and production

| | |
|---|---|
| Preview URL | `portfolio-p9cf-ff6px8482-jatin-shinde-s-projects.vercel.app` (`dpl_26gnBbcYhghJ8uW4GsyRtCkztizn`, commit `9029a3d`) |
| Share link | 23-hour link in the chat, not in this public repository. Project and production protection unchanged. |
| Deployment to promote | the latest READY deployment of `claude/busy-volta-5rtmib`; every one from `9029a3d` on serves the same site files |
| Production now | `dpl_4CGsNiKGVL1EVEuXsvWzdzQ7mgMe` (main @ `f28c3fc`), also the rollback target |

Verified on the preview: `/` serves this build byte for byte (apart from Vercel's preview-only feedback script); the International CV (94,943 B) and Creative CV (4,010,165 B) return as `application/pdf` with their own filenames.

## 2. What changed from v3.3

| Area | Change | Why |
|---|---|---|
| 911 Commercial | Plays a web encode: 1080×1920, 16.1 MB, on desktop; 720×1280, 5.2 MB, on phones. The original was 113 MB for 20 s. | Mobile weight. Picture SSIM against the original 0.996 (1080) and 0.991 (720); same duration, frame rate and colour; the original audio is copied untouched. |
| Pepsi, Chocolate Bar, Facewash, Shoe | Play re-encodes with keyframes every 1–2 s (13.5, 2.6, 4.8 and 2.5 MB; SSIM 0.986–0.994). | On a bare page, Linux WebKit stalls the originals after 1–4 frames every time. Their only common trait is a keyframe every ~6 s. The re-encodes play. |
| All six new film files | Each falls back to its untouched R2 original if it fails (tested with the new files blocked). | Nothing can go black because of the new files. |
| Worlds downloads | A World you switch away from stops downloading. | At 5 Mb/s the old World's file took half the bandwidth: 1.5 MB in 6 s while the next World played. Now the World on screen gets 3.1–3.7 MB in those 6 s. |
| Opening (phones) | Stops playing and downloading when scrolled off screen, and restarts behind its still when you return. | With the Worlds at the top of the screen, the Opening's bottom edge touched the screen edge and counted as visible, so it kept playing and downloading off screen. The restart uses the same path as a rotation. |
| Rotation | Phones and tablets return to the same place after rotating. | Pinned sections change height with the screen, so the same scroll offset landed in the next section. |
| Phone World labels | Slightly stronger local band behind the label rows, resting opacity 0.62 → 0.88. | Median contrast against the footage 2.38 → 3.42:1; 59 → 9 of 60 samples under 3:1 (the 9 are Helios's white cloud). The artwork below the band is unchanged. |
| Commercial on phones | The strip no longer starts downloading its first film (and metadata for the next two) at page load. | On phones the strip observer counted film 0 as visible inside the strip while Commercial was still 7,000 px below, so every visit downloaded it during the Opening. This was already the case in v3.3; the new files made it heavier. It now loads when Commercial is on screen, as on desktop. |
| SEO hygiene | `noindex` header on legacy test routes (`/v4`, `/v5`, `/type-a…c`, `/test-*`, `/worlds-*`, `/archive`, `/work/*`); sitemap date. | Those old pages were reachable without `noindex`. |

Not changed: layout, typography, colour, artwork, the Worlds films and their order, the desktop Opening scrub, Sections 02–08 content and interactions, JON, CVs, the private-systems wording.

## 3. Test results (final build)

All automated, in headless Chromium, Firefox and WebKit on Linux, in this container. **No physical phone, tablet or Mac was used**; "phone" means a 390×844 touch emulation, "landscape" 844×390. Scripts in `qa/v33/`, outputs in `qa/v33/results/v331/`.

| Check | Chromium | WebKit | Firefox |
|---|---|---|---|
| Section suite 00–08, desktop (26 checks) | 26/26 | 26/26 on rerun (first run: one backward jump in Smart Watch, not reproduced in 7 traced openings or the rerun) | 25/26 (JON: no WebGL in this container; the designed fallback shows) |
| Section suite, phone | 26/26 | 26/26 | 25/26 (same JON reason) |
| All 11 films play in the viewer | yes | yes, including Pepsi, Chocolate Bar, Facewash, Shoe, which stalled before | yes |
| Journey (Opening, Worlds, skips, ComfyUI, Archive, Return): desktop / phone / landscape / reduced motion | 21/21, 20/20, 20/20, pass | | |
| Worlds: 25 fps, no waits, every World proven (phone portrait) | 24.5–25.3 fps | 25.3 fps (Helios under-reads, a WebKit clock artefact also seen in v3.3) | 22–22.5 fps |
| World switches: no dip to black, rapid triple switch lands on the last choice | pass (darkest frame 0.68–1.28 of endpoints) | | |
| Rotation keeps the place (Worlds, Commercial, ComfyUI, Archive, About) | 5/5 | 5/5 | 5/5 |
| Films use the web file, and fall back to R2 when it is blocked | pass | pass | pass |
| Console/page errors, failed requests, HTTP errors, horizontal overflow | none (desktop, phone, phone at 1.6 Mb/s) | none (phone) | only the no-WebGL notice |

Desktop 1080 cadence in Firefox (about 12 fps with dropped frames) and in WebKit (impossible readings such as 194 fps) is the same as in the v3.3 run: software decoding and the media clock in this GPU-less container, not the site.

**Network and load** (Chromium phone emulation, throttled):

| | v3.3.1 |
|---|---|
| Loader gone | 2.2–2.4 s unthrottled; 5.7 s at 1.6 Mb/s |
| Opening proven playing (phone) | at load; 5.7 s at 1.6 Mb/s |
| World picture / motion at 5 Mb/s | picture 0.2–1.9 s, motion 0.4–2.3 s |
| World picture / motion at 1.6 Mb/s | picture 0.2–1.8 s, motion 0.8–5.1 s, then some buffering (the phone files' bitrate is above the link) |
| Bytes to the World on screen at 5 Mb/s, first 6 s | 3.3–3.8 MB, no other video downloading |
| Layout shift on load | 0.004–0.008 |
| Heap (phone, after a full scroll) | 51 MB |

## 4. Production essentials

Checked in the source and on the preview:
- Title, description, canonical `https://imaginatorstudio.com/`, robots meta `index,follow`, Open Graph and Twitter card (`og-image.jpg`, 1200×630), JSON-LD Person, `favicon.svg`.
- `robots.txt` (disallows `/qa/`, names the sitemap), `sitemap.xml`.
- `noindex` rule added for the legacy test routes. Vercel marks every preview `noindex`, so this is checked on production right after promotion.
- HTTPS only; `mailto:` and LinkedIn links; no phone number, placeholders, debug output or private-system implementation details in the page.
- CV routes unchanged from v3.3: International (94,943 B) and Creative (4,010,165 B), each served inline with its own filename, and the old `/cv/jatin-shinde-cv.pdf` redirecting to International.
- The preview needs a Vercel login or the share link, as before; production is public. Project protection settings were not changed.

**R2.** No Cloudflare access in this session, so nothing was uploaded and no R2 setting changed. The v3.3 hosting (jsDelivr pinned to a commit, plus same-origin for the two large files) is stable and stays for launch. `qa/v33/media.md` lists every file with its SHA-256 checksum for a later move to `portfolio-frames/world-previews-v33/` (and `gallery/ads-web/` for the film encodes).

## 5. Remaining issues (none blocks launch)

1. **No real-device test.** Everything above is emulation. Your iPhone check is the deciding test.
2. **Desktop layout shift while scrolling through Commercial** (about 1.7, from its GSAP pin). Pre-existing: v3.3 measures the same. Nothing moves visibly, and load-time shift is 0.004, but Chrome's field data could report it. A one-line fix (`pinType: 'transform'`) removes it in tests; it needs a visual check for scroll jitter on real machines, so it is left for a post-launch preview.
3. **Helios phone labels**: 9 of 60 samples stay under 3:1 over the white cloud.
4. **Slow links**: under about 3 Mb/s the phone Worlds buffer after they start.
5. **Moisturizer & Cleanser (58 MB) and RR Ad (39 MB)** are 4K originals, heavy on phones. They play; the brief said not to re-encode without a specific issue.
6. InfiniteTalk has no captions (needs a transcript). JON could not be rendered in Firefox here (no WebGL in the container); Chromium and WebKit render it.

## 6. What you need to do

1. Open the preview on your iPhone and desktop (share link in the chat). Checklist: `jatin-launch-checklist.md`, "Before launch".
2. Reply **"Approve production"**. Claude then promotes, checks production logged out on desktop and phone sizes, and reports. DNS is not touched.

## 7. Rollback

- Vercel → portfolio-p9cf → Deployments → `dpl_4CGsNiKGVL1EVEuXsvWzdzQ7mgMe` → **Promote to Production** (or **Instant Rollback**). Takes seconds.
- Inside the new deployment, v3.3 (`/jatin-portfolio-final-v3.3.html`) and older builds remain; pointing `/` back is one line in `vercel.json`.
- R2 originals are untouched.

## 8. Post-launch (each in its own preview)

Native 25 fps renders (Aurum 1500, Verdant 496, Ashfall 444, Luminara 664, Helios 716 frames) · R2 migration (`qa/v33/media.md`) · phone versions of the two 4K films and a lighter World set for slow links · the Commercial pin fix · InfiniteTalk captions · a screen reader pass and the Helios labels · optional JON `?jon=quad`.

