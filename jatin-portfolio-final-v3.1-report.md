# Jatin Shinde portfolio: v3.1 report

**Preview:** https://portfolio-p9cf-9beip94as-jatin-shinde-s-projects.vercel.app/ (`dpl_6fwfXj479965ytAmLsmYyW4Udy5T`, commit `6af3b14`, branch `claude/busy-volta-5rtmib`). It is behind Vercel sign-in like the earlier previews. Checked live: `/` returns 200 with `data-build="v3.1"`, `/assets/media/*` return 200, and `/jatin-portfolio-final-v3.html` still serves v3.

**Status:** v3.1 is a separate review candidate. It has **not** been promoted to imaginatorstudio.com.

v3 (`jatin-portfolio-final-v3.html`) is unchanged and remains the rollback. v2 and `index-legacy.html` are also unchanged.

- **File:** `jatin-portfolio-final-v3.1.html`, served at `/` on this branch's previews through the `vercel.json` rewrite.
- **v3 on the same preview:** still reachable at `/jatin-portfolio-final-v3.html`.
- **Build:** `python3 tools/v31/build.py`. It applies exact-string edits to v3, so nothing outside the listed changes moved.
- **Testing:** all numbers below come from headless Chromium in a cloud container: real R2 media, scripted scroll, wheel and touch, and Chrome DevTools network/CPU throttling. **No physical phone was used.**

---

## 1. What changed

| # | Request | Done |
|---|---|---|
| 1 | ComfyUI order | Tabs are now **01 · 3D Pixal3D / Trellis2** (default), **02 · Film MiniMax H3 Long Video**, **03 · Video Wan InfiniteTalk**. Tab and panel IDs, ARIA links, case-study numbers, graph/output mappings, video mappings and the Salamander build/dispose index were all rewired. Lookups go by case name (`trellis` / `minimax` / `infinitetalk`), not by position. Arrow, Home and End keys follow the new order. |
| 1 | Salamander lazy | The GLB is not requested during page load; it is requested once Section 04 comes into view (verified on all six test configurations). Viewer, materials, lighting, orbit, zoom, reset and expand are unchanged. Switching to MiniMax releases the WebGL context; Home rebuilds it. |
| 1 | Videos | MiniMax and InfiniteTalk keep their native aspect ratios (InfiniteTalk 832 px wide) and their sound controls. They load only when their tab is opened. |
| 2 | Closing | "Fin." is gone. It is replaced by a single signature line, "*Jatin Shinde* — CGI & VFX ARTIST", and a **Return to the beginning ↑** button. The duplicate name and the empty end space are removed. Contact, email, LinkedIn, CV and footer are unchanged. Return pauses every video, resets the Opening, lands at the top and moves keyboard focus to the name mark. |
| 3 | Worlds order | **Aurum, Verdant, Ashfall, Luminara, Helios**. Aurum is the first heading, poster, video, accent and preload target. Buttons, numbering, progress bars, arrow keys and swipe all follow the new order. The R2 folders and files are unchanged (Aurum is still `world-05`). |
| 4 | Opening performance | Diagnosed and fixed (section 2). |
| 5 | Worlds performance | Diagnosed and fixed within what the source frames allow (section 3). |
| 6 | Skip buttons | **Skip to Commercial CGI ↓** sits in the Section 02 footer and **Skip to ComfyUI ↓** in the Section 03 header. Both are 44 px tall, mono caps and outlined. They work mid-pin, pause the skipped section's videos, kill scroll snapping, update the chapter indicator, leave room for the HUD, and allow scrolling back afterwards. The transition is a 0.2 s cut through black; with reduced motion the jump is instant. Index-menu links now use the same jump instead of a long smooth scroll. |
| 7 | HUD overlap | Once the visitor is past Section 03, a near-opaque band (94–97 %) sits behind the HUD, so headings such as "Let's make" pass under it instead of colliding with the name. |
| 8 | Preserved | Visual design, ComfyUI capability text, the private-systems presentation and its confidentiality wording, the simulated demos, the optimised Salamander, the gallery, the CV, and the **current JON** (`?jon=quad` is still only a candidate). |

