# Jatin Shinde portfolio: v3.3.2 launch candidate

v3.3.2 = v3.3.1 plus two phone-only corrections to the Opening. The desktop site is unchanged.

## 1. Preview and production

| | |
|---|---|
| v3.3.2 preview | `dpl_3da7Y7Jck1v1p5BiQTx2EzuhMihp` (`portfolio-p9cf-94f3k9tbq-jatin-shinde-s-projects.vercel.app`), built from `c755475`. Later commits change only reports and QA files |
| Page | `/` serves `jatin-portfolio-final-v3.3.2.html` (`data-build="v3.3.2"`), built by `tools/v332/build.py` from v3.3.1 |
| **Production (live since 2 Jan 2027)** | `dpl_FUWn43BhkaY8Rkm2efG1TQzRgFin` at https://imaginatorstudio.com/, a production build of the approved preview (same commit `c755475`) |
| Rollback target | `dpl_4CGsNiKGVL1EVEuXsvWzdzQ7mgMe` (`main` @ `f28c3fc`), the previous production, kept |
| Earlier candidates kept | v3.3.1 `dpl_26gnBbcYhghJ8uW4GsyRtCkztizn`, and the v3.3.1, v3.3, v3.2, v3.1 and v3 HTML files inside every deployment |

Launched on 2 Jan 2027 after Jatin's approval (he reviewed the preview on desktop and iPhone). Post-launch verification: section 8.

## 2. What changed from v3.3.1

### 2.1 Phone Opening follows the scroll (it no longer plays by itself)
- **Before:** phones and tablets played the Opening film in a muted loop. That was the v3.2 fix for the black and frozen iPhone Opening.
- **Now:** on touch devices the Opening is drawn from its own frames, one per scroll position:
  - scrolling down moves the camera forward;
  - scrolling up moves it back;
  - when the finger stops, the picture stops.
  Nothing plays while you are still.
- **Why frames rather than a video:** the earlier iPhone failures all came from the video element. Safari shows nothing before `play()`, an early seek dropped the poster, Low Power Mode refuses even muted playback, and every seek waits for the decoder. Drawing a ready frame onto a canvas has none of these problems. It is the image-sequence technique used for scroll-driven product pages.
- **Frames:**
  - All 240 frames of the Opening master (`Sequence1.mp4`: 8 s, 30 fps), in their original order and timing. No re-render and no new motion.
  - Saved as WebP:
    - 608×1080 portrait: the same centre crop as the old phone film. 10.8 MB in total, 60 KB at most per frame.
    - 1280×720 landscape: 6.3 MB in total.
  - Files: `assets/media/v332/op/` and `assets/media/v332/ol/`, served from this site with a one-year immutable cache.
  - Quality vs the master crop: SSIM 0.971.
- **Loading:**
  - The still image is on screen at once, exactly as before.
  - The first frame replaces it about 5 s after opening at 1.6 Mb/s (Chromium throttle).
  - Frames load coarse to fine: the frame for your position first, then every 32nd frame, then every 16th, and so on. The whole range can be scrubbed within about 7 s at 1.6 Mb/s, and detail fills in after that.
  - Six requests at a time.
  - Nothing is fetched while the Opening is off screen or the page is hidden. Leaving the Opening cancels frame requests already in flight.
- **Rotation:** the portrait and landscape sets swap and the position is kept (frame 96/240 at 40% in all three engines).
- **Fallbacks:**
  - Reduced motion: still image only.
  - If no frame can load: the still stays and the play button appears; the film plays only if you tap it.
  - Neither ever starts on its own.
- **Desktop is untouched.** Mouse and trackpad computers use the same v3 scrub of `Sequence1.mp4` as before. It loads no frames and never shows the canvas.

### 2.2 Phone Opening text is about a third smaller
- Phones only (≤ 700 px wide). Same words, fonts and order:
  - CGI & VFX Artist;
  - Jatin Shinde;
  - the description;
  - 7+ years of production;
  - Scroll.
