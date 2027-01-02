# Portfolio — Claude Master Context

## About Me
CGI & VFX Artist. I lead graphic designers and video editors.
My expertise is merging creative vision with technical execution
to produce compelling visual content — environments, characters, VFX.

Tools: After Effects, Premier Pro, Photoshop, Illustrator, Audition,
Corel Draw, Lightroom, Blender, Unreal Engine 5, Substance 3D Painter,
Character Creator 4, Marvelous Designer, DaVinci Resolve.

## What This Site Is
Not a portfolio. An experience.

Visitors travel through 5 worlds I built in Unreal Engine 5.
Each world is a cinematic environment — 1000+ rendered JPEG frames
converted to WebP image sequences. Scroll controls the camera (frame scrubbing).
The work reveals itself as the visitor moves through each world.

The tone and ambition come from 5 reference sites combined:
- brand.ivress.co.jp: narrative-first, no UI chrome, WebGPU+TSL, world as story
- storytelling.noomoagency.com: scroll-driven chapters with 3D integration
- aboutluca.com: transitions far beyond BARBA.js — WebGL membrane-feel
- hubtown.co.in: cinematic scroll + subtle mouse parallax perspective shift
- mango-media.eu: experimental energy, unexpected moments, art-code surprises

## Project Location
Root: D:\portfolio\

## The 5 Worlds
(Genre/name TBD — update this when you decide)
1. World 01 → D:\portfolio\assets\frames-webp\world-01\
2. World 02 → D:\portfolio\assets\frames-webp\world-02\
3. World 03 → D:\portfolio\assets\frames-webp\world-03\
4. World 04 → D:\portfolio\assets\frames-webp\world-04\
5. World 05 → D:\portfolio\assets\frames-webp\world-05\

Frame pattern: frame_%04d.webp (frame_0001.webp, frame_0002.webp...)
Approximate frames per world: ~250 (sampled from 1000+ JPEGs, every 4th)

## Asset Paths
- WebP frames:  D:\portfolio\assets\frames-webp\world-0N\
- Raw JPEGs:    D:\portfolio\assets\frames-jpeg\world-0N\ (source only, not served)
- Models:       D:\portfolio\assets\models\
- Textures:     D:\portfolio\assets\textures\
- Audio:        D:\portfolio\assets\audio\

## Tech Stack (Final — Do Not Change Without Discussion)
- Three.js with WebGPU Renderer (WebGL fallback for older browsers)
- TSL (Three.js Shading Language) for all shaders — no raw GLSL strings
- GSAP + ScrollTrigger — scroll position → frame index mapping
- BARBA.js — page transitions with WebGL enhancement
- Vanilla JS ES Modules — no framework (React/Vue = unnecessary overhead)
- WebP image sequences for environments
- Web Audio API for ambient sound per world

## Features from Each Reference (Must Implement)
FROM IVRESS:
- Narrative-first — world tells a story, UI gets out of the way
- WebGPU renderer with TSL shaders
- Near-zero UI chrome — no standard navbar, no hero text over image

FROM NOOMO:
- Scroll-driven chapter structure (each world = one chapter)
- 3D elements that exist INSIDE the story, not floating on top of it
- Gamification or interaction layer within each world chapter

FROM ABOUTLUCA:
- Page transitions that feel like passing through a membrane
- WebGL post-processing effects on UI elements (not just the canvas)
- Seamless routing — zero browser reload feeling

FROM HUBTOWN:
- Mouse parallax — as mouse moves, camera perspective shifts subtly (2–4°)
- The world has depth — not flat. Mouse reveals the Z-axis.
- Cinematic scroll with slight camera lag (not instant)

FROM MANGO:
- At least one moment per world that is unexpected / stops the visitor
- Something that makes them go "wait, what just happened"
- Art-code: shader surprise, typography glitch, interaction twist

## Design Rules (Non-Negotiable)
- Very dark. Near-black backgrounds always. Never white sections.
- No standard navbar. Navigation is contextual or hidden.
- No card grids. No glassmorphism. No gradient text. No generic purple.
- Scroll = camera movement through the world, not page scrolling.
- Typography: large, light-weight (100–300 weight), editorial/cinematic.
- Sparse UI — the environments speak, not the text.
- Custom cursor — default cursor hidden on desktop.
- Loader is a designed experience — the first impression.
- Mouse parallax on the canvas (hubtown-style, subtle).
- Every world chapter has one "Mango moment" — something unexpected.

