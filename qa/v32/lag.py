#!/usr/bin/env python3
"""Desktop Opening scroll-to-frame lag, from the per-animation-frame log in result.json.
lag = |scroll target time − time of the frame actually presented (rVFC mediaTime)|."""
import json, sys
def pct(a, p):
    a = sorted(a); return a[min(len(a) - 1, int(len(a) * p))] if a else None
for res in sys.argv[1:]:
    R = json.load(open(res)); L = R['opening'].get('lag') or []; out = []
    for ps in R['opening'].get('passes', []):
        during = [x for x in L if ps['start'] <= x['t'] <= ps['scrolled'] and x['mt'] >= 0]
        after = [x for x in L if ps['scrolled'] < x['t'] <= ps['end'] and x['mt'] >= 0]
        lag = [abs(x['tgt'] - x['mt']) for x in during]
        frames = len({round(x['mt'], 3) for x in during})
        settle = None
        for k, x in enumerate(after):
            if all(abs(y['tgt'] - y['mt']) < 1 / 30 + 1e-3 for y in after[k:]): settle = round(x['t'] - ps['scrolled']); break
        out.append({'dir': 'down' if ps['dir'] > 0 else 'up', 'meanLagS': round(sum(lag) / len(lag), 3) if lag else None, 'p95LagS': round(pct(lag, .95), 3) if lag else None, 'framesShownDuringScroll': frames, 'rafSamples': len(during), 'settleMsAfterStop': settle, 'finalErrS': round(abs(after[-1]['tgt'] - after[-1]['mt']), 3) if after else None})
    R['lagSummary'] = out; json.dump(R, open(res, 'w'), indent=1)
    print(R['build'], out)
