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
