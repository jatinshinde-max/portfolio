# Jatin Shinde portfolio, v3.3 report

## 0. Preview

- **Launch candidate:** `dpl_9R5f6Caap5yfFXws5FzwLBGrpaMg`, `portfolio-p9cf-7q4mdnm2e-jatin-shinde-s-projects.vercel.app`, built from commit `f442391` on branch `claude/busy-volta-5rtmib`.
  - Later deployments on this branch change only documentation and QA files; the site files are identical.
- **Protection.** It is protected by Vercel Authentication like every preview; project and production protection were not changed. A temporary share link (valid 23 hours) is given in the chat, not in this public repository.
- **Not promoted.** imaginatorstudio.com still serves `dpl_4CGsNiKGVL1EVEuXsvWzdzQ7mgMe`.
- **Verified on the deployment:**
  - `/` serves this build, identical to the committed file apart from Vercel's preview-only feedback script.
  - `/robots.txt` returns 200.
  - `/cv/jatin-shinde-cv.pdf` lands on the International CV (200, `application/pdf`, 94,943 bytes).
- **Comparison URLs:** add `?motion=original` to see the v3.2 cadence in the same build; `/jatin-portfolio-final-v3.2.html` is v3.2 itself.

Build: `jatin-portfolio-final-v3.3.html`, made by `tools/v33/build.py` from v3.2. It is served at `/` on the preview and is **not promoted**. v3.2, v3.1 and v3 stay in the repository unchanged as rollback targets.

Scope, as briefed: Worlds motion, Worlds media delivery, Worlds transitions, CV integration, and regression of the whole site. No redesign. The Opening controller is unchanged from v3.2: the v3 desktop scrub plus the v3.2 phone playback.

## 1. Worlds motion

### What the films were
- All five World films on R2 are 1920×1080 H.264 at **6.25 fps**: every 4th frame of a 25 fps UE5 render, played at their true duration.
- v3.2 played them at rate 1, so the motion was genuinely 6.25 frames per second.
- Re-encoding at 30 fps by repeating frames would change nothing, and v3.3 does not do it.

| World | R2 master | Rendered frames | Duration |
|---|---|---|---|
| Aurum | world-05 | 375 | 60.00 s |
| Verdant | world-03 | 124 | 19.84 s |
| Ashfall | world-01 | 111 | 17.76 s |
| Luminara | world-02 | 166 | 26.56 s |
| Helios | world-04 | 179 | 28.64 s |

