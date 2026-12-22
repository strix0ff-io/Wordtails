# This Source Code Form is subject to the terms of the Mozilla Public
# License, v. 2.0. If a copy of the MPL was not distributed with this
# file, You can obtain one at https://mozilla.org/MPL/2.0/.

"""Turns the frames of app.ts and chat.ts into animated WebP pictures with round corners.

python3 scripts/readme/encode.py <folder with the frames> [language/scene...] [--fast]   (needs Pillow)
"""
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw

OUT = Path(__file__).resolve().parents[2] / 'docs' / 'media'
RADIUS = 36
QUALITY = 27
METHOD = 4 if '--fast' in sys.argv else 6
FADE = 3  # frames that lead from the end back to the beginning


def corners(size):
    """The mask of a rounded screen and a thin line around it, seen on light and on dark pages."""
    big = (size[0] * 4, size[1] * 4)
    mask = Image.new('L', big, 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, big[0] - 1, big[1] - 1), RADIUS * 4, fill=255)
    line = Image.new('L', big, 0)
    ImageDraw.Draw(line).rounded_rectangle((0, 0, big[0] - 1, big[1] - 1), RADIUS * 4, outline=255, width=10)
    return mask.resize(size, Image.LANCZOS), line.resize(size, Image.LANCZOS)


def encode(folder):
    folder = Path(folder)
    files = sorted(folder.glob('*.png'))
    name = folder.name
    first = Image.open(files[0]).convert('RGB')
    mask, line = corners(first.size)
    grey = Image.new('RGB', first.size, (150, 160, 170))
    fade = 0 if name == 'chat' else FADE
    frames, times = [], []
    last = None
    for i, file in enumerate(files):
        ms = int(file.stem.split('-')[1])
        im = Image.open(file).convert('RGB')
        left = len(files) - i
        if left <= fade:
            im = Image.blend(im, first, 1 - left / (fade + 1))
        if last is not None and ImageChops.difference(im, last).getbbox() is None:
            times[-1] += ms
            continue
        last = im
        out = Image.composite(grey, im, line) if name != 'chat' else im.copy()
        out.putalpha(mask)
        frames.append(out)
        times.append(ms)
    target = OUT / folder.parent.name / f'{name}.webp'
    target.parent.mkdir(parents=True, exist_ok=True)
    frames[0].save(target, save_all=True, append_images=frames[1:], duration=times, loop=0, quality=QUALITY, alpha_quality=80, method=METHOD, kmin=100, kmax=400)
    return f'{target.relative_to(OUT)}: {len(frames)} frames, {sum(times) / 1000:.1f} s, {target.stat().st_size // 1024} KB'


if __name__ == '__main__':
    root = Path(sys.argv[1])
    jobs = [root / x for x in sys.argv[2:] if x != '--fast'] or [p for p in sorted(root.glob('*/*')) if p.is_dir()]
    with ProcessPoolExecutor(6) as pool:
        for line in pool.map(encode, jobs):
            print(line, flush=True)
