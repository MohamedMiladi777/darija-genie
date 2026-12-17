"""Trace a painting into an SVG of flat, solid shapes in its own colours.

Usage: python3 trace-painting.py <interaction|ready> <source.jpeg> <out.svg>

trace.py suits pictures with a few flat colours. A painting has thousands, and
needs more care:
1. Cut the paper away, starting from the picture's edges.
2. Choose 34 colours the way the eye compares them, so that a small red hat
   keeps its colour among large brown walls.
3. Give specks to the colour around them, except where small marks matter
   (faces, hands, the signature).
4. Draw a soft, blurred version underneath, so no gap between two shapes
   shows the page.

Needs Pillow. The outlines come from trace.py.
"""

import sys

from PIL import Image, ImageChops, ImageDraw, ImageFilter

# Don't leave a __pycache__ folder beside the scripts.
sys.dont_write_bytecode = True
from trace import area, boundary_loops, simplify_loop, smooth_path  # noqa: E402

SCALE = 2  # traced at twice the size, for smoother outlines
COLOURS = 34

# What differs per painting. Coordinates are pixels of the source picture;
# boxes are (left, top, right, bottom).
PAINTINGS = {
    "interaction": {
        "paper": 0.06,  # how far from white still counts as paper
        "paper_inside": [],
        "tolerance": 0.75,  # how closely outlines follow the paint
        "speck": 40,  # smaller regions join their neighbour
        "detail": [(285, 512, 490, 615), (380, 570, 430, 705), (553, 772, 612, 808)],
        # White paint looks just like the paper, so these stay whole: the men
        # in their robes, and the awning.
        "solid": [
            [(283, 530), (325, 513), (375, 525), (385, 585), (400, 600), (424, 590),
             (422, 535), (455, 525), (488, 545), (487, 590), (528, 630), (545, 740),
             (560, 835), (430, 865), (270, 835), (240, 700), (243, 620), (290, 580)],
            [(195, 487), (360, 385), (650, 310), (674, 312), (682, 450), (650, 490),
             (570, 545), (498, 430), (340, 465), (205, 492)],
        ],
        # Below this line the robes fade into the paper, as they were painted.
        "robes_end": 815,
        "haze": None,
    },
    "ready": {
        "paper": 0.10,
        # Paper enclosed by the gold tassel, which the edges can't reach.
        "paper_inside": [(585, 255), (644, 222), (600, 270), (610, 290)],
        "tolerance": 0.8,
        "speck": 45,
        "detail": [(420, 175, 570, 250), (0, 495, 180, 690)],
        "solid": None,  # no pale washes: everything left is solid paint
        "robes_end": None,
        # Grey haze around the tassel: only the gold strokes here are paint.
        "haze": [(618, 128), (690, 120), (690, 350), (630, 345), (572, 288),
                 (590, 232), (606, 196)],
    },
}


def scaled(points):
    return [(x * SCALE, y * SCALE) for x, y in points]


def polygon_mask(size, polygons):
    """White inside the polygons, black outside."""
    mask = Image.new("L", size, 0)
    for polygon in polygons:
        ImageDraw.Draw(mask).polygon(scaled(polygon), fill=255)
    return mask


def paper_mask(picture, painting):
    """White where the picture is paper, black where it is paint."""
    width, height = picture.size
    red, green, blue = picture.split()
    darkest = ImageChops.darker(ImageChops.darker(red, green), blue)
    limit = 255 * (1 - painting["paper"])
    near_white = darkest.point(lambda value: 255 if value >= limit else 0)

    # Only near-white areas connected to the edges are paper. Others are paint.
    edges = [(x, y) for x in range(0, width, 20) for y in (0, height - 1)]
    edges += [(x, y) for y in range(0, height, 20) for x in (0, width - 1)]
    for seed in edges + scaled(painting["paper_inside"]):
        if near_white.getpixel(seed) == 255:
            ImageDraw.floodfill(near_white, seed, 128)
    paper = near_white.point(lambda value: 255 if value == 128 else 0)

    if painting["solid"]:
        end = painting["robes_end"]
        robes = [(x, min(y, end)) for x, y in painting["solid"][0]]
        paper = ImageChops.subtract(paper, polygon_mask(picture.size, [robes]))
        blur, cut = 2, 110
    else:
        # Grow over the grey rim an earlier cut-out left around the figure.
        paper = paper.filter(ImageFilter.MaxFilter(9))
        blur, cut = 3, 128
    # Blurring and cutting again rounds the jagged pixel edge.
    paper = paper.filter(ImageFilter.GaussianBlur(blur))
    paper = paper.point(lambda value: 255 if value > cut else 0)

    if painting["haze"]:
        zone = polygon_mask(picture.size, [painting["haze"]])
        saturation = picture.convert("HSV").split()[1].filter(ImageFilter.GaussianBlur(2))
        grey = saturation.point(lambda value: 0 if value > 62 else 255)
        paper = ImageChops.lighter(paper, ImageChops.darker(zone, grey))
    return paper


