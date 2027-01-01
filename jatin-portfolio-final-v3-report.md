# Jatin Shinde Portfolio — v3 Report

**File:** `jatin-portfolio-final-v3.html`, served at `/` by a `vercel.json` rewrite.
**Branch:** `claude/busy-volta-5rtmib`. v3 build commit `8a39840`.
**Preview (Vercel project portfolio-p9cf, the one that owns imaginatorstudio.com):** https://portfolio-p9cf-8363ql4uq-jatin-shinde-s-projects.vercel.app/. You need to be signed in to Vercel to view it, because project protection covers previews; the custom domain stays public. Verified there: `/` serves v3; `/cv/jatin-shinde-cv.pdf` returns 200 `application/pdf`, inline; `robots.txt` returns 200. A later docs-only commit on the branch makes a newer preview with an identical site.
**Status:** preview only. Nothing has been promoted to imaginatorstudio.com; that waits for your visual approval.

Rollback copies kept in place:
- `jatin-portfolio-final-v2.html` and every earlier file are unchanged.
- The previous root app is preserved as `index-legacy.html`.

---

## 1. What changed

### Sections 01–03 (loader, Sequence1 hero, 5 worlds, Before/After, Commercial CGI)
- **No code changes.** The markup, CSS and JS for these sections are byte-identical to v2. All edits are confined to the blocks for Sections 04–08, plus the head metadata, the index nav labels and the footer.
- **Verified by screenshots.** v2 and v3 were captured at 8 identical scroll positions across 01–03 (desktop 1440×900):
  - 6 of 8 positions are **pixel-identical** (mean difference 0.00).
  - The other 2 differ only because time-based videos (Sequence1 and the Commercial filmstrip) were captured at a different playback moment. Layout and typography are identical. See `qa/v3/screens/regression-v2-vs-v3-hero.jpg`.
- No world ghosting, frame blending or drift code was touched.

### 04 — ComfyUI Workflow Lab
**Selection replaces the pinned scroll.** The 270% pinned scroll-theatre is gone. "Selected case studies" is now a three-tab selector (WAI-ARIA tablist: click, arrow keys, Home and End):

- **01 Wan InfiniteTalk**
  - Real output (`Comfyui/InfiniteTalk output_Demo.mp4`) at its native 832×480 aspect.
  - `object-fit: contain`, so nothing is cropped. Native controls, plus a clear **Turn sound on / Mute** button.
- **02 Pixal3D / Trellis2**
  - A real Three.js 360° viewer of the Salamander GLB (detailed in section 3).
- **03 MiniMax H3 Long Video**
  - Real output (`Comfyui/Minimax H3 OP.mp4`), framing and audio preserved.
  - Loads only when its tab is selected and in view; pauses when inactive or off-screen.

**Shared behaviour across the three tabs:**
- Each tab has an animated node graph (sequential light-up rail), a concise description written from the actual media, and an expandable **Technical details** block.
- Videos never play two at once. Each loads only the first time its panel is shown and in view, starts muted, respects a user's own pause, and pauses when its tab is switched or the section scrolls away.
- Placeholder text is removed.

**Capability list:**
- Six expandable categories from your brief: Image production; Cinematic video production; Character and performance; Generative 3D; Audio and speech; Technical workflow engineering.
- A footnote states that models and third-party nodes belong to their authors.

**Not used anywhere on the site:** the private ComfyUI screenshots.

### 05 — AI Production Systems
**Tabs:** three visitor-controlled tabs: *01 Creative Production*, *02 Cinematic Development*, *03 Editorial Production*.

**Opening line:** the systems are presented as proprietary and private, and the demos are labelled **simulated, with fictional content, not live access**.

**CS01 Creative Production & Design Automation**
- Your exact description and the 7-step workflow strip.
- The working Post Studio demo (fictional LUMEX), relabelled as covering the campaign-copy and art-direction stage.
- Five expandable capability groups with every bullet from your brief.

**CS02 Cinematic Development & Preproduction Pipeline**
- Your description and all 13 stages.
- **A · Story pipeline** and **B · Storyboard** kept as two distinct interactive views.
- Representative outputs and production handoff listed as expandable groups.
- Continuity is described as "held with reference sheets and review passes, not assumed". There is no claim of perfect continuity.

