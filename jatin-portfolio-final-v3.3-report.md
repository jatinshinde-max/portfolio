# Jatin Shinde portfolio, v3.3 report

> **Draft, in progress.** Sections 1–2 (motion and media) and the regression summary are added when all five Worlds are rendered and measured.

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
| Helios | HELIOS_TIME | HELIOS_DETAIL | HELIOS_INSPECTED | HELIOS_VERDICT |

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
- HELIOS_CLIP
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
| Helios | HELIOS_1080 | HELIOS_720 | HELIOS_PORTRAIT |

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
- **Seeking and byte ranges.** Range requests return `206 Partial Content` with `Accept-Ranges: bytes` (HOSTING_CHECK).
- **Hosting.** HOSTING_NOTE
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

<!-- REGRESSION -->
