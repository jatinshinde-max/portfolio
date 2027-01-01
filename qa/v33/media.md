# v3.3 World films: files, hosting and optional R2 upload

## What the films are
- Each World's rendered film is 6.25 fps: every 4th frame of a 25 fps render.
- The v3.3 films add three in-between frames per pair, made offline with RIFE v4.6 (rife-ncnn-vulkan 20221029).
- Every rendered frame is kept pixel-identical at output positions 1, 5, 9, and so on. Duration is unchanged.
- The in-betweens are estimated motion, not new renders.
- Original masters on R2 (`world-previews/world-0N-preview.mp4`) are untouched and are still used for any World set to "original".

## Files (assets/media/v33/)
All are H.264 High profile, yuv420p, 25 fps constant, one keyframe per second, `moov` before `mdat` (fast start), no audio.

| File | Use | Picture |
|---|---|---|
| `world-0N-1080.mp4` | desktop and laptop | 1920×1080, CRF 21, max 8 Mb/s |
| `world-0N-720.mp4` | phones and tablets in landscape (light) | 1280×720, CRF 22–24, max 2.5–4 Mb/s |
| `world-0N-portrait.mp4` | phones in portrait | 608×1080 centre crop, CRF 22, max 4 Mb/s |

## Which World plays which file
- `tools/v33/smooth-default.json` sets each World to 25 fps (`true`) or the original 6.25 fps master (`false`).
- URL overrides for comparison:
  - `?motion=original` forces the masters everywhere.
  - `?motion=smooth` forces the new films wherever they exist.

## Hosting
`tools/v33/build.py` picks the URL for each file:
1. If `R2_V33` is set, the file is served from `R2_V33/<file>`.
2. Otherwise, if `MEDIA_COMMIT` is set and the file is 19.5 MB or less, it is served from jsDelivr pinned to that commit.
3. Otherwise it is served from the same origin (`/assets/media/v33/<file>`), by Vercel.

Vercel serves byte ranges (`206 Partial Content`), so seeking works on every route.

## Optional: move the films to R2 (recommended for production)
You don't need to do this for the preview or for launch.

1. In Cloudflare R2, bucket `portfolio-frames`, create a new folder `world-previews-v33/`. Leave the existing `world-previews/` folder unchanged.
2. Upload every `assets/media/v33/world-0*.mp4` file into it, keeping the same file names.
3. Tell Claude when it's done. Claude will then:
   - rebuild with `R2_V33=https://pub-88341f47988743aba3154d2af5c6327e.r2.dev/world-previews-v33`;
   - check each URL for 200 and 206 responses, `video/mp4` and the file sizes before switching;
   - check CORS (`Access-Control-Allow-Origin`) the same way as for the current masters.

## v3.3.1: launch hosting decision and upload checklist

- **For launch (2 Jan 2027) the verified v3.3 hosting stays**: jsDelivr pinned to commit `536c4bd` for files up to 19.5 MB, Vercel same-origin for `world-04-1080.mp4` and `world-05-1080.mp4`. This session has no Cloudflare access, so moving to R2 is a post-launch step, done and verified on a separate preview first.
- Download the files from the repository folder `assets/media/v33/` (branch `claude/busy-volta-5rtmib`, or `main` once merged). Upload them to `portfolio-frames/world-previews-v33/` with the same names and content type `video/mp4`.
- Check each upload against these SHA-256 checksums:

```
1dfe3a6bd2ac012aba9b888ba5db1d81c9c714af9ead6b5e7091f2e63e1681ab  world-01-1080.mp4
71626823dfcbe0cb3c17c933ee429a337bdae1e2e9712dadfaef489d0d1d7122  world-01-720.mp4
a6e9636fcea13bf7fca7fbc44bad87cd14b73380e6c9472ff7ce8a711b16afa7  world-01-portrait.mp4
1382ce604a7d2a18ace7c755d6f0b2894a00b1d23d296c89ab580a3bdec82a26  world-02-1080.mp4
6c217470741b4e071b169d5de55971840d23a2971e520692c5f96ef6cddce1b3  world-02-720.mp4
a75d0806a0e2a653b2fe8f02f249ea325a64071b14861b875d7e612b95bd0161  world-02-portrait.mp4
d90557b725e25ba3484c54582fc494e024bd00ef8c0945f92cf9ca424c65cd53  world-03-1080.mp4
ca05a12cd9eaf67eec28a29d5602865cb079593457ce2430d4b0cb09727f3b65  world-03-720.mp4
29bb43fe22eb09c8b100538dee4be924d16e6dc1a8accb07cfbf0ab0c79bfd1b  world-03-portrait.mp4
712ebaad9fcb9da2520062ffbe11f247f5cebb033b2d95325c523e74757ae7e1  world-04-1080.mp4
e44503389efab7a2b9d8d6128e9dba9f96bfaade46ac5cbe31d93f787553ae99  world-04-720.mp4
a2249f5ccfd1d1a776784724024db6d280a9ebfaa42f9da9940f6e03bf434955  world-04-portrait.mp4
ab2b975234a01316962a8bd25c9973395eb7956e95abee8c37c9c7f042440dab  world-05-1080.mp4
57a9774c1900f6607861e75976af4bfa5dd4dcd98161b3ef69ec8e97d1a2ce16  world-05-720.mp4
0996b89e6dd54833e9a308b164a97f7184f28a042812bc37ea6a1fff71252074  world-05-portrait.mp4
```

- The six v3.3.1 Commercial film files (`assets/media/v331/`) can go to `portfolio-frames/gallery/ads-web/` the same way, with the same names. The originals in `gallery/ads/` stay untouched and remain the fallback:

```
59291d4762dfe8e4d3b4ea0e4984e7dfe90b69b5c87f1854a4d532d24c373261  911-commercial-1080.mp4
1418570ae50d0cc93a59a83dd62c68f44d82e9059450a19e89ec82b55d292ce7  911-commercial-720.mp4
4e8a69b4acae09a6e984804dd1244b6faeb607205a21cbd2ca7bf66f9ed7e95d  chocolate-bar-web.mp4
3d9fecce10c7a11d4acfba81b0100583bf08891c0fb264b92ef29c179b22a33d  facewash-web.mp4
fd550e0dfb1ec8b3cf14bced5c4471f24a686d85c5f89430edd2b5283ccbb3a2  pepsi-1080.mp4
00beb875e08d3b89231ec2fe34f4a7d961009be200cc804aa29981266f1c30c0  shoe-web.mp4
```