def paint_pixels(picture, paper, solid):
    """The pixels to draw, in two groups: full paint, and washes.

    A wash is thin paint that lets white paper through. The palest are left
    out, so the page shows instead of a whitish patch. The others are
    strengthened to the colour the paint has without the paper behind it.
    """
    width, height = picture.size
    pixels, is_paper = picture.load(), paper.load()
    is_solid = solid.load() if solid else None
    full, washes = [], []
    for y in range(height):
        for x in range(width):
            if is_paper[x, y]:
                continue
            colour = pixels[x, y]
            if is_solid is None or is_solid[x, y]:
                full.append((x, y, colour))
                continue
            strength = (255 - min(colour)) / 255 * 2.8
            if strength >= 0.86:
                full.append((x, y, colour))
            elif strength >= 0.585:
                colour = tuple(max(0, round(255 - (255 - v) / 0.72)) for v in colour)
                washes.append((x, y, colour))
    return full, washes


def to_lab(colour):
    """CIE Lab, where distance matches how different colours look.

    Hue is stretched a little, because losing a colour shows more than
    losing a shade.
    """
    linear = []
    for value in colour:
        value /= 255
        linear.append(value / 12.92 if value <= 0.04045 else ((value + 0.055) / 1.055) ** 2.4)
    red, green, blue = linear

    def curve(t):
        return t ** (1 / 3) if t > 0.008856 else 7.787 * t + 16 / 116

    x = curve((0.4124 * red + 0.3576 * green + 0.1805 * blue) / 0.95047)
    y = curve(0.2126 * red + 0.7152 * green + 0.0722 * blue)
    z = curve((0.0193 * red + 0.1192 * green + 0.9505 * blue) / 1.08883)
    return (116 * y - 16, 500 * (x - y) * 1.5, 200 * (y - z) * 1.2)


def distance(a, b):
    return sum((p - q) ** 2 for p, q in zip(a, b))


def coarse(colour):
    """Colours this close count as one while choosing the palette."""
    return tuple(value >> 3 for value in colour)


def choose_colours(pixels, count):
    """k-means over the colours used. Returns the palette, and which palette
    entry each coarse colour belongs to."""
    totals = {}
    for _, _, colour in pixels:
        total = totals.setdefault(coarse(colour), [0, 0, 0, 0])
        total[0] += 1
        for channel in range(3):
            total[channel + 1] += colour[channel]
    keys = list(totals)
    sizes = [totals[key][0] for key in keys]
    means = [[totals[key][c] / totals[key][0] for c in (1, 2, 3)] for key in keys]
    labs = [to_lab(mean) for mean in means]
    # A power below 1 gives rare colours a fair say.
    weights = [size ** 0.6 for size in sizes]

    # Start from colours far apart from each other, the common ones first.
    everything = range(len(keys))
    centres = [labs[max(everything, key=lambda i: weights[i])]]
    gaps = [distance(lab, centres[0]) for lab in labs]
    while len(centres) < min(count, len(keys)):
        farthest = max(everything, key=lambda i: gaps[i] * weights[i])
        centres.append(labs[farthest])
        gaps = [min(gap, distance(lab, labs[farthest])) for gap, lab in zip(gaps, labs)]

    for _ in range(12):
        owners = [min(range(len(centres)), key=lambda c: distance(lab, centres[c])) for lab in labs]
        for centre in range(len(centres)):
            members = [i for i in everything if owners[i] == centre]
            if members:
                total = sum(weights[i] for i in members)
                centres[centre] = tuple(
                    sum(labs[i][axis] * weights[i] for i in members) / total for axis in range(3)
                )

    palette = []
    for centre in range(len(centres)):
        members = [i for i in everything if owners[i] == centre]
        total = sum(sizes[i] for i in members) or 1
        palette.append(tuple(round(sum(means[i][c] * sizes[i] for i in members) / total) for c in range(3)))
    return palette, dict(zip(keys, owners))