## 2. Opening (Section 00): diagnosis and fix

**What the measurements showed**
- **The file.** `Sequence1.mp4` is 1920 × 1080 H.264 at 30 fps, 16 Mbps, 16 MB, with a keyframe every 30 frames.
  - Faststart was already fine.
  - Every backward scroll step forced the decoder back to the previous keyframe: up to 29 hidden frames decoded per visible frame.
- **Desktop controller.**
  - v3 issued a new `currentTime` seek every animation frame, even while the previous seek was still pending: 13–18 overlapping seeks per slow backward pass.
  - It decoded 1,150 frames to show a 240-frame clip.
  - On fast scrolls, the picture trailed the scroll position by 1.3–1.6 s on average (2.7 s at p95).
- **Phones (the stutter you saw).** v3 played the same 16 Mbps file directly. On a 4 Mbps connection it cannot download as fast as it plays, so it played, froze and played again:
  - 9 `waiting` stalls;
  - 4.75 s frozen while nominally playing;
  - only 1.9 s of the 8 s clip shown by the time the visitor had scrolled through the section;
  - no poster, so the stalls looked black or frozen.

**What v3.1 does**
- **New derivatives in `/assets/media/`.** Same 240 frames, same 30 fps, same picture; specs in `qa/v31/media.md`.
  - Desktop: 1080p with a keyframe every 6 frames and no B-frames, 9.5 MB (SSIM 0.992 against the master).
  - Phones in portrait: a 608 × 1080 centre crop, exactly the area `object-fit: cover` shows on a portrait screen, 4.5 MB.
  - Phones in landscape and Save-Data: 720p, 2.8 MB.
  - Posters: 72 KB and 42 KB.
- **Desktop.** Scroll still scrubs the video.
  - Only one seek is in flight at a time; new targets are queued and coalesced.
  - Forward motion uses playback rate, as in v3.
  - The video loop runs only while the section is on screen.
- **Phones.** The scrub is replaced by plain playback.
  - The poster shows first.
  - Playback starts only when the measured download speed says the clip will not stall.
  - It speeds up to at most 2× only when the visitor scrolls ahead and the clip is fully buffered.
  - It holds the last frame at the end and replays when the visitor returns to the top.
- **Reduced motion.** The poster only (the still first frame).
- **Failures.** A failed video, or autoplay refused, leaves the poster on screen, never black (verified by blocking the file).

**Measured: v3 → v3.1** (same harness, same network profiles)

| Desktop Opening | v3 | v3.1 |
|---|---|---|
| Bytes for the Opening video | 15.3 MB | 9.5 MB |
| Frames decoded across the whole test | 1,150 | 594 |
| Overlapping seeks, slow backward pass (1× / 4× CPU) | 13 / 18 | **0 / 0** |
| Frames shown per 45 backward steps | 38 | **45** |
| Seek time p50 / p95 (1× CPU) | 82 / 121 ms | 34 / 46 ms |
| Seek time p50 / p95 (4× CPU) | 77 / 122 ms | 42 / 55 ms |
| Fast forward scroll: picture lag, mean / p95 | 1.3 / 2.7 s | 0.6 / 1.4 s |
| Fast backward scroll: picture lag, mean / p95 | 1.6 / 2.7 s | 0.7 / 1.3 s |

| Phone Opening (4× CPU throttle) | v3 | v3.1 |
|---|---|---|
| 4G (4 Mbps / 80 ms): file | 1920 × 1080, 16 Mbps | 608 × 1080, 4.7 Mbps |
| 4G: stalls (`waiting`) | 9 | 3 |
| 4G: time frozen while "playing" | 4.75 s | 0.75 s |
| 4G: frames actually shown | 54 | 172 |
| 4G: clip position at the end of the scroll test | 1.9 s of 8 | 5.6 s of 8 (keeps playing to the end) |
| 3G (1.6 Mbps / 150 ms): what the visitor sees | stuttering video, 6.25 s frozen, 18 frames | the still poster, 0 s frozen; the video waits until it can play through |
| Loader finished, 4G / 3G | 3.9 / 9.2 s | 3.5 / 7.7 s |