- Smaller sizes and spacing. The description now fits on two lines instead of three. The block sits lower, keeping Safari's toolbar and home-bar safe areas clear.
- Measured text block, first label to "7+":

  | Screen | v3.3.1 | v3.3.2 | Reduction |
  |---|---|---|---|
  | 375×667 | 271 px | 183 px | 32% |
  | 390×844 | 278 px | 185 px | 33% |
  | 430×932 | 282 px | 189 px | 33% |

- The block's area is 32–34% smaller. There is no clipping or horizontal overflow (Chromium and WebKit).
- Text contrast over the artwork is at least 15:1. Screenshots: `qa/v33/results/v332/opening-text-*.jpg`.

## 3. Test results (final build)

All tests ran in headless Chromium, Firefox and WebKit on Linux, with phone emulation (390×844 portrait, 844×390 landscape, touch). **No physical iPhone, Android phone, tablet or Mac was used.** The Claude Chrome extension could not be used either (section 5).

| Area | Result |
|---|---|
| **Phone Opening follows scroll** (`opening-scrub.cjs`) | **Pass**: 3 engines × 2 orientations. Still for 3 s: frame stays at 1/240 (no autoplay). Scrolled to 10/25/50/75/95% and back to 60/30/5%: drawn frame = expected frame (24, 60, 120, 179, 227, 143, 72, 12) every time, unchanged 1.2 s after stopping. Never black, no film requested, no errors |
| Screen recording | `qa/v33/results/v332/opening-mobile-scrub.mp4` (Chromium, 390×844, real touch drags). A test-only overlay prints the frame number and "scrolling/stopped" |
| Rotation inside the Opening | Pass, 3 engines |
| Reduced motion, frames blocked, desktop | Pass, 3 engines: still only; still + tap-to-play (film plays after the tap); desktop still scrubs `Sequence1.mp4` (time 3.97 s at 50%) with no frame requests |
| Interaction suite 00–08 (`interact.cjs`) | 21/21 desktop, 22/22 reduced motion, phone portrait and landscape all pass, with no failed requests. Covers Worlds order, keyboard and swipe, both skip buttons, Commercial, ComfyUI, the Salamander viewer, JON, Archive, Index, Contact, both CVs and Return to the beginning |
| Section sweeps (`sections.cjs`) | Chromium and WebKit, desktop and phone: 0 failures (the WebKit phone sweep passed on a rerun; see section 5). Firefox: only "JON renders" fails, because headless Firefox here has no WebGL (same in v3.3.1) |
| Worlds 25 fps (`cadence.cjs`) | 45/45 measurements smooth at rate 1 (5 Worlds × 3 engines × 3 layouts) |
| World crossfades | No black dip (darkest point 0.98 of the endpoints, as in v3.3.1) |
| Commercial films | All 11 play in the viewer in 3 engines; web encodes with R2 fallback as in v3.3.1 |
| Rotation keep-place | Pass, 3 engines, 5 sections |
| Competing downloads, 5 Mb/s | No Opening frames load while the Worlds play |
| Slow network, phone: time to first World motion | 5 Mb/s: 1.8 / 0.8 / 1.0 / 0.4 / 1.2 s (v3.3.1: 2.3 / 1.2 / 1.9 / 0.4 / 1.2 s). 1.6 Mb/s: Aurum 5.5–6.3 s (v3.3.1: 5.1 s), the others 0.8–2.4 s (v3.3.1: 0.8–2.6 s). After leaving the Opening nothing else downloads; the remaining 0.4–1.2 s on the first World at 1.6 Mb/s is within run-to-run spread plus the requests cancelled at that moment |
| Health (console, failed requests, CLS) | 0 console errors and 0 failed requests in Chromium and WebKit. Phone CLS 0.006 (Chromium) and 0 (WebKit). Desktop CLS 1.87 comes from the Commercial pin, unchanged from v3.3.1 (section 5) |
| Preview deployment | `/` serves the v3.3.2 file byte-for-byte, except the Vercel preview toolbar, which only previews get. A frame file returns 200 `image/webp`, `max-age=31536000, immutable`, at the local byte size |