**CS03 Illustrated Publishing & Editorial Production** (smaller)
- Your description, a flow strip and all 12 capabilities.
- An illustrative SVG page spread with bleed/trim/margin guides and a toggle.
- No publishing, sales or book-count claims.

**Wording and disclosure:**
- All "GPT" and "built on top of GPT APIs" wording is removed.
- Nothing reveals implementation details, names, providers, prompts, code or credentials.

### 06 — Archive
- **Default view:** **Selected 12**, a varied mix of creature/city, gold head, before/after renders, character corridor, environments, planet, glass cube and car, in mixed 16:9, 9:16 and 4:3.
- **Filters:** All 57 / Concept & Motion 44 / Renders 13, plus a **Browse the full archive · 57 works** button.
- **Viewer:** unchanged, and opens from any cell.
- **Loading:** media lazy-loads 300 px before entering view; videos play only while visible and pause when the viewer opens.
- **Removed:** the drift scroll animations and the "show more" fade.

### 07 — About
- **JON:** stays; the **Stand button is removed**, along with every Stand state reference (clip, label, gaze and breathe branches). Idle, Wave, gaze, the auto greeting and the crossfade back to Idle all work.
- **Text:** concise editorial text built from the CV:
  - Name; CGI & VFX Artist; 7+ years.
  - Real-time environments, characters, commercial CGI/VFX, motion graphics and multi-brand campaigns.
  - Team leadership.
- **Creative AI:** the first paragraph is visible. "How I work with AI" (model-agnostic approach, internal systems) opens on demand.
- **Practice list and toolkit:** a 12-item practice list. The toolkit is grouped exactly as on the CV: Real-time & 3D / Motion / Design / AI & generative.
- **Character reel:** plays only on demand (no autoplay, no download until clicked).
- **Download CV** is here as well (section 4 lists every CV link).

### 08 — Contact & Fin.
- **Compact:** a single section. The 100vh minimum and the 220vh closing scroll are removed.
- **Removed:** the Worlds list, the "Built in" list, "Eleven films" and "Fifty-seven works".
- **Kept:**
  - Fin., name and title.
  - Email with Copy address, Start a project, LinkedIn and **Download CV**.
  - **Return to the beginning** (black curtain, jump to top, focus returned to the name mark).

### Navigation
- **Index nav:** 04 is now "ComfyUI Workflow Lab / 3 case studies" and 05 "AI Production Systems / 3 case studies"; the nav also carries a Download CV link.
- **Footer:** Email · LinkedIn · CV.

---

## 2. Scroll reduction (measured, not estimated)

**Method:** `qa/v3/measure.cjs`, Playwright, page settled after `__site.ready` + 4 s. "After Commercial" means the distance from the end of the Commercial CGI pin to the footer.

| | v2 | v3 | Change |
|---|---|---|---|
| Desktop 1440×900: total document scroll | 28,044 px | 20,944 px | −25.3% |
| Desktop: after Commercial CGI | 15,744 px | **8,644 px** | **−45.1%** |
| Mobile 390×844: total document scroll | 25,685 px | 17,889 px | −30.4% |
| Mobile: after Commercial CGI | 17,970 px | **10,174 px** | **−43.4%** |

- **Totals:** total-document reductions are smaller because 01–03 were intentionally left untouched.
- **Desktop result:** it sits at the top of the 35–45% target, 0.1 points over.
- **How it was achieved:** removing pins and closing scroll, plus selection instead of stacking. Type and artwork were **not shrunk**.
- **No hijacking:** there is no scroll hijacking and no nested scroll trap. The 3D viewer only takes wheel/pinch zoom in Expanded mode, and inline vertical swipes still scroll the page.

Raw data: `qa/v3/scroll-v2.json`, `qa/v3/scroll-v3.json`.

---

## 3. Salamander verification

**Source:** `Comfyui/Salamander.glb`, 82 MB.
- 565,748 triangles.
- 4096 px PNG maps, plus 2048 px iris maps.
- No animation.

