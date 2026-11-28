"""Checks a Watchlist removal recording against motion.md 4.11's criteria, frame by frame.

Input: a directory of frames, either resampled to a constant rate (ffmpeg -vf fps=60) or extracted
as recorded by extract-frames.sh, which writes each frame's time to times.txt; and the screen's
scale in pixels per point. On iOS, use 3; on Android's screenrecord, which pillarboxes the screen into
720x1280, pass the scale in pixels per dp and the x offset of the picture (1.3445 and 73.2 for the
Pixel 10 Pro emulator). It scans three columns (in points): `edge` inside the card's leading padding, `mono`
through the monograms, and `trail` inside the card's trailing padding. A leaving row's slot shows
the accent in the edge column as soon as the row moves; the trail column shows it only once the
row has fully left.

It reports:
- the frames of the slide (accent at the edge, not yet at the trail) and of the collapse (the slot
  shrinking), and the frames between the slide's end and the collapse's start (the hand-over);
- the largest movement of anything above the slot (rows, card top);
- the largest disagreement between the rows below and the slot's bottom, and between the card's
  bottom edge and the last row, during the collapse;
- any background gap inside the card on any frame;
- whether the slot's height and the card's bottom only ever decrease;
- each collapse frame's progress against easing.move (cubic-bezier(0.2, 0, 0, 1)) over 200 ms.

Usage: python3 removal-frames.py <frames> --scale 3 [--xoff 0] [--fps 60] [--edge 22] [--mono 50]
       [--trail 380] [--top 150] [--bottom 780] [--theme light] [--circle 20]

Reading it:
- Set --top to the card's top when the first row leaves, or the caption's background counts as a
  gap above the card.
- The edge column crosses the card's rounded corners, so the first row's corner reads as up to
  2 points of movement above the slot.
- When the last row leaves, the card's edge follows the slot itself, so "card edge vs last row"
  doesn't apply.
- H.264 shows a 1-pixel accent line, the slot's last pixel, as dark gray.
- simctl's recordings have irregular frame times, so on iOS read the geometry and take timing from
  Android's screenrecord or a release profile.
"""
import argparse
import glob
import os

from PIL import Image

THEMES = {
    'light': {'bg': (0xF3, 0xF4, 0xF6), 'surface': (0xFF, 0xFF, 0xFF), 'accent': (0x2E, 0x4B, 0xFF)},
    'dark': {'bg': (0x0B, 0x0D, 0x11), 'surface': (0x16, 0x19, 0x1F), 'accent': (0x6E, 0x86, 0xFF)},
}


def classify(px, colors):
    best, dist = 'other', 1e9
    for name in ('bg', 'surface', 'accent'):
        d = max(abs(a - b) for a, b in zip(px[:3], colors[name]))
        if d < dist:
            best, dist = name, d
    return best if dist <= 8 else 'other'


def runs(labels):
    out, start = [], 0
    for i in range(1, len(labels) + 1):
        if i == len(labels) or labels[i] != labels[start]:
            out.append((labels[start], start, i))
            start = i
    return out


def bezier(x1, y1, x2, y2):
    def sample(t, a, b):
        return 3 * a * t * (1 - t) ** 2 + 3 * b * t * t * (1 - t) + t ** 3

    def solve(x):
        lo, hi = 0.0, 1.0
        for _ in range(60):
            mid = (lo + hi) / 2
            if sample(mid, x1, x2) < x:
                lo = mid
            else:
                hi = mid
        return sample((lo + hi) / 2, y1, y2)
    return solve


MOVE = bezier(0.2, 0, 0, 1)


def scan(path, a, colors):
    img = Image.open(path).convert('RGB')
    s = a.scale
    top, bottom = int(a.top * s), min(int(a.bottom * s), img.size[1])

    def col(x):
        return [classify(img.getpixel((int(a.xoff + x * s), y)), colors) for y in range(top, bottom)]

    def pt(v):
        return round((top + v) / s, 2)

    edge, mono, trail = col(a.edge), col(a.mono), col(a.trail)
    er = runs(edge)
    big = [r for r in er if r[0] != 'bg' and (r[2] - r[1]) >= 4 * s]
    f = {}
    if big:
        c_top, c_bot = big[0][1], big[-1][2]
        f['card'] = (pt(c_top), pt(c_bot))
        f['gaps'] = [(pt(g[1]), pt(g[2])) for g in er if g[0] == 'bg' and g[1] > c_top and g[2] < c_bot
                     and (g[2] - g[1]) > 2]
    acc = [r for r in er if r[0] == 'accent' and (r[2] - r[1]) >= 1]
    f['slot'] = (pt(acc[0][1]), pt(acc[-1][2])) if acc else None
    f['gone'] = any(r[0] == 'accent' and (r[2] - r[1]) >= 4 * s for r in runs(trail))
    circles = [r for r in runs(mono) if r[0] == 'other' and (r[2] - r[1]) >= a.circle * s]
    f['rows'] = [pt((r[1] + r[2]) / 2) for r in circles]
    return f


