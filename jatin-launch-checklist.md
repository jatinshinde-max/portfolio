# imaginatorstudio.com — Launch Checklist (v3)

**Current production (verified 30 Dec 2026)**
- imaginatorstudio.com is attached to Vercel project **portfolio-p9cf**.
- It serves production deployment `dpl_4CGsNiKGVL1EVEuXsvWzdzQ7mgMe`, built from `main` @ `f28c3fc`.
- DNS is at **Wix** (nameservers `ns10/ns11.wixdns.net`). The apex `A` record already points to Vercel (`216.198.79.1`), and Vercel reports the domain as correctly configured.
- **No DNS change is needed to launch.**
- `www.imaginatorstudio.com` is not attached to any project.

---

## Before launch (you)
- [ ] Review the v3 preview on desktop and on your phone (iPhone Safari and/or Android Chrome).
- [ ] Optional: review `?jon=quad` and decide whether JON_Quad_Rigged replaces the current JON.
- [ ] Give final visual approval.

## Launch (after approval; Claude can do steps 1–3 on request)
1. In Vercel, open **portfolio-p9cf → Deployments**. Pick the newest READY deployment for branch `claude/busy-volta-5rtmib` (v3 site commit `8a39840`; a later docs-only commit has an identical site). First v3 preview: `portfolio-p9cf-8363ql4uq-jatin-shinde-s-projects.vercel.app` (`dpl_BnsGi4ourNVyT9BTsP77PC4TguXG`).
2. **⋯ → Promote to Production.** The domain moves to it immediately.
   - Alternative: merge `claude/busy-volta-5rtmib` into `main`, and the next production build deploys it.
3. Verify unauthenticated, in a private window, on desktop and phone:
   - [ ] `https://imaginatorstudio.com/` loads v3: the Sections 04–08 headings match the preview.
   - [ ] `https://imaginatorstudio.com/cv/jatin-shinde-cv.pdf` opens the CV, and Download CV downloads it.
   - [ ] `https://imaginatorstudio.com/robots.txt`, `/sitemap.xml` and `/assets/v3/og-image.jpg` return 200.
   - [ ] The InfiniteTalk and MiniMax videos play with sound, Salamander loads, and JON greets.
   - [ ] Share-preview check: paste the URL into LinkedIn Post Inspector, or a WhatsApp chat to yourself.
4. Optional, recommended: in Google Search Console, add the property and submit `https://imaginatorstudio.com/sitemap.xml`.

## Optional: www redirect
- In Vercel portfolio-p9cf → Settings → Domains, add `www.imaginatorstudio.com` with **Redirect to imaginatorstudio.com (308)**.
- In Wix DNS, add **one** record: `CNAME  www  →  cname.vercel-dns.com`.
- Do not edit or remove any other record, especially MX/TXT for mail.

## Optional: assets.imaginatorstudio.com for R2
**Not needed for launch.** The public `pub-…r2.dev` URL works, with CORS and range requests verified.

If you want branded media URLs later:
- A Cloudflare R2 custom domain requires the domain's DNS zone to be on Cloudflare. Yours is on Wix, so this would mean moving nameservers to Cloudflare.
- That is a bigger change, best done separately and with all existing records copied first.
- After that, `CDN` in the page script is the only line to change.

## Rollback (any time, takes seconds)
- Vercel → portfolio-p9cf → Deployments → `dpl_4CGsNiKGVL1EVEuXsvWzdzQ7mgMe` (main @ f28c3fc) → **Promote to Production**. Or use **Instant Rollback** on the production deployment.
- All previous preview URLs stay live, e.g. the v2 preview `portfolio-ngxie2w9p-jatin-shinde-s-projects.vercel.app`.
- In the repo, v2 (`jatin-portfolio-final-v2.html`) and the old root app (`index-legacy.html`) are untouched.

## Post-launch (not blockers)
- Captions for the InfiniteTalk video, which needs a transcript.
- A real-device pass on Safari and Firefox, plus a screen reader check.
- JON_Quad_Rigged switch, if approved.
- Optional: assets subdomain.
