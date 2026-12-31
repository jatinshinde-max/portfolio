#!/usr/bin/env python3
"""Black / frozen analysis of the screenshot windows written by playback.cjs.
black: mean luma of the stage region below 8/255. frozen: consecutive shots ~identical
(mean abs diff < 0.6) — shots are ~300 ms apart, longer than one 6.25 fps frame (160 ms)."""
import json, sys, glob, os, re
from PIL import Image, ImageChops, ImageStat
def win(files):
    L, D = [], []
    prev = None
    for f in files:
        im = Image.open(f).convert('L').resize((160, 90))
        L.append(ImageStat.Stat(im).mean[0])
        if prev is not None: D.append(ImageStat.Stat(ImageChops.difference(im, prev)).mean[0])
        prev = im
    run = best = 0
    for d in D:
        run = run + 1 if d < .6 else 0; best = max(best, run)
    return {'shots': len(files), 'minLuma': round(min(L), 1) if L else None, 'blackShots': sum(l < 8 for l in L), 'changing': sum(d >= .6 for d in D), 'longestFrozenRun': best}
for res in sys.argv[1:]:
    R = json.load(open(res)); d = os.path.dirname(res); A = {}
    tags = sorted(set(re.sub(r'-\d+\.jpg$', '', os.path.basename(f)) for f in glob.glob(d + '/*.jpg')))
    for t in tags: A[t] = win(sorted(glob.glob(f'{d}/{t}-[0-9][0-9].jpg')))
    R['frames'] = A; json.dump(R, open(res, 'w'), indent=1)
    print(R['build'], R['dev'], ' '.join(R['flags']), {k: (v['blackShots'], v['changing'], v['longestFrozenRun']) for k, v in A.items()})