### Full-rate renders
None were available to me.
- The repository, R2 bucket and preview hold only the 6.25 fps masters.
- `D:\portfolio\assets\frames-jpeg\` is on your PC and was never uploaded.
- So the three-way comparison you asked for (current vs interpolated vs **native**) could only be two-way. The native column needs your renders (below).

### What v3.3 does
- **Method.** Offline motion-compensated interpolation with RIFE v4.6 (rife-ncnn-vulkan): three in-between frames per pair of rendered frames, giving 25 fps.
- **Preserved.**
  - Every rendered frame is kept pixel-identical, at output frames 1, 5, 9, and so on.
  - Duration is unchanged to the frame: 4× the frames at 4× the rate.
  - No speed change, no blending layer, no camera drift.
- **In-betweens.** They are estimated motion, not rendered pixels. Each one was judged against the brief's list: ghosting, duplicates, warping, foliage flicker, architecture distortion, fire and water.
- **ffmpeg's built-in interpolation (`minterpolate`) was rejected.** On Aurum's fast pass by the pillars it smeared the iron rod and the stonework into a double image. RIFE kept both coherent (`qa/v33/compare/aurum-rife-vs-ffmpeg-minterpolate.jpg`).

### Per-World result

"Detail" is the edge energy of each in-between divided by the mean of its two rendered neighbours. 1.00 means equally sharp; below 1 is softer (motion blur or smoothing). p5 is the softest 5%. It is a screening number: every World was also inspected by eye at 100% on the frames it flagged and on the shots listed.

| World | Render time | Detail mean / p5 | Inspected at 100% | Verdict |
|---|---|---|---|---|
| Aurum | 8,388 s | 0.91 / 0.83 | facade and carved stone, fast pillar pass at 43–45 s, iron rod at 49 s, slow pan 20–22 s | **25 fps.** The fast pass reads as motion blur; no doubling; architecture stays straight |
| Verdant | 2,945 s | 0.81 / 0.72 | dragon wingbeat (frames 143–168), campfire, foliage | **25 fps, judge for yourself.** The wingbeat is softer than the rendered frames, smeared but not doubled. `?motion=original` shows the old cadence |
| Ashfall | 2,516 s | 0.83 / 0.75 | river and reflections, flowers and grass, the deer passing the camera | **25 fps, with one repair.** Water and foliage are coherent. The deer was ghosted (below) |
| Luminara | 4,093 s | 0.89 / 0.82 | torches and flames, fast rock-wall pass, statue with bow, ferns | **25 fps.** No ghosting; the flames stay solid and the bowstring stays one line |
| Helios | 4,539 s | 0.93 / 0.89 | trees and leaves against the sky, fastest camera move (13.9–14.3 s), ferns, the defocused fern right in front of the lens | **25 fps.** No ghosting. The front fern is semi-transparent in the rendered frames too (depth of field); the in-betweens move it as one shape |

**Ashfall deer repair.**
- At 1.3–2.0 s the deer passes very close to the camera. RIFE made it semi-transparent, with the trees showing through its body. That is exactly the ghosting the brief rules out (`qa/v33/compare/ashfall-deer-ghosting-before-repair.jpg`).
- For those 0.64 s, the in-betweens were replaced by holding the preceding rendered frame (output frames 34–36, 38–40, 42–44, 46–48).
- That moment therefore plays at the original 6.25 fps. The other 17.1 s are 25 fps.
- This is a local patch, not smooth motion. Only native frames can make that pass smooth.

**Comparison files** (`qa/v33/compare/`): side-by-side clips, current on the left, interpolated on the right.
- `aurum-current-vs-interpolated.mp4`
- `verdant-current-vs-interpolated.mp4`
- `ashfall-current-vs-interpolated.mp4`
- `luminara-current-vs-interpolated.mp4`
- `helios-current-vs-interpolated.mp4`
- Plus 100% crops of every shot named above.

### Native renders that would replace interpolation
The ideal source is the same UE5 cameras rendered at 25 fps, 1920×1080, as JPEG/PNG sequences or a high-quality master:

| World | Frames at 25 fps |
|---|---|
| Aurum (world-05) | 1,500 |
| Verdant (world-03) | 496 |
| Ashfall (world-01) | 444 |
| Luminara (world-02) | 664 |
| Helios (world-04) | 716 |

- The 1000+ JPEG sequences in `D:\portfolio\assets\frames-jpeg\world-0N\` may already be these. If each folder holds the counts above, uploading them is enough: the web encodes take minutes, and no interpolation is needed.
- With the Verdant (496) and Ashfall (444) frames alone, the two compromises above disappear.

## 2. Worlds media delivery

- **Files** (`assets/media/v33/`, details in `qa/v33/media.md`): H.264 High, yuv420p, 25 fps constant, a keyframe every second for fast seeking, `moov` first (fast start), no audio. Three variants per World:

| World | Desktop 1920×1080 | Phone landscape 1280×720 (light) | Phone portrait 608×1080 |
|---|---|---|---|
| Aurum | 57.9 MB | 17.9 MB | 16.7 MB |
| Verdant | 14.7 MB | 5.9 MB | 4.6 MB |
| Ashfall | 18.4 MB | 5.8 MB | 6.4 MB |
| Luminara | 15.2 MB | 4.7 MB | 4.8 MB |
| Helios | 28.1 MB | 8.8 MB | 8.4 MB |

- For reference, the current R2 masters (6.25 fps, 1920×1080) are 57.1 / 11.8 / 23.0 / 14.6 / 27.0 MB in the order above (133.6 MB in all). The 25 fps desktop films are about the same size: four times the frames, but the in-betweens compress well. Aurum is the long one (60 s), hence its size.
- **Which file.**
  - Phone in portrait: the portrait crop.
  - Touch device in landscape below 1100 px: the 720 variant.
  - Everything else: the 1080 file.
- **Loading.**
  - The first World starts loading when the Worlds section approaches, not at page load.
  - At most two World films are ever attached, the current one and the next in order.
  - The next one starts downloading only after the current one is fully buffered (phones) or has played for 4 s (desktop), so it never competes with the World being watched.
  - Nothing is preloaded with Data Saver on or on a 2G connection.
  - Leaving the section pauses everything and cancels a pending preload. All five are never loaded together.
  - Posters are the v3.2 posters (`assets/media/v32/`, 31–331 KB WebP frames). The 28 MB and 107 MB WebPs are not used anywhere.
- **Seeking and byte ranges.** Range requests return `206 Partial Content` with `Accept-Ranges: bytes` on both routes, jsDelivr (checked on three files) and the Vercel origin (local range server in QA; the preview serves static files with `Accept-Ranges: bytes`). One keyframe per second means a seek decodes at most 24 frames.
- **Hosting.**
  - 13 of the 15 files are served by jsDelivr, pinned to commit `536c4bd` of the public repository: `Access-Control-Allow-Origin: *`, cached for 7 days. This is the same arrangement as v3.2's phone Opening files.
  - jsDelivr's limit is 20 MB per file, so the two largest desktop films (Aurum 57.9 MB, Helios 28.1 MB) are served by Vercel from `/assets/media/v33/`.
  - The phone variants all come from jsDelivr, so a phone never depends on the preview's login cookie for media.
  - If any World file fails, the controller falls back to that World's R2 master (6.25 fps), then to its poster. It never shows black.
- **R2.** Originals untouched. Moving the v3.3 films to R2 is optional (steps in `qa/v33/media.md`).


## 3. Worlds transitions: crossfade instead of a dip to black

**v3.2 behaviour.** Every switch faded a black layer in for 0.25 s and out for 0.5 s.

**v3.3 behaviour.**
- The World on screen keeps playing while the next one starts underneath it.
- The next World fades in over it (0.7 s) once its frames are proven to advance: currentTime moves and two distinct frames have been presented.
- If that takes longer than 1.2 s (slow network), the next World's poster fades in instead (0.45 s). That poster is a real frame of that World. The video replaces it once it moves.
- The black layer is removed.
- The poster layer is double-buffered: the next still is decoded in a hidden copy before it is shown. Changing an `<img>` source can paint nothing until the new file arrives. The first v3.3 test caught exactly that, as a one-sample dip on a slow network and in reduced motion.
- Latest selection wins, the fallback to the R2 masters is kept, and the reduced-motion posters are kept.
- Reduced motion switches with no fades.

**Measurement.** `qa/v33/transition.cjs` samples the stage's mean luma continuously through each switch. The table gives the darkest moment as a ratio of the darker of the two Worlds involved: 1.0 means no dip, about 0 means black.

| Switch | v3.2 desktop | v3.3 desktop | v3.3 phone | v3.3 1.6 Mbps | v3.3 reduced |
|---|---|---|---|---|---|
| Aurum → Verdant | 0.02 | 1.07 | 1.02 | 1.00 | 1.27 |
| Verdant → Ashfall | 0.03 | 0.79 | 0.89 | 1.00 | 0.99 |
| Ashfall → Luminara | 0.11 | 0.87 | 0.69 | 0.96 | 1.00 |
| Luminara → Helios | 0.65 | 1.56 | 1.17 | 0.84 | 1.85 |
| Helios → Aurum | 0.32 | 0.92 | 0.86 | 0.84 | 1.00 |
| Three selections in 400 ms | luma 1.0 (black) | luma 11.6 (Luminara's own level) | luma 10.6 | luma 11.6 | poster |

Ratios below 1 in v3.3 come from the footage itself, for example Luminara's night corridor. They are not a dip: v3.3's lowest sample in every case sits inside the two films' own brightness range. After the rapid triple selection, the last selection (Luminara) was the World shown and proven playing in every mode. Time from selection to proven motion was 0.31–0.79 s in headless Chromium with the current media.

## 4. CVs

- **International CV** (primary, `CV/Jatin_Shinde_International_CV.pdf`, 94,943 bytes): linked from every general CV link: the Index menu, About, Contact "Download CV ↓", and the footer.
- **Creative CV** (`CV/Jatin-Shinde-CV.pdf`, 4,010,165 bytes): one discreet "Creative CV ↓" button next to it in Contact. It uses the same `.btn` style, with no badge or new layout.
- **Serving.** Both PDFs are the unmodified files on R2, served from the site's own origin by `vercel.json` rewrites to the public R2 URLs. Same origin means the browser honours the `download` filename.
  - `/cv/Jatin_Shinde_International_CV.pdf` → `https://pub-88341f47988743aba3154d2af5c6327e.r2.dev/CV/Jatin_Shinde_International_CV.pdf`
  - `/cv/creative/Jatin-Shinde-CV.pdf` → `https://pub-88341f47988743aba3154d2af5c6327e.r2.dev/CV/Jatin-Shinde-CV.pdf`
  - The Creative CV sits in its own folder so that its URL cannot collide, case-insensitively, with the old `/cv/jatin-shinde-cv.pdf`.