## Typography (Decided)
- Display/Hero font: 'Cormorant Garamond' weight 200–300
- UI/Labels font: 'DM Mono' weight 300–400
- Both from Google Fonts — import in index.html
- Labels: ALL CAPS, letter-spacing 0.25–0.4em
- Headings: sentence case, letter-spacing -0.02em (tight)

## World Accent Colors
Not assigned yet. Will be determined after worlds are named.

When ready, tell Claude Code:
"Look at the first 10 frames of world-0N. What is the dominant
accent color — the color that defines the mood of this environment?
Suggest a hex value and add it to worlds.config.js and CLAUDE.md."

Claude Code will analyze your actual UE5 frames and suggest colors
that genuinely match each world's visual character rather than
arbitrary placeholder values.

## Installed Skills
- webgpu-threejs-tsl    → GPU rendering, TSL shaders, post-FX pipeline
- threejs-fundamentals  → scene setup, camera, renderer, resize
- threejs-animation     → camera animation, keyframes, AnimationMixer
- threejs-loaders       → GLTF, texture, image loading, LoadingManager
- blender-toolkit       → Blender automation via WebSocket
- generate-3d-model     → image → GLB via Fal.ai
- impeccable            → design enforcement, taste layer, anti-AI-slop
- ui-ux-pro-max         → design system database, Python CLI
- frontend-design       → production frontend code with aesthetic
- find-skills           → discover new skills
- skill-creator         → create/modify custom skills
- unity-development     → Unity C# (not needed for this project)
- supabase-postgres     → backend DB (not needed yet)

## File Structure
D:\portfolio\
├── CLAUDE.md           ← this file (read every session)
├── PRODUCT.md          ← creative vision document
├── DESIGN.md           ← design tokens (generated by impeccable/ui-ux-pro-max)
├── index.html
├── package.json
├── vercel.json         ← deployment config (created in Phase 9)
├── src\
│   ├── engine\
│   │   ├── WorldEngine.js      ← Three.js scene + WebGPU renderer
│   │   ├── FrameScrubber.js    ← image sequence → canvas texture
│   │   ├── MouseParallax.js    ← hubtown-style mouse depth shift
│   │   └── PostFX.js           ← TSL post-processing pipeline
│   ├── ui\
│   │   ├── Cursor.js           ← custom cursor
│   │   ├── Loader.js           ← loading screen with designed animation
│   │   ├── HUD.js              ← fixed overlay UI
│   │   └── ContentPanels.js    ← per-world project panels
│   ├── worlds\
│   │   ├── worlds.config.js    ← all 5 worlds data
│   │   ├── WorldTransition.js  ← WebGL transition between worlds
│   │   └── MangoMoments.js     ← surprise interactions per world
│   └── utils\
│       ├── ScrollEngine.js     ← GSAP ScrollTrigger orchestration
│       ├── Preloader.js        ← ImageBitmap chunk loading
│       └── AudioManager.js     ← Web Audio API
├── styles\
│   ├── base.css        ← reset, CSS vars, fonts
│   ├── loader.css
│   ├── hud.css
│   └── panels.css
├── assets\
│   ├── frames-webp\    ← world-01 through world-05
│   ├── models\
│   ├── textures\
│   └── audio\
└── public\
    ├── favicon.ico
    └── og-image.jpg    ← social share image (one of your best UE5 frames)

## Session Log (Update After Every Session)
- [18/05/2026] Folder structure created, assets organized, guide written
- [18/05/2026] Phase 3.1: PostFX built (bloom, grain, aberration)
- [18/05/2026] Phase 3: PostFX removed — UE5 frames don't need it
- [18/05/2026] Engine fixed: fullscreen cover, 2K canvas,
  overscan for parallax, correct aspect ratio
- [18/05/2026] Phase 4.1: Loader built — DM Mono counter,
  curtain reveal, connects to real frame loading progress
- [18/05/2026] Phase 4.2: Cursor built — dot + ring,
  blend-mode difference, hover states
- [18/05/2026] Phase 4.3: HUD built — name, nav, world number,
  world title center, progress dots, scroll hint
- [18/05/2026] Phase 4.4: ContentPanels built — 5 world chapters,
  about, contact. Committed 0bf0de2.
- [19/05/2026] Phase 5: WorldTransition built — black crossfade 0.6s in /
  200ms hold / 0.8s out. Rift effect attempted and removed (artifacts).