def absorb_specks(data, width, height, painting):
    """Give each small region to the neighbour it touches most."""
    data = bytearray(data)
    for _ in range(3):  # an absorbed speck can leave another one behind
        seen = bytearray(len(data))
        changed = False
        for start in range(len(data)):
            if seen[start] or data[start] == 0:
                continue
            colour = data[start]
            seen[start] = 1
            waiting, region, touching = [start], [], {}
            while waiting:
                at = waiting.pop()
                region.append(at)
                x = at % width
                neighbours = (
                    (at - 1, x > 0), (at + 1, x < width - 1),
                    (at - width, at >= width), (at + width, at < width * (height - 1)),
                )
                for near, inside in neighbours:
                    if not inside:
                        continue
                    if data[near] != colour:
                        touching[data[near]] = touching.get(data[near], 0) + 1
                    elif not seen[near]:
                        seen[near] = 1
                        waiting.append(near)
            x, y = start % width / SCALE, start // width / SCALE
            in_detail = any(l <= x <= r and t <= y <= b for l, t, r, b in painting["detail"])
            if len(region) < (9 if in_detail else painting["speck"]) and touching:
                if len(touching) > 1:
                    touching.pop(0, None)  # prefer paint over paper
                winner = max(touching, key=touching.get)
                for at in region:
                    data[at] = winner
                changed = True
        if not changed:
            break
    return bytes(data)


def draw(data, number, colour, size, tolerance, least, stroke):
    """One <path> holding every shape of one colour, or None."""
    mask = [value == number for value in data]
    shapes = []
    for loop in boundary_loops(mask, *size):
        if abs(area(loop)) < least:
            continue
        simple = simplify_loop(loop, tolerance)
        if len(simple) >= 3:
            shapes.append(smooth_path(simple))
    if not shapes:
        return None
    paint = "#%02x%02x%02x" % tuple(colour)
    # The thin outline covers the hairline gaps between neighbouring shapes.
    return (
        f'<path fill="{paint}" stroke="{paint}" stroke-width="{stroke}" '
        f'stroke-linejoin="round" fill-rule="evenodd" d="{"".join(shapes)}"/>'
    )


def base_coat(picture, data, size):
    """Nine blurred colours, a little smaller than the painting itself."""
    painted = Image.frombytes("L", size, data).point(lambda value: 255 if value else 0)
    inside = painted.filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.MinFilter(9))
    soft = picture.filter(ImageFilter.GaussianBlur(9)).quantize(9, dither=Image.Dither.NONE)
    palette = soft.getpalette()
    # Numbers from 1, so 0 can mean "nothing here".
    numbers = Image.frombytes("L", size, soft.tobytes()).point(lambda value: value + 1)
    numbers = Image.composite(numbers, Image.new("L", size, 0), inside)
    coat = numbers.filter(ImageFilter.ModeFilter(9)).tobytes()
    return [draw(coat, i + 1, palette[i * 3:i * 3 + 3], size, 3, 150, 5) for i in range(9)]


def main():
    name, source, target = sys.argv[1:4]
    painting = PAINTINGS[name]

    picture = Image.open(source).convert("RGB")
    picture = picture.resize((picture.width * SCALE, picture.height * SCALE), Image.LANCZOS)
    if not painting["solid"]:
        picture = picture.filter(ImageFilter.MedianFilter(3))  # canvas texture
    size = picture.size

    solid = polygon_mask(size, painting["solid"]) if painting["solid"] else None
    groups = paint_pixels(picture, paper_mask(picture, painting), solid)

    # Number every pixel with its colour. 0 is paper.
    numbered, palette = Image.new("L", size, 0), [None]
    put = numbered.load()
    for pixels, count in zip(groups, (COLOURS, 6)):
        if not pixels:
            continue
        colours, owner = choose_colours(pixels, count)
        for x, y, colour in pixels:
            put[x, y] = len(palette) + owner[coarse(colour)]
        palette += colours
    if not painting["solid"]:
        numbered = numbered.filter(ImageFilter.ModeFilter(3))
    data = absorb_specks(numbered.tobytes(), *size, painting)

    # The base coat first, then the commonest colour to the rarest.
    order = sorted(range(1, len(palette)), key=data.count, reverse=True)
    paths = base_coat(picture, data, size)
    paths += [draw(data, i, palette[i], size, painting["tolerance"], 7, 1) for i in order]
    paths = [path for path in paths if path]

    with open(target, "w") as handle:
        handle.write(
            f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {size[0]} {size[1]}" '
            f'width="{size[0]}" height="{size[1]}">{"".join(paths)}</svg>'
        )
    print(f"{target}: {len(paths)} layers")


if __name__ == "__main__":
    main()