- **Old URL.** `/cv/jatin-shinde-cv.pdf`, used by v3–v3.2 and possibly by anyone who saved the link, now redirects (temporary) to the International CV. The old repository copy is deleted. It was byte-identical to the Creative CV, not the obsolete UK CV. `Jatin_Shinde_UK_CV_Premium.pdf` appears nowhere in the site or the configuration.
- **Headers.** `Content-Type: application/pdf`, `Content-Disposition: inline; filename="…"` with each file's exact name, `Cache-Control: public, max-age=300, must-revalidate`.
  - This project predates Vercel's April 2026 change, so external rewrites are not cached on Vercel's CDN. Every request comes from R2 (`x-vercel-cache: MISS` observed).
  - A replaced PDF on R2 therefore shows up within 5 minutes at most, the browser's own cache window.
- **Fetched only on request.** The page makes no PDF request until a visitor clicks (checked: 0 PDF requests before the click).
- **Verified.**

  | Check | Result |
  |---|---|
  | R2 files vs the files you attached | byte-identical (SHA-256 `0876e0fd…d32b` International, `86cde7d8…3f71` Creative) |
  | Contents | International: 2 pages; Creative: 1 page. Both show `jatinshinde118@gmail.com` and `imaginatorstudio.com`, the same address the site uses. Both also contain your phone number: your choice in the PDFs; it is not in the page text (checked) |
  | Preview deployment | International: 200, `application/pdf`, 94,943 bytes, filename header `Jatin_Shinde_International_CV.pdf`. Creative: 200, `application/pdf`, 4,010,165 bytes, `Jatin-Shinde-CV.pdf`. Old URL: lands on the International CV |
  | Click test, Chromium desktop and phone emulation | each button downloads the correct file under its exact name (`Jatin_Shinde_International_CV.pdf`, `Jatin-Shinde-CV.pdf`) and the same byte count |
  | iPhone Safari / Android Chrome | **not tested on devices.** iOS Safari shows a same-origin PDF with a `download` attribute in its viewer with a Download/Share option; Android Chrome downloads it. Please confirm on your phone (launch checklist) |