**Web copies** (same mesh and triangle count, WebP textures, quantised + meshopt geometry):

| File | Textures | Size | Used for |
|---|---|---|---|
| `/assets/models/salamander-4k.glb` | 4096 px | 13.5 MB | desktop |
| `/assets/models/salamander-2k.glb` | 2048 px | 8.7 MB | phones and low-memory devices |

**Fidelity check:** identical camera and lights, compared against the original.
- Full view: 4K copy mean difference 0.22/255. Eye close-up at 4.2× zoom: 1.70/255.
- Visually indistinguishable in side-by-side inspection. See `qa/v3/screens/salamander-original-vs-web-*.jpg`.
- No texture was replaced.

**Viewer behaviour, verified in the browser:**
- **Never loaded on the initial page load.** Zero GLB requests at first load, verified on fast and throttled networks.
- **Loading:** lazy-loads when the 3D tab is opened and in view. Shows a preview image, a progress percentage and bar, then the live model. The desktop load took 1.5 s from a local server.
- **Controls:** auto-rotate, which is off under reduced motion, and the rotate button label follows the real state. Mouse/touch orbit, zoom −/+, Reset view, Pause/Resume rotation, and Expand (true fullscreen, with a CSS fallback; Esc closes).
- **Rendering:** studio lighting (room environment + key/rim/fill/hemisphere), ACES tone mapping, sRGB output, bounding-box framing, DPR capped at 2 (1.5 on phones). It renders only while visible and only when the camera moves.
- **Disposal:** full dispose (geometry, materials, textures, environment, renderer, forced context loss, canvas removed) when you switch tabs, scroll more than one viewport away, or JON comes into view. Verified: 0 canvases remain. Re-opening rebuilds from the cached file without re-downloading.
- **Failure handling:**
  - Error state with **Try again** and **Load original file (82 MB)**.
  - Context loss is handled.
  - Without WebGL, a still render with an explanatory message is shown. Verified in a browser with WebGL disabled; see `qa/v3/screens/salamander-no-webgl-fallback.jpg`.

**Upload status:** no upload is needed. The web copies are in the repo under `/assets/models/`, and the original stays on R2 as the fallback.

---

## 4. Media and CV integration

**Explicit media manifest:** `MEDIA` in the page script. Exact case-sensitive R2 keys, URL-encoded once:
- `Comfyui/InfiniteTalk output_Demo.mp4`: 200, range 206, CORS OK.
- `Comfyui/Minimax H3 OP.mp4`: 200.
- `Comfyui/Salamander.glb`: 200 (fallback only).
- `models/JON wave.glb`: current JON.
- `models/JON_Quad_Rigged.glb`: listed as the source of the candidate.

**Posters:** self-hosted under `/assets/v3/`.

**CV:**
- Your approved visual résumé (`Jon_Resume.pdf`) is at **`/cv/jatin-shinde-cv.pdf`** (same origin, 4.0 MB, PDF 1.6). Verified: 200, `application/pdf`.
- Four links (nav, About, Contact, footer), all with `download="Jatin-Shinde-CV.pdf"`.
- Opened directly, it displays inline (`Content-Disposition: inline` set in `vercel.json`).
- Your `CV/` upload on R2 isn't needed by the site.

---

## 5. JON comparison and recommendation

**Default:** unchanged (`models/JON wave.glb`). The candidate is available only behind **`?jon=quad`**, e.g. `<preview-url>/?jon=quad`.

**Candidate file:** `/assets/models/jon-quad-web.glb`, 8.2 MB, a web copy of `JON_Quad_Rigged.glb`.
- **Clips:** the uploaded file's 7 clips all have 0 s duration, so they can't play. The copy reuses the current model's authored Idle (10.6 s) and Wave (1.47 s) clips. Both rigs have the same 65 Mixamo joints.
- **Eyes:** the candidate's eyes are skinned meshes weighted 100% to the head bone. The page converts them to head-bone children (`adoptSkinnedEyes`), so the existing gaze rig drives them. The eye repair logic for the current model is untouched.

