# Jatin Shinde portfolio, v3.3 report

> **Draft, in progress.** Sections 1–2 (motion and media) and the regression summary are added when all five Worlds are rendered and measured.

Build: `jatin-portfolio-final-v3.3.html`, made by `tools/v33/build.py` from v3.2. It is served at `/` on the preview and is **not promoted**. v3.2, v3.1 and v3 stay in the repository unchanged as rollback targets.

Scope, as briefed: Worlds motion, Worlds media delivery, Worlds transitions, CV integration, and regression of the whole site. No redesign. The Opening controller is unchanged from v3.2: the v3 desktop scrub plus the v3.2 phone playback.

<!-- MOTION -->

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
