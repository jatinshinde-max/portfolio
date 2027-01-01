# Jatin Shinde portfolio: v3.2 report (media regression fix)

**Preview:** https://portfolio-p9cf-dt8zeppv2-jatin-shinde-s-projects.vercel.app/ (`dpl_7ZivDit7paCGPvGufJAibotocG8i`, commit `69d7d35`, branch `claude/busy-volta-5rtmib`). Like the earlier previews, it is behind Vercel sign-in.

Checked live:
- `/` returns 200 with `data-build="v3.2"`.
- `/assets/media/v32/*` posters and the Opening stills return 200 as `image/webp`.
- Every phone video URL v3.2 uses (jsDelivr) returns **206**, `video/mp4`, with the moov atom at the front.
- Every R2 video URL v3.2 uses returns **206**, `video/mp4`.

**Status:** v3.2 is a separate review candidate. It has **not** been promoted to imaginatorstudio.com and will not be until you approve.

**Kept unchanged:**
- v3.1 (`jatin-portfolio-final-v3.1.html`) and v3 (`jatin-portfolio-final-v3.html`) are untouched and still deploy with the branch.
- R2 masters are untouched; nothing was overwritten.

**Testing, stated plainly:**
- Every measurement below comes from headless **Chromium** in a cloud container, with real R2 and jsDelivr media.
- **No physical iPhone or Android phone was used.**
- Firefox and WebKit are not installed in this container, so they were not run.
- Phone results are Chromium emulation (390/360/430 px, landscape, touch, iPhone user agent). That is not iOS Safari: Chromium does not reproduce your iPhone's black Opening, even on v3.1. The iPhone root causes in section 2 come from reading the v3.1 code against documented iOS Safari behaviour, not from a reproduction.

---

## 1. Results at a glance

Playback was measured on the selected video, never inferred from HTTP 200, a poster, `readyState` or a CSS class. Each row records:
- **Advanced:** `currentTime` advance in the window;
- **Frames:** frames actually presented (`requestVideoFrameCallback`);
- **State:** paused or playing;
- **Waits:** `waiting` events;
- **Shots:** screenshots ~300 ms apart, counted as black (luma < 8) and as changing (vs. the previous shot).

Windows are 5 s for the Opening and 4 s for each World, taken after the designed dip.

**Phone (390 × 844, touch, iPhone UA):**

| Item | v3 | v3.1 (rejected) | **v3.2** |
|---|---|---|---|
| Opening plays | 5.78 s · 173 fr | 5.68 s · 171 fr (Chromium only; black on your iPhone) | **5.83 s · 175 fr**, 0/20 black |
| Opening after background → return | paused, 0 fr | paused, 0 fr | **2.96 s · 88 fr** |
| Aurum | 4.57 s · 28 fr | **0 s · 0 fr, paused** | **4.86 s · 30 fr** |
| Verdant | 4.58 s · 28 fr | **0 s · 0 fr, paused** | **4.82 s · 30 fr** |
| Ashfall | 4.59 s · 28 fr | **0 s · 0 fr, paused** | **4.75 s · 29 fr** |
| Luminara | 4.58 s · 29 fr | **0.03 s · 1 fr, paused** | **4.54 s · 29 fr** |
| Helios | 4.71 s · 29 fr | **0 s · 0 fr, paused** | **4.55 s · 29 fr** |
| Rapid taps 1,3,2,4,0,3 | plays the right world | **paused** | **Luminara plays, 3.44 s** |
| Off screen → back | pause → resume | pause → resume | pause → **resume 2.84 s** |
| Black shots, all World windows | 0 | 0 (frozen frames instead) | **0**, every shot changing |

**Desktop (1440 × 900):**

| Item | v3 | v3.1 (rejected) | **v3.2** |
|---|---|---|---|
| Opening controller | v3 scrub | rewritten scrub, GOP-6 file | **v3 scrub restored** |
| Scroll down: mean / p95 lag, settle | 0.30 / 0.40 s, 242 ms | 0.31 / 0.40 s, 257 ms | **0.31 / 0.40 s, 270 ms** |
| Scroll up: mean / p95 lag | 0.35 / 0.77 s | 0.07 / 0.13 s | **0.32 / 0.77 s** (same as v3) |
| Worlds 2–5 after a click | all play | **shown paused** (0 frames, 15/15 frozen) | **all play**, 5.3–5.6 s · 34–35 fr each |
| Rapid clicks | correct world plays | **both layers paused, 12/12 black** | **Luminara plays, 3.97 s** |
| Back on screen | resumes | **black** | **resumes, 3.26 s** |

