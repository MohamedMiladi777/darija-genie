"""Turn a traced, SVGO-optimised picture into an artwork file for the app.

Usage: python3 finish.py <traced.svg> <out.svg> --view-box "x y width height"
                (--colour "#a8140c=art-letter-highlight,#a8140c" [--colour ...]
                 | --keep-colours)

Each --colour swaps one traced colour for a CSS variable and the fallback
shown when the file is opened outside the app. --keep-colours leaves the
colours alone, for paintings. The drawing goes inside
<g id="artwork">, the name OnboardingArtwork's <use> looks for.
"""

import argparse
import re

parser = argparse.ArgumentParser()
parser.add_argument("source")
parser.add_argument("target")
parser.add_argument("--view-box", required=True)
colours = parser.add_mutually_exclusive_group(required=True)
colours.add_argument("--colour", action="append", default=[])
colours.add_argument("--keep-colours", action="store_true")
args = parser.parse_args()

variables = dict(colour.split("=", 1) for colour in args.colour)

paths = []
for path in re.findall(r"<path[^>]*/>", open(args.source).read()):
    if args.keep_colours:
        paths.append(path)
        continue
    fill = re.search(r' fill="([^"]+)"', path)
    # SVGO removes fill="#000", because black is SVG's default.
    colour = fill.group(1) if fill else "#000"
    if colour not in variables:
        raise SystemExit(f"No --colour given for {colour}")
    if fill:
        path = path.replace(fill.group(0), "", 1)
    style = f'<path style="fill:var(--{variables[colour]})"'
    paths.append(path.replace("<path", style, 1))

with open(args.target, "w") as handle:
    handle.write(
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{args.view_box}">'
        f'<g id="artwork">{"".join(paths)}</g></svg>'
    )
print(f"{args.target}: {len(paths)} layers")
