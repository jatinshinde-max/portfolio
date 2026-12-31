# v3.1 build

`python3 tools/v31/build.py` turns `jatin-portfolio-final-v3.html` (unchanged rollback) into `jatin-portfolio-final-v3.1.html`.

The script only makes exact-string replacements and fails if any of them does not match. The new code is in this folder:

| File | What it is |
|---|---|
| `opening.js` | Section 00 controller (desktop scrub with one seek in flight; buffered playback on phones) |
| `worlds.js` | Section 01, new order, coalesced input, cancellable transitions, poster-frame start |
| `nav.js` | Chapter skips, Index jumps, return to the beginning, HUD scrim |
| `skip.css`, `closing.css` | Styles for the skips and the closing signature |

## Media derivatives (`/assets/media/`)

```
X="-c:v libx264 -preset slow -profile:v high -tune film -sc_threshold 0 -pix_fmt yuv420p -movflags +faststart -an"
# Opening
ffmpeg -i Sequence1.mp4 $X -bf 0 -crf 21 -g 6 -keyint_min 6 opening-1080.mp4
ffmpeg -i Sequence1.mp4 $X -bf 0 -vf scale=1280:720:flags=lanczos -crf 23 -g 15 -keyint_min 15 opening-720.mp4
ffmpeg -i Sequence1.mp4 $X -bf 0 -vf crop=608:1080:656:0 -crf 23 -g 15 -keyint_min 15 opening-portrait.mp4
ffmpeg -i Sequence1.mp4 -frames:v 1 -c:v libwebp -quality 80 opening-poster.webp
ffmpeg -i Sequence1.mp4 -frames:v 1 -vf crop=608:1080:656:0 -c:v libwebp -quality 80 opening-poster-portrait.webp
# Worlds (phones in portrait), frames unchanged at 25/4 fps
ffmpeg -i world-0N-preview.mp4 $X -vf crop=608:1080:656:0 -r 25/4 -crf 22 -g 13 -keyint_min 13 world-0N-portrait.mp4
```

The sources are the R2 masters `environment-sequence-01/Sequence1.mp4` and `world-previews/world-0N-preview.mp4`. Measurements are in `qa/v31/media.md`.