- [19/05/2026] All 5 worlds reconverted to 1920x1080 WebP. Canvas updated
  to native resolution. Preloader STRIDE=5 (every 5th frame, ~191 requests).
- [19/05/2026] Frames uploaded to Cloudflare R2 CDN. framesPath updated
  in worlds.config.js. vercel.json cache headers added.
- [19/05/2026] Site deployed to portfolio-p9cf.vercel.app
- [19/05/2026] Quality pass: vignette, HUD spacing, scrub weight,
  loader counter size, panels breathing room.
- [19/05/2026] Architecture fixed: scrollEngine.init() moved into
  loader onComplete — ScrollTrigger only fires after curtain exits.
  currentWorldIndex guard prevents duplicate world loads. Only world-01
  loads on init; others load on-demand. Committed c22adb8.
- [19/05/2026] index.html rewritten as self-contained single-file app:
  inline CSS design tokens, inline ES module script, importmap Three.js CDN.
  Barlow Condensed / Barlow / Barlow Semi Condensed font system.
  Native scroll engine replaces GSAP ScrollTrigger.
- [20/05/2026] World names set: Ashfall / Luminara / Verdant / Helios / Aurum.
  WORLDS array and HUD updated in index.html and worlds.config.js.
- [20/05/2026] Character showreel section added (split-screen video + text,
  play button unmutes, IntersectionObserver muted autoplay). R2 path:
  showreel/character-reel.mp4.