**Results in the page** (`qa/v3/screens/jon-ab-current-vs-candidate.jpg`, `jon-ab-face-closeup.jpg`):
- Same pose, proportions, Idle, Wave, greeting and gaze.
- The candidate has **brown irises** instead of flat black pupils, a richer skin tone and a darker tank top.

**Recommendation:** the candidate is visibly better, especially the eyes, and works with all interactions. Approve it if you agree, and it becomes a one-line switch. It stays off until you say so.

---

## 6. QA summary

**Tools:** real headless Chromium (Playwright), SwiftShader WebGL. Screenshots were inspected, not assumed. All scripts are in `qa/v3/`.

| Check | Desktop 1440 | Mobile 390 |
|---|---|---|
| Console / page errors (v3) | 0 | 0 |
| Failed requests (4xx/5xx) | 0 | 0 |
| Horizontal overflow | 0 px | 0 px |
| 01–03 regression | pixel-identical (6/8), video timing only (2/8) | not pixel-compared |
| Lab tabs: click + keyboard (arrows/Home/End) | pass | pass |
| InfiniteTalk / MiniMax load, play, sound toggle, pause off-screen | pass (832×480, 640×356 native) | pass |
| Salamander load / zoom / reset / rotate / fullscreen / dispose | pass (4K copy) | pass (2K copy) |
| Salamander no-WebGL fallback | pass | not tested |
| JON idle / wave / gaze; Stand removed | pass | pass |
| Case-study tabs, Post Studio, Story, Storyboard, Editorial toggle | pass | pass |
| Archive 12 / 57 / 13, viewer opens/closes | pass | pass |
| CV 200 + PDF signature | pass | pass |
| Return to the beginning (scrollY 0, focus restored) | pass | pass |
| Reduced motion (no auto-rotate, graphs static) | pass | not tested |
| axe-core WCAG 2.1 A/AA, Sections 04–08 | **0 violations** | **0 violations** |
| First load: GLB / Section 04 video / PDF requests | none | none |
| Throttled load (~1.6 Mbps, 150 ms) | not tested | ready in 3.9 s, no errors |

**Fixes made during QA:**
- An intentional dispose wrongly showed the "context lost" error.
- The candidate JON's idle clip was wrong.
- The rotate label was wrong under reduced motion.
- Contrast: the small mono labels in 04–08 now meet AA via a scoped token. 01–03 are untouched.
- Archive button accessible names.

**Screenshots:** `qa/v3/screens/` holds desktop and mobile shots of every new section at 2×, plus the comparison images.

---

## 7. Skill invocation record (actually invoked via the Skill tool this session)

impeccable · genjutsu:cast · rampstack-skills:performance-optimization · rampstack-skills:qa-testing · threejs-skills-main:threejs-interaction · threejs-skills-main:threejs-loaders · anthropic-skills:gsap-core · threejs-skills-main:threejs-lighting · rampstack-skills:media-asset-management · rampstack-skills:art-direction · gsap-skills:gsap-performance · threejs-skills-main:threejs-fundamentals · rampstack-skills:accessibility-audit · rampstack-skills:seo-technical · rampstack-skills:domain-strategy

---

## 8. Honest limitations

- **Browsers:** testing was headless Chromium with software WebGL. No Safari, Firefox or physical phones, and no screen reader. A real-device pass on iPhone Safari and an Android phone is recommended before launch.
- **Software-rendering measurements:** the load timings come from a local server; real-world times depend on network and CDN.
- **Captions:** the InfiniteTalk video has no caption track (axe flags this as needing review). Adding captions needs a transcript, which is a post-launch task.
- **3D contexts:** JON's WebGL context, like in v2, stays alive (idle, not rendering) after you have visited About. Salamander and JON never render at the same time, and Salamander is fully disposed whenever JON is in view.
- **Social preview:** the OG image URL points to `https://imaginatorstudio.com/assets/v3/og-image.jpg`, so previews will only resolve after launch.
- **Out-of-scope copy:** the archive lede ("thousands of visual explorations") and the fictional LUMEX demo figures are carried over from v2 unchanged.

See `jatin-launch-checklist.md` for the launch and rollback procedure.