## 3. Worlds (Section 01): diagnosis and fix

**The source cadence is the main limit, and v3.1 does not hide it.**
- All five R2 preview videos are 6.25 fps.
- Each one's frame count matches the number of sampled `frame_NNNN.webp` files on R2 (111, 166, 124, 179 and 375 frames).
- They were built one video frame per sampled image, so the 6.25 fps cadence is the source, not a playback fault.
- v3.1 plays these genuine frames at their real rate. There is no frame duplication, no blending, no ghosting and no camera drift.
- Re-encoding them at 30 fps would only repeat frames, so that was not done and is not claimed.

**The other causes, measured separately:**
- **Download weight on phones.** Phones streamed the 1080p masters, 4.4–10.4 Mbps.
  - On the 4G profile, the first world never showed its first frame within 45 s (a test timeout).
  - Switches took 1.1–5.5 s plus one timeout, with 0.6–3.2 s of black.
- **Sparse keyframes.** World-01 and world-04 have a single keyframe; Aurum has two in 60 s. On phones, v3.1's portrait files have a keyframe every 13 frames (about 2 s).
- **JS and transition bug.** v3 dropped any click that came within 160 ms of the previous one.
  - Rapid clicks ended on the wrong world: the six-click test expected world 3 and got world 1.
  - Superseded transitions were not cancelled.
- **Not the cause on desktop:** decoding. The 1080p world videos dropped 0 frames in both versions.

**What v3.1 does**
- **Phones in portrait** get 608 × 1080 crops of the same frames at 6.25 fps, 1.5–2.6 Mbps. Desktop keeps the R2 masters, because re-encoding at 1080p could not make them meaningfully smaller without visible loss.
- **A transition queue in which the latest choice wins.** Every step checks whether a newer selection arrived and abandons itself if so. Fades always settle, even when interrupted.
- **Same-frame start.** Each video starts on exactly the frame its poster shows, so the poster-to-video hand-off is the same image.
- **Posters stand in for slow video.** All five posters (about 1 MB) are fetched when the visitor approaches the section. If a video is late, its poster appears after a 0.35 s dip (1.2 s on first load) instead of a black wait.
- **One video at a time.** The next world preloads only after the current one has buffered (or after 4 s on desktop / 10 s on phones on a fast connection), never with Save-Data. The five videos are never all requested at once.
- **Failed worlds.** A world whose video fails stays on its poster and retries after 20 s or when the connection returns. The other worlds keep working.
- **Pausing.** Videos pause off-screen and when the tab is hidden, and resume on return. Rotating a phone reloads the right variant.

| Worlds | v3 | v3.1 |
|---|---|---|
| Desktop: first world live | 752 ms (Ashfall, 23 MB) | 846 ms (Aurum, 57 MB file) |
| Desktop: switch until live | 367–407 ms | 269–886 ms (the slowest is the first switch, before the next world is preloaded) |
| Desktop: black during a switch | 33–100 ms | 50–417 ms (a deliberate short dip; never a black wait) |
| Desktop: rapid clicks (6 clicks, 120 ms apart) | **FAIL** (ended on world 1, expected world 3) | **PASS** |
| Phone 4G: first world live | **timeout (>45 s)** | 2.7 s |
| Phone 4G: switch until live | 1.1–5.5 s plus one timeout | 0.6–5.4 s |
| Phone 4G: black during a switch | 0.6–3.2 s | 0.2–1.0 s (the poster covers the rest) |
| Phone 4G: stalls (`waiting` / `stalled`) | 28 | 10 |
| Phone 4G: world video downloaded in the test | 38.6 MB | 14.7 MB |
| Tab hidden → paused, visible → resumed | yes | yes |
| Phone 3G: Aurum live after scrolling to it, cold / warm cache | not measured on v3 | 6.6 / 6.1 s (poster shown meanwhile) |

On desktop, v3.1 switches are a little slower than v3's quick crossfades because v3.1 waits briefly for the real frame instead of cutting to whatever is ready. In exchange, a switch never lands on a stale frame or a long black, and rapid clicks always end on the last choice.

## 4. QA results