- [20/05/2026] Ads/commercial horizontal drag carousel added (9 portrait MP4
  cards, hover play/pause, drag-to-scroll). R2 paths: gallery/ads/*.mp4.
- [20/05/2026] Gallery category filters added (All / Renders / Character /
  Abstract). 220ms fade-out → display:none swap → reveal re-enter animation.
- [20/05/2026] Gallery wired to real R2 assets: 14 render WebP images
  (gallery/renders/01-14.webp), 8 abstract MP4 videos
  (gallery/abstract/*.mp4). 3-col uniform grid, aspect-ratio 4/3 cells.
  Clay toggle feature removed. IntersectionObserver (threshold 0.3) drives
  abstract video play/pause.
- [20/05/2026] Ads carousel visibility fixed: removed overflow:hidden from
  .ads-section, changed bg to var(--bg-2) for visual contrast.
- [20/05/2026] Chapter V updated: title "Forged in Golden Light", eyebrow
  "Chapter V — Aurum", 3 projects added.
- [20/05/2026] Gallery section title updated to "Renders. Abstract. Motion."
  to reflect real content (14 render WebPs + 8 abstract MP4s).
- [20/05/2026] Character filter button removed — no character assets uploaded yet.
  Gallery filters now: All · Renders · Abstract.
- [20/05/2026] Ads carousel fully fixed: root cause was R2 paths were wrong
  (normalized names like car-commercial.mp4 but files on R2 had original names
  with spaces). web-ready/ folder uploaded to portfolio-frames R2 bucket.
  .ads-section bg changed to --bg-1 so cards (--bg-2) contrast. Added card
  border. Changed preload=none → preload=metadata so first frame shows without
  hover. Verified live via browser screenshot — carousel showing real video.
- [20/05/2026] Gallery verified live: 14 render WebPs + 8 abstract MP4s all
  loading. Filters, 3-col grid, and reveal animations confirmed working.
- [20/05/2026] Removed all 5 chapter-intro sections (chapter-0 through chapter-4)
  and all associated CSS (.chapter-intro, .ch-*, .projects-list, .project-row,
  .pr-*) and JS references. Content flows directly from world scroll into showreel.
- [20/05/2026] Footer social links updated: Instagram → imaginators.studio,
  YouTube (renamed from Behance) → @imaginatorsstudio, LinkedIn → jatin-shinde.
  All open in new tab with rel=noopener.
- [20/05/2026] SEO pass: updated <title>, added <link rel=canonical>,
  favicon.svg ("J" glyph, Barlow Condensed, white on #06050c), Open Graph
  (og:title/description/url/type/image) and Twitter Card meta tags.
  OG image: gallery/renders/01.webp from R2.
- [20/05/2026] Mobile-first responsive pass (375px–768px):
  HUD nav hidden on mobile, hamburger #mob-menu + full-screen #mob-nav overlay.
  Showreel: full-bleed video (section padding removed), text gets own padding.
  Ads carousel: 70vw cards, touchstart/touchmove swipe events added.
  Gallery: 2-col ≤768px, 1-col ≤400px. Tools/About: single-column stack.
  Contact: smaller watermark clamp, full-width button. Footer: stacked + centered.
  Custom cursor hidden on pointer:coarse. Body text 1rem minimum.
- [20/05/2026] Cinematic scroll animations added (Lenis + GSAP ScrollTrigger):
  Lenis smooth scroll (duration 0.9) synced with GSAP ticker via shared RAF.
  Canvas-to-content black crossfade overlay (scrub 0.5) on world scroll end.
  Title line-by-line clip reveals (y:108%→0%, stagger 0.11s, EASE out).
  Gallery staggered reveal (opacity+y+scale, stagger 0.07s, once:true).
  Gallery cell parallax (media -7.5% to +12%, desktop only).
  Ad cards staggered reveal (opacity+y, stagger 0.09s, once:true).
  Showreel split parallax (video -8%, text -3%, desktop only).
  Scroll-driven accent --accent color shift per content section.
  Committed f65dd1e.
- [30/12/2026] v3 (jatin-portfolio-final-v3.html), served at / via vercel.json rewrite;
  old root app kept as index-legacy.html. 01–03 untouched (pixel-verified). 04 ComfyUI lab:
  3-tab case studies (InfiniteTalk, Salamander Three.js 360° viewer from web GLB copies in
  /assets/models, MiniMax) + 6 capability groups, no pinned scroll. 05: 3 proprietary
  production-system case studies (demos labelled simulated). 06: Selected 12 default + all 57.
  07: Stand button removed, CV-based copy, ?jon=quad candidate. 08: compact contact + Fin.
  CV at /cv/jatin-shinde-cv.pdf. Scroll after Commercial −45% desktop / −43% mobile.
  Report: jatin-portfolio-final-v3-report.md, launch: jatin-launch-checklist.md, QA: qa/v3/.
  imaginatorstudio.com lives on Vercel project portfolio-p9cf (not "portfolio").
- [31/12/2026] v3.1 (jatin-portfolio-final-v3.1.html, built by tools/v31/build.py from v3), now served at /.
  v3 kept as rollback.
  - Worlds order: Aurum, Verdant, Ashfall, Luminara, Helios (R2 names unchanged).
  - ComfyUI order: Trellis (default), MiniMax, InfiniteTalk. The GLB loads only at Section 04.
  - "Fin." replaced by a signature line and "Return to the beginning". Skip buttons in 02 and 03. HUD scrim.
  - Opening: new derivatives in /assets/media (1080 GOP6 desktop scrub with one seek in flight;
    608x1080 portrait / 720p buffered playback on phones; posters).
  - Worlds: portrait 608x1080 crops for phones, latest-selection-wins queue, poster fallback.
    Still genuine 6.25 fps; needs full-rate frames for more.
  - Report: jatin-portfolio-final-v3.1-report.md. QA: qa/v31/.
- [31/12/2026] v3.2 (jatin-portfolio-final-v3.2.html, built by tools/v32/build.py from v3.1), now served at /.
  v3.1 rejected (iPhone Opening black, Worlds paused); v3.1 and v3 kept.
  - Desktop (mouse/trackpad) Opening: v3 scrub controller and R2 Sequence1.mp4 restored.
  - Touch devices: muted inline playback (jsDelivr derivatives pinned to 6af3b14, R2 fallback), a real still
    image until frames are proven, tap-to-play, resume after background/rotation, still-only reduced motion.
  - Worlds: selected video never paused, playback proven by advancing frames, poster until then, rate 1.
    Posters in assets/media/v32 (Luminara uses frame 53). Source cadence is 6.25 fps (every 4th frame of
    25 fps); smooth motion needs full-rate frames (report, section 4).
  - Section 03 a11y: axe 0 violations. QA (Chromium only, no real devices): qa/v32/.
  - Report: jatin-portfolio-final-v3.2-report.md. Preview dpl_7ZivDit7paCGPvGufJAibotocG8i.
- [01/01/2027] v3.3 (jatin-portfolio-final-v3.3.html, built by tools/v33/build.py from v3.2), now served at / on the preview.
  v3.2, v3.1 and v3 kept.
  - All five Worlds at 25 fps by offline RIFE v4.6 interpolation. Rendered frames untouched; durations unchanged.
  - Ashfall deer pass (0.64 s) held at rendered frames to avoid ghosting.
  - Files in assets/media/v33 (1080 / light 720 / 608x1080 portrait), served by jsDelivr @536c4bd; Aurum and Helios 1080 same-origin.
  - ?motion=original shows the old cadence; per-World default in tools/v33/smooth-default.json.
  - Crossfade World transitions (no black dip). Nav label contrast raised.
  - CVs: International (primary, /cv/Jatin_Shinde_International_CV.pdf) and Creative (/cv/creative/Jatin-Shinde-CV.pdf),
    both R2 rewrites; the old /cv/jatin-shinde-cv.pdf redirects to International.
  - QA in Chromium, Firefox and WebKit (Linux, headless, no devices): qa/v33/.
  - Report: jatin-portfolio-final-v3.3-report.md. Candidate dpl_9R5f6Caap5yfFXws5FzwLBGrpaMg.
  - Native 25 fps frames needed to replace interpolation: 1500/496/444/664/716 (world-05/03/01/02/04).
- [02/01/2027] v3.3.1 (jatin-portfolio-final-v3.3.1.html, built by tools/v331/build.py from v3.3), now served at / on the preview.
  v3.3, v3.2, v3.1 and v3 kept.
  - Commercial: web encodes in assets/media/v331 (jsDelivr @fe1171a) for 911 (1080 desktop, 720 phones), Pepsi, Chocolate Bar,
    Facewash and Shoe; each falls back to its R2 original. The originals with ~6 s keyframes stalled in WebKit.
  - Downloads: a World switched away from stops downloading; the phone Opening parks off screen; the phone Commercial strip
    no longer loads at page load.
  - Rotation keeps the visitor's place (tools/v331/keep-place.js). Phone World labels: stronger local band, opacity .88.
  - noindex on legacy test routes. Commercial desktop pin causes scroll-time CLS (pre-existing), left for post-launch.
  - R2 upload not done (no Cloudflare access): checksums in qa/v33/media.md.
  - Report: jatin-portfolio-final-v3.3.1-report.md. QA: qa/v33/results/v331/. Rollback: dpl_4CGsNiKGVL1EVEuXsvWzdzQ7mgMe.
- [02/01/2027] v3.3.2 (jatin-portfolio-final-v3.3.2.html, built by tools/v332/build.py from v3.3.1), now served at / on the preview.
  v3.3.1 was not promoted: on iPhone the Opening played like a video and the text took too much room. All earlier builds kept.
  - Touch devices: the Opening is scrubbed by scroll, both ways, from 240 WebP frames drawn to a canvas (tools/v332/opening-frames.js).
    Portrait 608x1080 (10.8 MB) and landscape 1280x720 (6.3 MB) in assets/media/v332, same-origin. No autoplay.
    Still image until the first frame; tap-to-play film only if frames fail; reduced motion = still.
    Frames load only while the Opening fills the screen, and leaving cancels requests in flight.
  - Phone Opening text block about 33% shorter (≤700px only). Desktop unchanged (v3 scrub of Sequence1.mp4).
  - Claude Chrome extension not usable from this cloud session (no computer attached). QA in headless Chromium, Firefox and WebKit,
    no physical devices. Recording: qa/v33/results/v332/opening-mobile-scrub.mp4.
  - Report: jatin-portfolio-final-v3.3.2-report.md. Preview dpl_3da7Y7Jck1v1p5BiQTx2EzuhMihp (c755475). Rollback: dpl_4CGsNiKGVL1EVEuXsvWzdzQ7mgMe.
- [02/01/2027] LAUNCH: v3.3.2 live at https://imaginatorstudio.com/ after Jatin's approval (desktop + iPhone review).
  Production deployment dpl_FUWn43BhkaY8Rkm2efG1TQzRgFin, a production build of preview dpl_3da7Y7Jck1v1p5BiQTx2EzuhMihp (commit c755475).
  Rollback: dpl_4CGsNiKGVL1EVEuXsvWzdzQ7mgMe (main @ f28c3fc). No DNS change.
  - Verified without login: byte-identical page, HTTPS/HSTS, SEO/OG, robots, sitemap, both CVs, Opening, Worlds, films, 3D viewers, navigation.
    Results in qa/v33/results/v332/production/ and report section 8.
  - Non-critical: Linux WebKit sometimes restarts a Commercial film once in its first seconds (not in Chromium/Firefox; viewer unchanged
    since v3.3.1); check on iPhone. Future work: jatin-post-launch-improvements.md.
- [ ] Next: post-launch items in jatin-post-launch-improvements.md, each in its own preview. The production branch is still claude/busy-volta-5rtmib (main not updated).