Results and scripts: `qa/v33/results/v332/` and `qa/v33/opening-*.cjs`.

## 4. Production essentials (unchanged from v3.3.1, rechecked after promotion)
- HTTPS, canonical `https://imaginatorstudio.com/`, OG and Twitter image, favicon, `robots.txt`, `sitemap.xml`, JSON-LD Person.
- `noindex` only on legacy test routes; checked on production, because every preview is noindex.
- CVs:
  - International: `/cv/Jatin_Shinde_International_CV.pdf`;
  - Creative: `/cv/creative/Jatin-Shinde-CV.pdf`;
  - the old `/cv/jatin-shinde-cv.pdf` redirects to International.
- No DNS change is needed: the apex already points to Vercel.

## 5. Limitations and remaining issues (none blocks launch)
- **No physical devices.** Emulation is not an iPhone. Your check on your iPhone is the deciding test, especially:
  - how the scrub feels under your finger;
  - the first seconds on mobile data.
- **Claude Chrome extension not used.** It pairs with Claude running on your own computer (desktop app or local Claude Code). This session runs in the cloud and has no computer attached, so its browser tools are not available here. To use it, start a Claude session on your computer with Claude in Chrome enabled and open the preview. Everything above ran in real Chromium, Firefox and WebKit engines instead.
- **Data use on phones:** a visitor who scrolls through the whole Opening downloads up to 10.8 MB of frames (portrait), against 4.8 MB for the old phone film. Someone who leaves early downloads less, because loading stops off screen.
- **Tablets in portrait** show the 608-px-wide frames scaled up, the same resolution as the old phone film. They are slightly soft on a large iPad.
- **WebKit film check:** one run of the phone section sweep reported 3 short films "going backwards" during the measurement. The films had looped during the check; the rerun passed 11/11, and the dedicated film test passed in all 3 engines. This is the same one-off seen with Smart Watch in v3.3.1.
- **Desktop CLS** from the Commercial pin: pre-existing (v3.3 measured 1.88). Left for post-launch, as agreed in v3.3.1.
- **R2 upload** of the v3.3 and v3.3.1 media: still not done (no Cloudflare access). Checksums are in `qa/v33/media.md`. The v3.3.2 frames are served from this site, so they need no upload.

## 6. What you need to do
1. Open the v3.3.2 preview on your iPhone (share link in the chat) and on desktop. Follow `jatin-launch-checklist.md`.
2. Reply **"Approve production"**. Claude then promotes, verifies `https://imaginatorstudio.com/` without login, and keeps the rollback.

## 7. Rollback
- Vercel → portfolio-p9cf → Deployments → `dpl_4CGsNiKGVL1EVEuXsvWzdzQ7mgMe` → ⋯ → **Promote to Production** (or Instant Rollback). This restores the current site within seconds.
- Inside the v3.3.2 deployment, the v3.3.1 page stays at `/jatin-portfolio-final-v3.3.1.html`. Pointing `/` back at it is a one-line change in `vercel.json`.

## 8. Launch and post-launch verification (2 Jan 2027)
- **Deployment:**
  - Jatin approved after reviewing the preview on desktop and iPhone.
  - Vercel promotes only production builds directly, so a production deployment was built from the approved preview: `dpl_FUWn43BhkaY8Rkm2efG1TQzRgFin`, same commit `c755475`, no site changes.
  - Vercel attached `imaginatorstudio.com` and `portfolio-p9cf.vercel.app` to it.
  - No DNS, domain or mail settings were touched.