## 5. World navigation labels

The labels sit directly on the footage.
- **Measured before** (`qa/v33/navcontrast.cjs`, text against the median background behind it): desktop inactive 2.25:1; phone inactive 1.46:1 and phone active 1.83:1. Over bright skies they were hard to read.
- **Change.** Same type, size, position and colours:
  - resting opacity 0.42 → 0.62, so the active label (1.0) still stands out;
  - a soft text shadow;
  - a shapeless radial darkening behind the desktop column;
  - on phones, a soft band behind the label row that continues the HUD scrim, transparent at the top so no edge shows.

| | v3.2 | v3.3 |
|---|---|---|
| Desktop, active label, min / median | 3.27 / 4.33 | 4.17 / 4.34 |
| Desktop, inactive labels, median | 2.25 | 2.71 |
| Phone, active label, median | 1.83 | 3.12 |
| Phone, inactive labels, median | 1.46 | 2.39 |

Screenshots: `qa/v33/results/nav-v3.2/`, `nav-v3.3/`.

**Still open.** Inactive labels over bright sky on phones remain below 3:1. Going further means darkening more of the artwork's sky, or making inactive labels nearly as bright as the active one, which loses the "current World" cue. That is a design decision for you, so I stopped here.

## 6. Regression, performance and per-browser QA

