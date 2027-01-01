# imaginatorstudio.com — Launch Checklist (v3.3 candidate; v3.2, v3.1 and v3 kept)

**Current production (unchanged by v3.3)**
- imaginatorstudio.com is attached to Vercel project **portfolio-p9cf**.
- It serves production deployment `dpl_4CGsNiKGVL1EVEuXsvWzdzQ7mgMe`, built from `main` @ `f28c3fc`.
- DNS is at **Wix**. The apex `A` record already points to Vercel, so **no DNS change is needed to launch**.
- Nothing in v3.3 has been promoted. Production stays as it is until you approve.

---

## Before launch (you)
- [ ] Open the **v3.3 preview** on your iPhone and on desktop: `dpl_9R5f6Caap5yfFXws5FzwLBGrpaMg` (`portfolio-p9cf-7q4mdnm2e-jatin-shinde-s-projects.vercel.app`). The 23-hour share link is in the chat, or sign in to Vercel.
- [ ] On the iPhone, also check: Pepsi and 911 Commercial play through without jumping back, and rotating the phone while on the Worlds keeps your place.
- [ ] **Worlds**, the main change. All five now play at 25 fps, interpolated offline from the 6.25 fps renders. Duration is unchanged, and no original frame was altered.
  - Switching Worlds crossfades; there is no black dip. The order is still Aurum, Verdant, Ashfall, Luminara, Helios.
  - Judge the motion yourself. To compare with the old cadence, add `?motion=original` to the URL (report, section 1).
  - Verdant's dragon wingbeat is softer than the rendered frames.
  - In Ashfall, the deer that passes close to the camera keeps 0.64 s of rendered frames (6.25 fps) instead of interpolated ones.
- [ ] **Opening** is unchanged from v3.2: scroll scrub on desktop, muted inline playback on phones.
- [ ] **CVs**, in Contact:
  - **Download CV ↓** opens the International CV (`/cv/Jatin_Shinde_International_CV.pdf`, 94,943 B).
  - **Creative CV ↓** opens `/cv/creative/Jatin-Shinde-CV.pdf` (4,010,165 B).
  - The old link `/cv/jatin-shinde-cv.pdf` redirects to the International CV.
  - Both PDFs are served from R2 `portfolio-frames/CV/` unmodified. `Jatin_Shinde_UK_CV_Premium.pdf` is not used anywhere.
- [ ] Automated QA ran in headless Chromium, Firefox and WebKit. **No physical phone or tablet was used.** Your iPhone check is the deciding test.
- [ ] Optional: upload the v3.3 Worlds films to R2 (`qa/v33/media.md`). Not required: without it they are served from the Vercel deployment itself.
- [ ] Optional: review `?jon=quad` (JON_Quad_Rigged candidate). It is not switched on.
- [ ] Give final visual approval.

## Launch (only after your approval; Claude can do steps 1–3 on request)
1. In Vercel, open **portfolio-p9cf → Deployments** and pick `dpl_9R5f6Caap5yfFXws5FzwLBGrpaMg`, or any later READY deployment of `claude/busy-volta-5rtmib`, whose site files are identical. `/` serves `jatin-portfolio-final-v3.3.html`, and the page source carries `data-build="v3.3"`.
2. **⋯ → Promote to Production.** The domain moves to it immediately.
   - Alternative: merge `claude/busy-volta-5rtmib` into `main`, and the next production build deploys it.
3. Verify unauthenticated, in a private window, on desktop and phone:
   - [ ] `https://imaginatorstudio.com/` loads v3.3, with Worlds starting at Aurum.
   - [ ] Each World plays smoothly when selected, and switching between them crossfades without going black.
   - [ ] `https://imaginatorstudio.com/assets/media/v33/world-05-1080.mp4` returns 200 and `Accept-Ranges: bytes` (206 for a range request).
   - [ ] On the phone, the Opening still image shows immediately and the film plays. After locking and unlocking the phone, or switching apps and returning, the Opening and the Worlds resume.
   - [ ] **Download CV ↓** and **Creative CV ↓** open the right PDFs, and `/cv/jatin-shinde-cv.pdf` still works.
   - [ ] LinkedIn and email links open; **Return to the beginning** scrolls to the top.
   - [ ] The 11 Commercial films play, the ComfyUI tabs switch, Salamander loads, and JON greets.
   - [ ] `/robots.txt`, `/sitemap.xml` and `/assets/v3/og-image.jpg` return 200.
4. Optional, recommended: Google Search Console → submit `https://imaginatorstudio.com/sitemap.xml`.

## Rollback (any time, takes seconds)
- Vercel → portfolio-p9cf → Deployments → `dpl_4CGsNiKGVL1EVEuXsvWzdzQ7mgMe` (main @ f28c3fc) → **Promote to Production**. Or use **Instant Rollback** on the production deployment.
- Inside the v3.3 deployment, the older builds remain available:
  - `/jatin-portfolio-final-v3.2.html`, `/jatin-portfolio-final-v3.1.html` and `/jatin-portfolio-final-v3.html`.
  - Pointing `/` at one of them is a one-line change in `vercel.json`.
- v3.2 preview: `dpl_7ZivDit7paCGPvGufJAibotocG8i`.
- R2 originals are untouched: `world-previews/*.mp4`, `Sequence1.mp4`, the gallery and the CVs. The v3.3 films live in a new folder, `assets/media/v33/`.

## Optional: www redirect
- In Vercel portfolio-p9cf → Settings → Domains, add `www.imaginatorstudio.com` with **Redirect to imaginatorstudio.com (308)**.
- In Wix DNS, add **one** record: `CNAME www → cname.vercel-dns.com`. Do not edit any other record, especially MX or TXT for mail.

## Post-launch (not blockers)
- **Native 25 fps renders** would replace interpolation entirely. These are 1920×1080 frame sequences from the same UE5 cameras:

  | World | Source folder | Frames |
  |---|---|---|
  | Aurum | world-05 | 1500 |
  | Verdant | world-03 | 496 |
  | Ashfall | world-01 | 444 |
  | Luminara | world-02 | 664 |
  | Helios | world-04 | 716 |

  The complete JPEG sequences in `D:\portfolio\assets\frames-jpeg\world-0N\` would do, if they are the full-rate originals.
- Phone inactive World labels measure about 2.4:1 contrast, still under 3:1. This is a design decision left open (report, section 5).
- Captions for the InfiniteTalk video (needs a transcript).
- A real-device pass on iPhone Safari and Android Chrome, plus a screen reader check.
