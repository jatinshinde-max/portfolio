#!/usr/bin/env python3
"""Turn playback.cjs result.json files into markdown table rows.

usage: python3 summarise.py <run-dir> [<run-dir> ...]
For each run it prints the Opening window and one row per World, measured from the
selected (top) video: seconds of currentTime advanced in the window, frames presented
(requestVideoFrameCallback), paused state, waiting events, and the screenshot analysis that
analyse.py writes into result.json ("frames": black shots, changing shot pairs).
"""
import json, os, sys


def sel(delta):
    """The video a visitor sees: the one carrying the 'top' class, else the playing one."""
    top = [d for d in delta if 'top' in (d.get('cls') or '')]
    if top:
        return top[0]
    play = [d for d in delta if not d['paused']]
    return play[0] if play else (delta[0] if delta else None)


def shots(a):
    """'0/16 black · 15/15 changing': a playing 6.25 fps film changes between ~300 ms shots."""
    if not a:
        return ''
    return f"{a['blackShots']}/{a['shots']} black · {a['changing']}/{a['shots'] - 1} changing"


def fmt(d):
    if not d:
        return 'n/a', 'n/a', 'n/a', 'n/a'
    return f"{d['dt']:.2f} s", str(d['frames']), 'paused' if d['paused'] else 'playing', str(d.get('waits', 0))


for run in sys.argv[1:]:
    R = json.load(open(os.path.join(run, 'result.json')))
    A = R.get('frames', {})
    name = os.path.basename(run.rstrip('/'))
    print(f"\n### {name} ({R['build']}, {R['dev']}{' ' + ' '.join(R['flags']) if R['flags'] else ''})\n")
    print('| Item | Advanced | Frames | State | Waits | Shots: black · changing | First motion |')
    print('|---|---|---|---|---|---|---|')
    o = R['opening']
    for key, label in (('window', 'Opening'), ('afterResume', 'Opening after background')):
        if key in o:
            d = sel(o[key]['delta'])
            bf = shots(A.get('open' if key == 'window' else 'open-resume'))
            print(f"| {label} | {' | '.join(fmt(d))} | {bf} | |")
    for w in R['worlds']:
        d = sel(w['window']['delta'])
        bf = shots(A.get(f"w{w['i']}"))
        fm = f"{w['firstMotionMs']} ms" if w['firstMotionMs'] is not None else 'none'
        print(f"| {w['name']} | {' | '.join(fmt(d))} | {bf} | {fm} |")
    r = R['rapid']
    d = sel(r['window']['delta'])
    print(f"| Rapid 1,3,2,4,0,3 → {r['name']} | {' | '.join(fmt(d))} | {shots(A.get('rapid'))} | |")
    off = R['offscreen']
    print(f"| Off screen | all paused: {all(x['paused'] for x in off)} | | | | | |")
    d = sel(R['backOnScreen']['delta'])
    print(f"| Back on screen | {' | '.join(fmt(d))} | {shots(A.get('back'))} | |")
    if R['errors']:
        print(f"\nPage errors: {R['errors'][:3]}")