**Interaction suite** (`qa/v31/interact.cjs`, results in `qa/v31/interact-results.json`, screenshots in `qa/v31/screens/`)

| Configuration | Checks passed | Console errors | HTTP 4xx |
|---|---|---|---|
| Desktop 1440 × 900 | 21 / 21 | 0 | 0 |
| Desktop, reduced motion | 21 / 21 | 0 | 0 |
| Phone 360 × 800 | 20 / 20 | 0 | 0 |
| Phone 390 × 844 | 20 / 20 | 0 | 0 |
| Phone 430 × 932 | 20 / 20 | 0 | 0 |
| Phone landscape 844 × 390 | 20 / 20 | 0 | 0 |

Checks include:
- no GLB and no original `Sequence1.mp4` requested at load;
- the Worlds order, numbering and accent;
- arrow keys (desktop) and swipe (phones);
- both skip buttons visible, landing exactly at the section top, no snap yank 1.2 s later, chapter indicator updated, Commercial films paused;
- ComfyUI tab order, ARIA and default tab;
- the GLB requested only after reaching Section 04;
- the arrow keys → MiniMax plays and the Salamander is released;
- InfiniteTalk plays at its native width with MiniMax paused;
- Home → Trellis rebuilt with both videos paused;
- Commercial still working when revisited after being skipped;
- the Index jump to Archive;
- "Fin." absent and the signature present;
- Return to the beginning (scroll 0, focus on the name mark).

**Failure paths** (`qa/v31/failure-results.json`)
- No WebGL: the Salamander shows "Interactive 3D needs WebGL. Showing a still render."; no page errors.
- Opening video blocked: the poster stays (desktop and phone).
- Aurum video blocked: the Aurum poster stays, and Verdant then plays normally.

**Accessibility** (axe-core, WCAG 2.1 AA, whole page; `qa/v31/a11y-results.json`)
- Sections 04–08 and everything new in v3.1 (skips, signature, Worlds buttons) have **no** violations.
- Remaining findings are older and sit in Section 03, which v3.1 did not restyle:
  - dim labels (`#424146` on near-black, 2:1) in the Commercial specs and film rail;
  - three buttons whose accessible names differ from their visible text (the HUD name mark, the "Screen film" buttons, the Commercial focus card).
- These would take a small colour and label change. They were left alone because you asked for no redesign; say the word and they will be fixed.

## 5. Limitations and what I need from you

1. **Smooth Worlds motion needs full-rate frames.** R2 only has the every-4th-frame samples, so the Worlds remain genuine 6.25 fps. To get real 25/30 fps, either:
   - upload the **complete** JPEG sequences from `D:\portfolio\assets\frames-jpeg\world-01 … world-05\` (every frame, not every 4th) to a **new** R2 folder such as `world-sources-full/world-0N/`; or
   - re-export from Unreal Engine 5 Movie Render Queue: 1920 × 1080 at the sequence's native 25 or 30 fps, as a PNG or JPEG image sequence (or ProRes 422 HQ), same cameras, one folder per world, uploaded to that new folder.
   
   Nothing existing will be renamed or overwritten. I will encode desktop and phone versions, measure the sizes and report them before switching.
2. **Media hosting (optional).** The new derivatives (53 MB) are served by Vercel from `/assets/media/`. To serve them from R2 instead, upload that folder to `portfolio-frames/web/v31/`; then two URL lines in the page's `MEDIA` manifest change.
3. **Real-device check.** Please test on your phone. Everything above is emulated: Chromium's mobile mode with throttling is not the same as a real iPhone or Android device, and Safari was not tested.
4. **Section 03 contrast and label findings** (section 4): your call.

## 6. Rollback

- **v3 file:** unchanged in the repo and served at `/jatin-portfolio-final-v3.html` on every new preview.
- **v3 preview:** `portfolio-p9cf-8363ql4uq-jatin-shinde-s-projects.vercel.app` (`dpl_BnsGi4ourNVyT9BTsP77PC4TguXG`).
- **Current production:** `dpl_4CGsNiKGVL1EVEuXsvWzdzQ7mgMe` (main @ f28c3fc), untouched.
