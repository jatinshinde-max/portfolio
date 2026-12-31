# v3.1 media audit and web derivatives

Measured with ffprobe on the files served from R2 (31 Dec 2026). The R2 masters are not changed or renamed.

## Opening (Section 00): `environment-sequence-01/Sequence1.mp4` (R2 master)

| | Master (v3 served this to everyone) |
|---|---|
| Codec | H.264 Main, yuv420p |
| Resolution / rate | 1920 × 1080, 30 fps, 240 frames, 8.0 s |
| Bitrate / size | 16.0 Mbps, 16.0 MB |
| Keyframes | every 30 frames (1.0 s) |
| Faststart | yes (`moov` before `mdat`) |

Why this was a problem:
- **Desktop:** a backward scroll step decodes from the previous keyframe, so up to 29 frames for every displayed frame. v3 issued a new seek every 42 ms, often while the last one was still pending.
- **Phones:** played the 16 Mbps file directly, which a 4 Mbps connection cannot sustain.

### v3.1 derivatives: same 240 frames, same 30 fps, same composition (`/assets/media/`)

| File | Used for | Resolution | Keyframe | Size | Avg bitrate | SSIM vs master |
|---|---|---|---|---|---|---|
| `opening-1080.mp4` | desktop scrub | 1920 × 1080 | every 6 frames, no B-frames | 9.5 MB | 9.9 Mbps | 0.992 |
| `opening-720.mp4` | phones in landscape, Save-Data | 1280 × 720 | every 15 | 2.8 MB | 2.9 Mbps | 0.986 (vs 720 scale) |
| `opening-portrait.mp4` | phones in portrait | 608 × 1080 centre crop | every 15 | 4.5 MB | 4.7 Mbps | 0.976 (vs same crop) |
| `opening-poster.webp` / `opening-poster-portrait.webp` | first frame shown before playback | | | 72 / 42 KB | | |

The portrait crop is exactly the region `object-fit: cover` shows on a portrait phone screen, from 9:16 to 19.5:9. Nothing is reframed; the rest of the 1920-wide frame was never visible there.

## Worlds (Section 01): `world-previews/world-0N-preview.mp4` (R2 masters)

| R2 file | World | Frames | Rate | Duration | Bitrate | Size | Keyframes |
|---|---|---|---|---|---|---|---|
| world-05 | **Aurum** (now 01) | 375 | 6.25 fps | 60.0 s | 7.6 Mbps | 57.1 MB | 0 s, 40 s |
| world-03 | **Verdant** (02) | 124 | 6.25 fps | 19.8 s | 4.8 Mbps | 11.8 MB | 0 s, 5.1 s |
| world-01 | **Ashfall** (03) | 111 | 6.25 fps | 17.8 s | 10.4 Mbps | 23.0 MB | 0 s only |
| world-02 | **Luminara** (04) | 166 | 6.25 fps | 26.6 s | 4.4 Mbps | 14.6 MB | 0 s, 11.8 s |
| world-04 | **Helios** (05) | 179 | 6.25 fps | 28.6 s | 7.6 Mbps | 27.0 MB | 0 s only |

All are 1920 × 1080 H.264 High with faststart.

**Source cadence.** The highest frame number on R2 for each world matches the video's frame count: frame_0111 against 111 frames, frame_0165 against 166, frame_0124 against 124, frame_0179 against 179 and frame_0375 against 375. So each preview is the sampled UE5 frame set at 6.25 fps, and R2 holds no denser frames to rebuild from. The 6.25 fps cadence is the source. Re-encoding at 24–30 fps would only duplicate frames, so v3.1 does not do it and does not claim it. Genuine 24–30 fps motion needs the full-rate renders (see the report).

**Desktop.** Re-encoding at 1080p could not make these meaningfully smaller without visible loss, because almost every frame is effectively a keyframe at 6.25 fps. At CRF 22 the files came out at 90–110 % of the master size. Desktop therefore keeps the R2 masters.

### Phone derivatives: same frames, 6.25 fps, centre crop, keyframe every 13 frames

| File | Size | Avg bitrate |
|---|---|---|
| `world-05-portrait.mp4` (Aurum) | 14.7 MB | 1.96 Mbps |
| `world-03-portrait.mp4` (Verdant) | 4.2 MB | 1.69 Mbps |
| `world-01-portrait.mp4` (Ashfall) | 5.7 MB | 2.57 Mbps |
| `world-02-portrait.mp4` (Luminara) | 5.0 MB | 1.51 Mbps |
| `world-04-portrait.mp4` (Helios) | 7.5 MB | 2.10 Mbps |

On v3, phones streamed the 4–10 Mbps masters. These stream at 1.5–2.6 Mbps.

## Hosting

The derivatives are in the repository under `/assets/media/` (53 MB) and are served same-origin by Vercel, with range requests and immutable caching from `vercel.json`. To move them to R2 later:
1. Upload the folder as `web/v31/` in bucket `portfolio-frames`.
2. Change the `opening` and `worlds.portrait` URLs in the `MEDIA` manifest. Those are the only lines.

Encoder: ffmpeg/libx264 `-preset slow -tune film -pix_fmt yuv420p -movflags +faststart -an`. The commands are in `tools/v31/README.md`.
