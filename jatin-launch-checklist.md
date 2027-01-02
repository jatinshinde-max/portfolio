# imaginatorstudio.com — Launch Checklist (v3.3.2 LIVE since 2 Jan 2027; v3.3.1, v3.3, v3.2, v3.1 and v3 kept)

**Production now**
- imaginatorstudio.com serves **v3.3.2**: deployment `dpl_FUWn43BhkaY8Rkm2efG1TQzRgFin` (project **portfolio-p9cf**, commit `c755475`).
- **Rollback target:** the previous production `dpl_4CGsNiKGVL1EVEuXsvWzdzQ7mgMe` (`main` @ `f28c3fc`), kept.
- DNS is at **Wix** and was not changed.
- Post-launch verification: section 8 of `jatin-portfolio-final-v3.3.2-report.md`. Future work: `jatin-post-launch-improvements.md`.

---

## Before launch (done: approved by Jatin on 2 Jan 2027 after his desktop and iPhone review)
- [ ] Open the **v3.3.2 preview** on your iPhone and on desktop: `dpl_3da7Y7Jck1v1p5BiQTx2EzuhMihp` (`portfolio-p9cf-94f3k9tbq-jatin-shinde-s-projects.vercel.app`). The 23-hour share link is in the chat, or sign in to Vercel.
- [ ] **Phone Opening**: the still shows at once. Scroll down slowly: the camera moves forward. Scroll up: it moves back. Stop: it stops (nothing plays on its own). The text block at the bottom is smaller and the artwork has more room. Rotate the phone in the Opening: it keeps its place.
- [ ] **Desktop Opening**: unchanged; the scroll scrubs it as before.
- [ ] **Worlds**: each plays smoothly at 25 fps; switching crossfades, never black. On the phone, the World names at the top are easier to read than before (Helios's white sky is the hardest case).
- [ ] **Rotate the phone** while on the Worlds, then on another section: you should stay where you were.
- [ ] **Commercial CGI**: open all 11 films in the viewer. 911 Commercial should start quickly on the phone (now 5.2 MB instead of 113 MB).
- [ ] **CVs** in Contact: **Download CV ↓** opens the International CV; **Creative CV ↓** opens the Creative CV. Both download with their own file names.
- [ ] **Return to the beginning** scrolls to the top; LinkedIn and email open.
- [ ] Reply **"Approve production"** in the chat.

Automated QA ran in headless Chromium, Firefox and WebKit. **No physical phone, tablet or Mac was used.** Your check on your own devices is the deciding test.

## Launch (done 2 Jan 2027; every check below passed on the public site)
1. Promote the v3.3.2 deployment to production (Vercel → portfolio-p9cf → Deployments → ⋯ → **Promote to Production**). Any READY deployment of `claude/busy-volta-5rtmib` from `c755475` on has identical site files; later commits change only reports and QA files. The page source carries `data-build="v3.3.2"`.
2. Verify in an unauthenticated browser, desktop and phone:
   - [ ] `https://imaginatorstudio.com/` serves v3.3.2 over HTTPS with no Vercel login.
   - [ ] Opening scrubs with the scroll (desktop and phone); `/assets/media/v332/op/f001.webp` returns 200; Worlds start at Aurum, play, and crossfade.
   - [ ] `/assets/media/v33/world-05-1080.mp4` returns 206 for a range request.
   - [ ] All 11 Commercial films play.
   - [ ] `/cv/Jatin_Shinde_International_CV.pdf` (94,943 B) and `/cv/creative/Jatin-Shinde-CV.pdf` (4,010,165 B) return the PDFs; `/cv/jatin-shinde-cv.pdf` redirects to the International CV.
   - [ ] `/robots.txt`, `/sitemap.xml`, `/favicon.svg` and `/assets/v3/og-image.jpg` return 200; `/` carries no `noindex`; the legacy test routes (`/v4`, `/type-a`, …) do.
3. If anything critical fails, roll back at once (below) and report why.
4. Optional, recommended: Google Search Console → submit `https://imaginatorstudio.com/sitemap.xml`.

## Rollback (any time, takes seconds)
- Vercel → portfolio-p9cf → Deployments → `dpl_4CGsNiKGVL1EVEuXsvWzdzQ7mgMe` (main @ f28c3fc) → **Promote to Production**, or **Instant Rollback** on the production deployment.
- Inside the v3.3.2 deployment the earlier builds stay available: `/jatin-portfolio-final-v3.3.1.html`, `-v3.3.html`, `-v3.2.html`, `-v3.1.html`, `-v3.html`. Pointing `/` at one is a one-line change in `vercel.json`.
- Previews: v3.3.1 `dpl_26gnBbcYhghJ8uW4GsyRtCkztizn`, v3.3 `dpl_9R5f6Caap5yfFXws5FzwLBGrpaMg`, v3.2 `dpl_7ZivDit7paCGPvGufJAibotocG8i`.
- All R2 originals are untouched (Worlds masters, `Sequence1.mp4`, gallery, Commercial films, CVs).

## Optional: www redirect
- In Vercel portfolio-p9cf → Settings → Domains, add `www.imaginatorstudio.com` with **Redirect to imaginatorstudio.com (308)**.
- In Wix DNS, add **one** record: `CNAME www → cname.vercel-dns.com`. Do not edit any other record, especially MX or TXT for mail.

## Post-launch (not blockers; each in its own preview first)
- **Native 25 fps renders** to replace interpolation (1920×1080 sequences from the same UE5 cameras): Aurum 1500, Verdant 496, Ashfall 444, Luminara 664, Helios 716 frames. The JPEG sequences in `D:\portfolio\assets\frames-jpeg\world-0N\` may already be these.
- **R2 migration** of the v3.3 World films and v3.3.1 Commercial encodes: file list and checksums in `qa/v33/media.md`.
- **Media**: phone-sized versions of the two 4K films (Moisturizer & Cleanser 58 MB, RR Ad 39 MB), and a lighter World set for connections under about 3 Mb/s.
- **InfiniteTalk captions** (needs a transcript).
- **Accessibility**: a screen reader pass; the Helios phone labels over white cloud (still under 3:1 in places).
- **JON**: the `?jon=quad` candidate, only if you want it.
- A real-device pass on iPhone Safari and Android Chrome.