def main():
    p = argparse.ArgumentParser()
    p.add_argument('dir')
    p.add_argument('--scale', type=float, default=3)
    p.add_argument('--xoff', type=float, default=0)
    p.add_argument('--fps', type=float, default=60)
    p.add_argument('--edge', type=float, default=22)
    p.add_argument('--mono', type=float, default=50)
    p.add_argument('--trail', type=float, default=380)
    p.add_argument('--top', type=float, default=150)
    p.add_argument('--bottom', type=float, default=780)
    p.add_argument('--theme', default='light')
    p.add_argument('--circle', type=float, default=20)
    p.add_argument('--verbose', action='store_true')
    a = p.parse_args()
    colors = THEMES[a.theme]
    paths = sorted(glob.glob(os.path.join(a.dir, '*.png')))
    frames = [scan(path, a, colors) for path in paths]
    ms = 1000 / a.fps
    # The recorder's own times, when extract.sh wrote them; otherwise a constant rate.
    times_file = os.path.join(a.dir, 'times.txt')
    if os.path.exists(times_file):
        times = [float(t) for t in open(times_file).read().split()]
    else:
        times = [i * ms for i in range(len(frames))]

    slot_frames = [i for i, f in enumerate(frames) if f['slot']]
    if not slot_frames:
        print('No slot found.')
        return
    first_slot = slot_frames[0]
    slot_top = frames[first_slot]['slot'][0]
    full = frames[first_slot]['slot'][1] - slot_top
    base = frames[max(0, first_slot - 1)]
    above0 = [r for r in base['rows'] if r < slot_top]
    card_top0 = base.get('card', (None,))[0]
    below_base = [r for r in base['rows'] if r > slot_top + full]
    base_below0 = below_base[0] if below_base else 0
    edge0 = (base['card'][1] - base['rows'][-1]) if 'card' in base and base['rows'] else 0

    # The slide ends on the first frame the trail column shows the accent.
    gone = next((i for i in slot_frames if frames[i]['gone']), None)
    heights = [(i, frames[i]['slot'][1] - frames[i]['slot'][0]) for i in slot_frames]
    shrinking = [i for i, h in heights if h < full - 0.6]
    collapse_start = shrinking[0] if shrinking else None
    collapse_end = next((i for i in range(collapse_start or 0, len(frames)) if not frames[i]['slot']), None) \
        if collapse_start is not None else None

    worst_above = 0.0
    worst_below = 0.0
    worst_below_at = None
    worst_edge = 0.0
    gaps = []
    nonmono = []
    prev_h, prev_bot = None, None
    curve = []
    start_at = max(0, first_slot - 1)
    for i, f in enumerate(frames):
        if i < start_at:
            continue
        above = [r for r in f['rows'] if r < slot_top]
        if len(above) == len(above0):
            worst_above = max([worst_above] + [abs(x - y) for x, y in zip(above, above0)])
        if card_top0 is not None and 'card' in f:
            worst_above = max(worst_above, abs(f['card'][0] - card_top0))
        if f.get('gaps'):
            gaps.append((i, f['gaps']))
        if collapse_start is not None and i >= collapse_start and f['slot']:
            bottom = f['slot'][1]
            below = [r for r in f['rows'] if r > bottom]
            if below:
                d = abs((below[0] - bottom) - (base_below0 - (slot_top + full)))
                if d > worst_below:
                    worst_below, worst_below_at = d, (i, below[0], bottom)
            h = bottom - f['slot'][0]
            if prev_h is not None and h > prev_h + 0.5:
                nonmono.append((i, 'slot', prev_h, h))
            prev_h = h
            if 'card' in f and f['rows']:
                edge_gap = f['card'][1] - f['rows'][-1]
                worst_edge = max(worst_edge, abs(edge_gap - edge0))
                if prev_bot is not None and f['card'][1] > prev_bot + 0.5:
                    nonmono.append((i, 'card', prev_bot, f['card'][1]))
                prev_bot = f['card'][1]
            curve.append((i, times[i], round(1 - h / full, 3)))
    print(f'frames: {len(frames)} at {a.fps:g} fps; slot {slot_top}..{slot_top + full:.1f} ({full:.1f} pt)')
    print(f'slide: accent from frame {first_slot}; row gone (trail) at frame {gone}')
    print(f'collapse: frames {collapse_start}..{collapse_end} '
          f'({times[collapse_end] - times[collapse_start]:.0f} ms)'
          if collapse_start is not None and collapse_end else
          f'collapse: start {collapse_start}, end {collapse_end}')
    if gone is not None and collapse_start is not None:
        print(f'hand-over: {collapse_start - gone - 1} frame(s) between the row leaving and the slot shrinking')
    print(f'above: largest movement {worst_above:.2f} pt')
    print(f'below vs slot: largest disagreement {worst_below:.2f} pt at {worst_below_at}')
    print(f'card edge vs last row: largest disagreement {worst_edge:.2f} pt')
    print(f'gaps inside the card: {gaps if gaps else "none"}')
    print(f'non-monotonic steps: {nonmono if nonmono else "none"}')
    # Fit the collapse's start time once, then compare every frame with easing.move over 200 ms.
    if curve:
        best = None
        t0s = [times[collapse_start] - k for k in range(0, 34)]
        for t0 in t0s:
            err = max(abs(p - MOVE(min(1, max(0, (t - t0) / 200)))) for _, t, p in curve)
            if best is None or err < best[0]:
                best = (err, t0)
        err, t0 = best
        print(f'collapse vs easing.move: start fitted at {t0:.0f} ms, largest error {err * full:.1f} pt')
        steps = [times[i + 1] - times[i] for i in range(len(times) - 1)
                 if collapse_start - 1 <= i < (collapse_end or len(times) - 1)]
        dropped = [round(s) for s in steps if s > 1.5 * 1000 / 60]
        print(f'frame gaps during the collapse over 1.5 frames: {dropped if dropped else "none"}')
        if gone is not None:
            print(f'slide: first accent at {times[first_slot]:.0f} ms, row gone at {times[gone]:.0f} ms;'
                  f' collapse fitted start {t0 - times[first_slot]:.0f} ms after the first accent')
        for i, t, p in curve:
            print('  ', i, f'{t:.0f} ms', p, 'diff', round((p - MOVE(min(1, max(0, (t - t0) / 200)))) * full, 1), 'pt')
    if a.verbose:
        for i, f in enumerate(frames):
            print(i, f)


if __name__ == '__main__':
    main()