**No physical phone, tablet or Mac was used.** Everything below ran in this cloud container:
- Chromium (Playwright build), Firefox 155 and WebKit 26.6 (Playwright's Linux builds), all headless.
- Phone sizes are emulated: 390×844 portrait and 844×390 landscape, with touch.
- No GPU, so video is decoded in software and WebGL is software-rendered (Chromium) or unavailable (Firefox).
- Linux WebKit uses GStreamer for media, not the AVFoundation stack of Safari on iPhone and Mac.

Treat these results as strong evidence that the code is right, not as proof of how your iPhone behaves.

### Worlds playback: frames actually presented

Distinct frames presented per second of media, over 4 s of each World (`qa/v33/cadence.cjs`, counted with `requestVideoFrameCallback`). 25 is full rate; v3.2's Verdant measured 6.46 the same way. Waits are `waiting` events, the browser running out of data. Chromium figures are with warm jsDelivr and Vercel caches; the cold first pass is in the note below.

| Browser | Device | Aurum | Verdant | Ashfall | Luminara | Helios | Waits | Dropped |
|---|---|---|---|---|---|---|---|---|
| Chromium | desktop 1080 | 24.5 | 25.0 | 24.8 | 24.0 | 21.8 | 0 | 2–9 % |
| Chromium | phone portrait | 25.3 | 25.3 | 25.3 | 24.5 | 25.3 | 0 | 0 |
| Chromium | phone landscape 720 | 25.3 | 25.3 | 24.8 | 24.5 | 25.3 | 0 | 0 |
| Firefox | desktop 1080 | 11.9 | 12.1 | 11.7 | 12.1 | 12.0 | 0 | 29–37 % |
| Firefox | phone portrait | 21.8 | 22.7 | 22.0 | 22.2 | 22.0 | 0 | 0 |
| Firefox | phone landscape 720 | 22.2 | 22.0 | 22.5 | 21.2 | 22.7 | 0 | 0 |
| WebKit | all three | see note | | | | | 0 | 0 |

- **Cold first load (Chromium).** On the very first request after the films were committed, jsDelivr had to fetch each file from GitHub. Time from selecting a World to proven motion was 0.3–4.3 s; the poster covered that gap. With warm caches it was 0.01–0.27 s on desktop and 0.27–1.8 s on phones.
- **Firefox desktop at about 12** is this container's software decoder running out of CPU at 1920×1080: 29–37 % of frames were dropped, and the browser never ran out of data. At 720p and in portrait the same Firefox presents 21–23 frames per second with none dropped. Desktop Firefox with hardware decoding is not expected to show this, but I could not measure it.
- **WebKit.** The frame callback is unreliable in this build, and position resets make the media clock jump back. The ratio therefore swings from 2.7 to 2,525 while the video decodes normally. The decoder's own counter (`totalVideoFrames`) shows Verdant 720 decoding 25 frames per second, and the controller's state was correct: selected World on top at full opacity, previous World paused and released. I do not count WebKit's cadence numbers as evidence either way.

### Transitions
Measured again on the final build. Darkest moment relative to the darker World, 1.0 = no dip:

| | A→V | V→As | As→L | L→H | H→A | Rapid triple selection |
|---|---|---|---|---|---|---|
| Desktop | 1.03 | 0.82 | 0.71 | 1.22 | 0.88 | Luminara shown and playing |
| Phone | 1.01 | 0.90 | 0.68 | 1.17 | 0.85 | Luminara shown and playing |
| Reduced motion | 1.76 | 1.00 | 1.05 | 1.57 | 1.00 | poster, no video (by design) |

The 0.68–0.71 on Ashfall→Luminara is Luminara's own near-black corridor at the start of its film (luma about 10 against 15 a few seconds later), not a dip.

### Opening (unchanged controller, checked again)
- **Desktop scrub.** The wheel moved through the whole Opening forwards, then in reverse.
  - Once scrolling stopped, the video sat within 0.03 s of its target forwards and exactly on target in reverse.
  - Sequence1.mp4 from R2, as in v3. No waits.
- **Fast scroll.** 40 large wheel steps down through the whole page, then back up to the top: no page errors. At the top the Opening shows its first frame in scrub mode, not black (luma 15.8).
- **Phones.**
  - The Opening plays the light derivative: 172 frames in 5.7 s portrait, 171 landscape, no waits.
  - After a simulated background and return (visibility hidden, then shown), it resumed: 86 frames in 2.85 s.
  - With autoplay blocked, the Opening shows its frame with the play button, never black.
- **Rotation.** Portrait → landscape switched the Opening from the portrait file to the 720 file, and it kept playing (luma 16.9, not black).
- **Reduced motion.** The Opening is a still image, the Worlds show posters, and nothing autoplays.
- **Off-screen.** Both World videos and the Opening pause when scrolled away, and resume on return.

### Sections 00–08

| Suite | Chromium desktop | Chromium phone | Firefox desktop | Firefox phone | WebKit desktop | WebKit phone |
|---|---|---|---|---|---|---|
| Sections 02–08 (`sections.cjs`: 14 Before/After comparisons by drag and keys, all 11 Commercial films, Private AI demo, Archive filters, JON, contact, LinkedIn, CV links, exact CV bytes and filenames, footer) | 26/26 | 26/26 | 25/26 | 25/26 | 25/26 | 25/26 |
| Journeys (`interact.cjs`: load order, Opening, Worlds order and switching, skip buttons, no snap-back, ComfyUI tabs and Salamander load/release, Index → Archive, signature, Return to the beginning) | 21/21 | 20/20 (portrait), 20/20 (landscape) | | | | |
| Reduced motion journey | 22/22 | | | | | |

The failures are environment-specific:
- **Firefox: "JON renders".** Firefox in this container cannot create a WebGL context ("Exhausted GL driver options"). JON shows its designed fallback, "3D viewer unavailable on this device". JON renders in Chromium.
- **WebKit: Pepsi and 911 Commercial.** Both films play, but at about 2.5 s Linux WebKit's media position jumps back to the start with no seek event. The page never seeks these videos.
  - It happens only to the two largest files (Pepsi 10.2 MB at 1080p; 911 Commercial 113 MB for 20 s). The other nine films and Chromium are unaffected.
  - I believe it is a GStreamer quirk. **Please check these two on your iPhone.**
- **A WebKit test-timing problem, fixed in the test (not the site).** WebKit's loader finishes about 0.6 s later than Chromium's (3.05 s vs 2.45 s), and the test started dragging the first Before/After sliders before the loader had cleared. The test now waits for the loader; all 14 sliders then pass.

Page errors: none in any run.

### Rotation while on the Worlds
In emulation, turning a phone from portrait to landscape at the Worlds left the page scrolled to a different place (Worlds 1,800 px above the screen), so the World correctly paused as off-screen.
- v3.2 behaves identically, so this is not a v3.3 change. It is probably the emulator keeping the same pixel offset while the page's height changes. A real phone normally keeps your place.
- Once back on the Worlds, the controller had already switched to the landscape file and played it, and the next World too.
- Please try rotating on your phone (checklist).

## 7. Unresolved issues and what would resolve them

| Issue | Status | What resolves it |
|---|---|---|
| World motion is interpolated, not rendered | all five at 25 fps, rendered frames untouched | native 25 fps frames (section 1 table) |
| Verdant dragon wingbeat softer than the rendered frames | judged acceptable, flagged for you | your call: keep, or `original` for Verdant (one line in `tools/v33/smooth-default.json`), or native frames |
| Ashfall deer pass (0.64 s) plays at 6.25 fps | deliberate, to avoid ghosting | native Ashfall frames 33–49 |
| Phone inactive World labels about 2.4:1 over bright sky | improved from 1.46, not 3:1 | design decision (section 5) |
| 911 Commercial is 113 MB for 20 s | unchanged: it is your R2 file | optionally, a web encode (about 8 Mb/s would be about 20 MB); only with your go-ahead |
| WebKit position reset on Pepsi/911 | Linux WebKit only, not reproducible elsewhere | check on iPhone |
| Rotation at the Worlds | same as v3.2; emulator only | check on iPhone |
| No physical device testing | stated throughout | your iPhone pass (launch checklist) |
| InfiniteTalk captions | not started (needs a transcript) | transcript |

## 8. Before / after summary

| | v3.2 | v3.3 |
|---|---|---|
| World motion | 6.25 distinct frames per second (6.46 measured) | 25 (Chromium phones 24.5–25.3; desktop 21.8–25.0) |
| World switch | 0.75 s dip through black (darkest 0.02–0.65) | crossfade, darkest 0.68–1.22 of the footage's own level |
| World files | five R2 masters, 133.6 MB | 15 files in three sizes; the phone portrait set is 41 MB for all five Worlds |
| CVs | one PDF (`/cv/jatin-shinde-cv.pdf`) | International (primary) + Creative; old URL redirects |
| Nav label contrast, phone active | 1.83:1 | 3.12:1 |

