#!/bin/bash
# Full-rate World films: RIFE v4.6 (rife-ncnn-vulkan 20221029) 4x between the rendered frames.
# Every rendered frame is kept unchanged at positions 1, 5, 9, ...; duration is unchanged
# (N source frames at 6.25 fps -> 4N frames at 25 fps, last frame held 160 ms as before).
B=${RIFE_DIR:?path to rife-ncnn-vulkan-20221029-ubuntu (github.com/nihui/rife-ncnn-vulkan releases)}
M=${MASTERS:?folder with world-0N-preview.mp4 copied from R2 world-previews/}
F=${OUT:?output folder}
export VK_ICD_FILENAMES=${VK_ICD_FILENAMES:-/usr/share/vulkan/icd.d/lvp_icd.json}  # CPU (lavapipe); unset on a GPU machine
X264="-c:v libx264 -preset slow -tune film -pix_fmt yuv420p -g 25 -keyint_min 25 -sc_threshold 0 -movflags +faststart -an"
for w in 03 05 01 02 04; do
  d=$F/world-$w; mkdir -p $d/in $d/out
  [ -f $d/in/00000001.png ] || ffmpeg -loglevel error -i $M/world-$w-preview.mp4 -fps_mode passthrough -start_number 1 $d/in/%08d.png
  N=$(ls $d/in | wc -l)
  if [ "$(ls $d/out | wc -l)" -lt $((4*N)) ]; then
    t0=$(date +%s)
    (cd $B && ./rife-ncnn-vulkan -i $d/in -o $d/out -n $((4*N)) -m rife-v4.6 -g 0 -j 2:2:2 >/dev/null 2>&1)
    echo "world-$w N=$N out=$(ls $d/out | wc -l) rife $(( $(date +%s)-t0 )) s" >> $F/log
  fi
  ffmpeg -loglevel error -y -framerate 25 -i $d/out/%08d.png $X264 -crf 21 -maxrate 8M -bufsize 16M $F/world-$w-1080.mp4
  ffmpeg -loglevel error -y -framerate 25 -i $d/out/%08d.png -vf "scale=1280:720:flags=lanczos" $X264 -crf 22 -maxrate 4M -bufsize 8M $F/world-$w-720.mp4
  ffmpeg -loglevel error -y -framerate 25 -i $d/out/%08d.png -vf "crop=608:1080:656:0" $X264 -crf 22 -maxrate 4M -bufsize 8M $F/world-$w-portrait.mp4
  echo "world-$w encoded $(stat -c%s $F/world-$w-1080.mp4) $(stat -c%s $F/world-$w-720.mp4) $(stat -c%s $F/world-$w-portrait.mp4)" >> $F/log
done
echo ALL_DONE >> $F/log