**Landscape phone (844 × 390):** the Opening now plays (5.73 s · 172 fr, resumes after background). All five Worlds play (4.56–4.69 s each).

**All runs:** 0 page errors.

**Side-by-side screenshots:** `qa/v32/screens/sheet-mobile.jpg` and `sheet-desktop.jpg` (top row v3.1, bottom row v3.2).

**Recordings (headless, real media):** `qa/v32/recordings/v32-mobile.mp4`, `v32-desktop.mp4`, `v31-mobile.mp4`, `v31-desktop.mp4`.

---

## 2. Root causes

### Opening on your iPhone: black, typography only (v3.1)
1. **Playback waited for a buffering estimate that iOS never satisfies.**
   - v3.1 only called `play()` once its own `S.ready` flag was set, based on how fast `buffered` grew.
   - iOS Safari ignores `preload` and downloads almost nothing until `play()` is called, so `buffered` never grew, `S.ready` stayed false and `play()` was never called.
   - This is a deadlock in the code, independent of network speed.
2. **The loader seeked the video before it had played.**
   - On `loadedmetadata`, the loader set `currentTime = 0.001` on every device.
   - Once `currentTime` is set, iOS stops drawing the `poster` attribute and shows the decoded frame instead. No frame had been decoded, so the element painted black.
   - The Opening relied on the poster attribute alone, so nothing else covered it.
3. **Possible contributor:** v3.1 served the phone Opening from the preview's own origin, which is behind Vercel sign-in. iOS media requests do not reliably carry that session cookie.

### Opening on desktop: lag (v3.1)
- v3.1 replaced v3's proven controller and source with a coalescing seek controller and a locally hosted GOP-6 encode.
- In this headless setup the two measure alike (table above), so your v3.1 lag did **not** reproduce here. Software decoding and a local file are not your machine and network.
- As you asked, v3.2 returns desktop to v3's exact controller and source.