- **Public access:**
  - Checked with no Vercel login and no share link, directly over the internet, with curl and headless browsers.
  - `https://imaginatorstudio.com/` returns 200 and is byte-identical to `jatin-portfolio-final-v3.3.2.html` (same SHA-1): `data-build="v3.3.2"`, no preview toolbar, no `x-robots-tag`.
  - HTTPS with `strict-transport-security: max-age=63072000`.
  - The plain-HTTP redirect could not be tested from this environment, which allows HTTPS only.
- **SEO and sharing:**
  - Title, description, canonical `https://imaginatorstudio.com/`, `robots: index,follow`, one JSON-LD block.
  - `og:title/type/url/image` and `twitter:card summary_large_image`, with image `/assets/v3/og-image.jpg` (200 image/jpeg).
  - `/robots.txt` (Allow /, sitemap line), `/sitemap.xml` (200 application/xml), `/favicon.svg` (200).
  - Legacy routes `/v4`, `/type-a`, `/test-seq` carry `x-robots-tag: noindex`. No phone number on the page.
- **CVs:**
  - International: 200 `application/pdf`, 94,943 B.
  - Creative: 200, 4,010,165 B.
  - Clicking each downloads it under its own file name.
  - `/cv/jatin-shinde-cv.pdf` redirects (307) to International.
- **Media:**
  - Opening frames (`/assets/media/v332/op|ol/`) 200 `image/webp`.
  - World film range request 206.
- **Browser tests on the live site** (Chromium, WebKit, Firefox; headless; no physical devices):

  | Test | Result |
  |---|---|
  | Phone Opening scroll scrub | Pass in Chromium portrait and landscape and WebKit landscape. One WebKit portrait run showed one step lagging (frame 196, reaching 227 within 1.8 s, all frames loaded); two reruns were clean |
  | Reduced motion, frames blocked (tap-to-play), desktop scrub | Pass in Chromium and WebKit. On a throttled 1.6 Mb/s connection the first frame appears at 3.3 s |
  | Interaction suite on `/` | 21/21 desktop (scroll scrub of `Sequence1.mp4`), 20/20 phone portrait, 20/20 phone landscape (frames, no film). Covers Worlds order and navigation, both skip buttons, Commercial, the ComfyUI lab, the Salamander 360° viewer (loads only at 04, released and rebuilt), Archive, Index and Return to the beginning |
  | Section sweep | Chromium desktop and phone 26/26: Before/After sliders, 11 films and viewer controls, 05 simulated demo, Archive counts, JON, copy address, LinkedIn, both CVs, footer |
  | Worlds | All five smooth (rate 1) in Chromium desktop, Chromium phone and WebKit phone. Crossfades as in v3.3.1: no black frame; the Ashfall→Luminara dip is Luminara's own dark first frame |
  | Health | 0 console errors and 0 failed requests in Chromium desktop, Chromium phone and WebKit phone. Phone CLS 0.013 and 0. Desktop 1.87 from the Commercial pin (known) |

- **Commercial films in WebKit (non-critical):**
  - The WebKit section sweep failed "all 11 films play": one or two films read negative progress.
  - A playhead trace (`qa/v33/film-trace.cjs`) shows the Linux WebKit media engine sometimes restarts a film near 0 s once in the first 2–3 s, then keeps playing. Affected: Pepsi and RR Ad in one run, Earbuds and Facewash in others.
  - Chromium and Firefox play all 11 forward with no jumps.
  - The viewer code is identical to v3.3.1, where the same one-off appeared once (Smart Watch), so this is not a regression.
  - Real Safari uses a different media engine (AVFoundation). Confirm on the iPhone that films don't restart a second or two after opening.
- **Result:** no critical regression, so no rollback.
- **Environment:** to test the public site, this session's environment was given access to `imaginatorstudio.com`.
- **Results:** `qa/v33/results/v332/production/`. Future work: `jatin-post-launch-improvements.md`.

