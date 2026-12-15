"""Trace a colour-reduced image into an SVG of flat shapes.

Usage: python3 trace.py <quantized.png> <out.svg> [--drop-background]
                [--tolerance 1.0] [--min-area 12]

Steps:
1. Read the pixels (ImageMagick writes them as raw RGB bytes).
2. For each colour, find the edges between its pixels and other pixels and
   chain them into closed outlines (holes come out as separate loops; the
   even-odd fill rule cuts them out).
3. Simplify each outline with Ramer-Douglas-Peucker, drop specks, and draw it
   with quadratic curves through the midpoints, so staircase pixel edges
   become smooth curves.
"""

import subprocess
import sys
from collections import defaultdict


def read_pixels(path):
    """Return width, height and a flat list of (r, g, b) tuples."""
    size = subprocess.run(
        ["magick", "identify", "-format", "%w %h", path],
        capture_output=True, text=True, check=True,
    ).stdout.split()
    width, height = int(size[0]), int(size[1])
    raw = subprocess.run(
        ["magick", path, "-alpha", "off", "-depth", "8", "rgb:-"],
        capture_output=True, check=True,
    ).stdout
    pixels = [tuple(raw[i:i + 3]) for i in range(0, len(raw), 3)]
    return width, height, pixels


def boundary_loops(mask, width, height):
    """Closed outlines around the True pixels of a mask, along pixel edges.

    Each inside pixel contributes the edges it shares with outside pixels,
    oriented clockwise around the inside. Chaining edge ends to edge starts
    gives closed loops.
    """
    def inside(x, y):
        return 0 <= x < width and 0 <= y < height and mask[y * width + x]

    nexts = defaultdict(list)
    for y in range(height):
        row = y * width
        for x in range(width):
            if not mask[row + x]:
                continue
            if not inside(x, y - 1):
                nexts[(x, y)].append((x + 1, y))
            if not inside(x + 1, y):
                nexts[(x + 1, y)].append((x + 1, y + 1))
            if not inside(x, y + 1):
                nexts[(x + 1, y + 1)].append((x, y + 1))
            if not inside(x - 1, y):
                nexts[(x, y + 1)].append((x, y))

    loops = []
    while nexts:
        start = next(iter(nexts))
        loop = [start]
        point = start
        while True:
            options = nexts[point]
            following = options.pop()
            if not options:
                del nexts[point]
            if following == start:
                break
            loop.append(following)
            point = following
            if point not in nexts:  # defensive: an open chain
                break
        loops.append(loop)
    return loops


def area(loop):
    """Signed area (shoelace formula)."""
    total = 0
    for i, (x1, y1) in enumerate(loop):
        x2, y2 = loop[(i + 1) % len(loop)]
        total += x1 * y2 - x2 * y1
    return total / 2


def simplify(points, tolerance):
    """Ramer-Douglas-Peucker on an open polyline."""
    if len(points) < 3:
        return points
    (x1, y1), (x2, y2) = points[0], points[-1]
    dx, dy = x2 - x1, y2 - y1
    length = (dx * dx + dy * dy) ** 0.5 or 1e-9
    worst, index = 0.0, 0
    for i in range(1, len(points) - 1):
        px, py = points[i]
        distance = abs(dy * px - dx * py + x2 * y1 - y2 * x1) / length
        if distance > worst:
            worst, index = distance, i
    if worst <= tolerance:
        return [points[0], points[-1]]
    left = simplify(points[: index + 1], tolerance)
    right = simplify(points[index:], tolerance)
    return left[:-1] + right


def simplify_loop(loop, tolerance):
    """Simplify a closed loop by splitting it at its farthest point."""
    if len(loop) < 4:
        return loop
    far = max(range(len(loop)), key=lambda i: (loop[i][0] - loop[0][0]) ** 2 + (loop[i][1] - loop[0][1]) ** 2)
    first = simplify(loop[: far + 1], tolerance)
    second = simplify(loop[far:] + [loop[0]], tolerance)
    return first[:-1] + second[:-1]


def smooth_path(loop):
    """Quadratic curves through edge midpoints: corners become curves."""
    def mid(a, b):
        return ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)

    def fmt(value):
        text = f"{value:.1f}".rstrip("0").rstrip(".")
        return text or "0"

    count = len(loop)
    start = mid(loop[-1], loop[0])
    parts = [f"M{fmt(start[0])} {fmt(start[1])}"]
    for i in range(count):
        corner = loop[i]
        end = mid(corner, loop[(i + 1) % count])
        parts.append(f"Q{fmt(corner[0])} {fmt(corner[1])} {fmt(end[0])} {fmt(end[1])}")
    return "".join(parts) + "Z"


def main():
    source, target = sys.argv[1], sys.argv[2]
    drop_background = "--drop-background" in sys.argv
    tolerance = float(sys.argv[sys.argv.index("--tolerance") + 1]) if "--tolerance" in sys.argv else 1.0
    min_area = float(sys.argv[sys.argv.index("--min-area") + 1]) if "--min-area" in sys.argv else 12

    width, height, pixels = read_pixels(source)
    counts = defaultdict(int)
    for colour in pixels:
        counts[colour] += 1
    # Paint the most common colour (the background) first, the rarest last.
    colours = sorted(counts, key=counts.get, reverse=True)
    background = colours[0]

    shapes = []
    for colour in colours:
        if colour == background:
            continue
        mask = [p == colour for p in pixels]
        paths = []
        for loop in boundary_loops(mask, width, height):
            if abs(area(loop)) < min_area:
                continue  # a speck left over from the canvas texture
            simple = simplify_loop(loop, tolerance)
            if len(simple) >= 3:
                paths.append(smooth_path(simple))
        if paths:
            hex_colour = "#%02x%02x%02x" % colour
            shapes.append(f'<path fill="{hex_colour}" fill-rule="evenodd" d="{"".join(paths)}"/>')

    backdrop = "" if drop_background else f'<rect width="{width}" height="{height}" fill="#%02x%02x%02x"/>' % background
    svg = (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} {height}" width="{width}" height="{height}">'
        + backdrop + "".join(shapes) + "</svg>"
    )
    with open(target, "w") as handle:
        handle.write(svg)
    print(f"{target}: {len(colours)} colours, {len(shapes)} layers, {len(svg)} bytes")


if __name__ == "__main__":
    main()