### Worlds: phones don't play; desktop shown paused (v3.1)
1. **The selected video was paused by its own transition.** The function that hid the previous world (`hideVideos()`) paused every video, including the one just started; the reveal then showed it paused. This is the 0-frame, 15/15-frozen result above.
2. **Readiness was guessed, not proven.** It came from `readyState` and a `live` class, not from frames advancing. A paused video counted as "live", which is also why the earlier automated QA passed.
3. **Inactive layers covered the poster** (z-index 2 above the poster's 1), so a stale or paused frame sat on top.
4. **`#t=` fragments in the URLs** caused extra seeks on start.

### Worlds on desktop: "unnaturally slow" (all versions)
- This is the cadence of the source frames, not the playback speed; see section 4.

---

## 3. What v3.2 changes

Built by `python3 tools/v32/build.py` from v3.1, using exact-string edits only, so nothing outside the list below moved.

**Preserved from v3.1:**
- visual identity, Worlds order (Aurum, Verdant, Ashfall, Luminara, Helios), Sections 02/03 and their skip buttons;
- ComfyUI order (Trellis, MiniMax, InfiniteTalk) and the Salamander viewer;
- the current JON;
- compact layout, closing signature and Return to the beginning;
- Private AI Systems presentation and its wording;
- all content, contact, CV and social links.

| Area | v3.2 |
|---|---|
| **Desktop Opening** (mouse/trackpad) | v3's scroll-scrub controller and v3's R2 `Sequence1.mp4`, restored verbatim. The loader keeps v3's first-frame seek on these devices only. |
| **Phone/tablet Opening** (touch, either orientation) | A real still image (`<picture>`: portrait / landscape posters) sits above the video and is removed **only after** the video proves playback: ≥ 2 distinct presented frames and `currentTime` advancing while not paused. |
| | Muted, `playsinline`, `autoplay`, `loop`; `play()` is called directly, with no buffering gate and no full download. |
| | Source: H.264 High, yuv420p, moov-first derivatives: portrait 608 × 1080 or landscape 720p, served from jsDelivr pinned to commit `6af3b14`, with the R2 master as a fallback. |
| | If the browser refuses autoplay, a discreet circular **play button** appears (labelled "Play the opening film"). |
| | Recovers after background, lock, tab switch, bfcache return and rotation (source swaps with the still shown). |
| | Pauses off screen. |
| | Reduced motion: still image only, no video requested. |
| | The sticky stage uses the large-viewport unit, so the address bar collapsing does not break it. |
| **Worlds** | The selected video is never paused. |
| | `play()` promises are handled, and success means frames advancing, not a flag. |
| | The poster stays on top until then; inactive layers sit below it. |
| | The latest selection always wins; off-screen pause and on-screen resume. |
| | A play button appears if autoplay is refused; reduced motion shows posters plus the play button. |
| | Phones: 608 × 1080 portrait derivatives (jsDelivr) with R2 fallback. Desktop: R2 masters. |
| | The next world preloads 4 s after the current one plays (desktop) or once it is fully buffered (phones); skipped on Save-Data/2G. Only two video elements exist, so never more than two films load. |
| | `playbackRate` is 1. Swipe, mouse and arrow keys work as before. |
| **Posters** | `assets/media/v32/world-0N-poster(-portrait).webp`, each the first frame of its film. **Luminara** starts near black (luma 4–7 for its first 4 s), so its poster is frame 53, a lit torch corridor, so no still is black. 10 files, ~1 MB. |
| **Section 03** | Muted labels raised to 50 % white (spec labels, tick buttons, "Scroll to advance · Select to screen", "Esc · ← → in viewer"). |
| | Film buttons' accessible names now include their visible caption and the 4K/HQ note. |
| | The name mark reads "(back to top)" to screen readers. |
| | No visual identity change. axe: **0 violations** desktop and mobile (was 3 / 1). |
| **Hosting** | `/` rewrite → v3.2 in `vercel.json`. Preconnects for R2 and jsDelivr. |

**Files changed:**
- `jatin-portfolio-final-v3.2.html` (generated) and `vercel.json`;
- `tools/v32/` (`build.py`, `opening.js`, `worlds.js`, `media.css`);
- `assets/media/v32/` (10 posters);
- `qa/v32/` (suites, results, screenshots, recordings).

**Video files:** no new video files; the phone derivatives are the v3.1 ones already in the repo, now served by jsDelivr.

---

## 4. Worlds speed: what the evidence says

- **The original R2 frames are 6.25 fps.**
  - `world-0N/frame_0001.webp` on R2 (uploaded 19 May 2026, the oldest copy) is an animated WebP with every frame held exactly **160 ms**: 6.25 fps = 25 fps ÷ 4.
  - That matches the project notes ("sampled from 1000+ JPEGs, every 4th").
- **Frame counts and real-time durations:**

  | World | Frames | Duration |
  |---|---|---|
  | Ashfall (world-01) | 111 | 17.76 s |
  | Luminara (world-02) | 166 | 26.56 s |
  | Verdant (world-03) | 124 | 19.84 s |
  | Helios (world-04) | 179 | 28.64 s |
  | Aurum (world-05) | 375 | 60.0 s |

- **History.** In October the playback rate went 0.65 → 0.4 → 0.2. The commits assumed 24 fps sources ("too brief at real-time speed"); treating every-4th-frame samples as 24 fps had played them 3.84× too fast.
- **Conclusion.** At `playbackRate 1` the camera moves at its real-time UE5 speed. What reads as "slow" is the **cadence**: each picture is held for 160 ms, so motion steps instead of flowing.
  - A 4× rate would make the camera race.
  - A 30 fps re-encode only duplicates frames.
  - Neither creates the missing frames, so v3.2 does neither.
- **Review aid:** `?worldrate=1.5` (0.25–4) on the preview lets you try other speeds without a rebuild. It does not change the default.

**What would make the Worlds genuinely smooth:** the full-rate frames, which this repo and R2 do not contain.

| World (R2 name) | Needed | Native rate | Resolution | Duration | Put it at |
|---|---|---|---|---|---|
| Aurum (`world-05`) | full JPEG sequence or a UE5 re-export | 25 fps (please confirm) | 1920 × 1080 | 60.0 s (~1,500 frames) | R2 `world-previews-full/world-05/` |
| Verdant (`world-03`) | same | 25 fps | 1920 × 1080 | 19.84 s (~496 frames) | `world-previews-full/world-03/` |
| Ashfall (`world-01`) | same | 25 fps | 1920 × 1080 | 17.76 s (~444 frames) | `world-previews-full/world-01/` |
| Luminara (`world-02`) | same | 25 fps | 1920 × 1080 | 26.56 s (~664 frames) | `world-previews-full/world-02/` |
| Helios (`world-04`) | same | 25 fps | 1920 × 1080 | 28.64 s (~716 frames) | `world-previews-full/world-04/` |

- **Accepted formats:** JPEG/PNG sequences, ProRes, or a high-bitrate H.264 MP4. Any folder name works; tell me where they are.
- **What I'll produce:** desktop 1080p and phone 608 × 1080 H.264 encodes (yuv420p, faststart, 1 s GOP), under new versioned names. The current files stay untouched.
- **Size caveat:** a full-rate Aurum at desktop quality will be well over jsDelivr's 20 MB limit, so it needs to live on R2.

---

## 5. Full-site QA (v3.2)

| Check | Result |
|---|---|
| **Interaction suite**, 6 configurations (desktop, 390, 360, 430, landscape, reduced motion): Worlds order and keys/swipe; Opening source per device; skips 02 → Commercial and 03 → ComfyUI (with no snap-back); chapter indicator; ComfyUI order and default Trellis; Salamander GLB requested only at Section 04 and released/rebuilt on tab changes; MiniMax/InfiniteTalk play and pause; Commercial on revisit; Index → Archive; signature; Return to the beginning | **20–22 checks per configuration, all pass** |
| **Before/After:** all 14 comparisons reached across the 4 sets; images load; drag (mouse and touch) and arrow keys move every divider | pass (desktop + phone) |
| **Commercial:** all **11 films** play in the viewer (≈1.5 s advance in 1.5 s each, 11 distinct titles); pause/resume; sound toggle on films with audio, disabled control on films without; Esc closes and releases the video | pass (desktop + phone) |
| **Private AI Systems:** demo generates copy, is labelled simulated, and the page reveals no private implementation details | pass |
| **Archive:** Selected 12 / All 57 / Renders 13 | pass |
| **JON:** renders (WebGL) | pass |
| **Contact:** copy address (clipboard verified); LinkedIn opens in a new tab with `noopener`; CV returns the PDF and downloads; footer present; no phone number anywhere on the page | pass |
| **No WebGL:** Salamander and JON show their fallbacks, no errors | pass |
| **Opening and Aurum media unreachable** (derivative *and* R2 both blocked): real still / Aurum poster shown (not black), Verdant still plays, no errors | pass (desktop + phone) |
| **Slow 3G phone** (1.6 Mbps, 150 ms): Opening still visible before the loader exits (6.7 s, cold cache); Opening plays straight after; Aurum poster immediately and playback at 13.9 s (1 wait, no full-download gate) | pass |
| **Autoplay refused:** play buttons appear, the last real frame stays, and a tap plays | pass |
| **Reduced motion:** still and posters only, no autoplay; the play button starts a world | pass |
| **axe-core**, desktop + phone | **0 violations** |

**Results and scripts:**
- Raw results: `qa/v32/results/*.json`.
- Scripts: `qa/v32/playback.cjs`, `interact.cjs`, `sections.cjs`, `failure.cjs`, `a11y.cjs`, `capture.cjs`, `analyse.py`, `lag.py`, `summarise.py`.

---

## 6. Limitations

- **No real-device testing.** No iPhone or Android phone was available. iOS Safari behaviour is designed for, not measured. Please test the preview on your iPhone (checklist below); that is the deciding test.
- **Chromium only.** Edge uses the same engine but was not run separately; Firefox and WebKit were not run.
- **Desktop Opening.** Your v3.1 lag did not reproduce headless. v3.2 restores v3 as instructed, but I cannot confirm the feel on your machine.
- **Worlds cadence.** It remains 6.25 fps until full-rate frames are supplied (section 4).
- **R2 access.** There are no R2 write credentials here, so new media went to the repo (served via Vercel or jsDelivr) rather than R2.

---

## 7. Please check on your iPhone (and a desktop)

1. Open the preview (signed in to Vercel) in Safari.
2. **Opening:** the tree-in-the-cave image is visible immediately (never black) and starts moving within a few seconds. If a small round play button appears instead, tap it.
3. **Background test:** lock the phone, unlock, and return; switch apps and come back. The Opening keeps playing or resumes.
4. **Rotate** to landscape and back. The film continues and is never black.
5. **Worlds:** scroll down. Aurum plays. Tap each world; each starts within about a second and keeps moving. Swipe left and right. Scroll past and back; it resumes.
6. **Desktop:** the Opening scrubs with the scroll as it did in v3, and all five Worlds play when clicked.
7. Optionally, compare `?worldrate=1.5` or `2` on desktop to judge speed.

If anything fails, a screen recording from the phone is the most useful thing to send.
