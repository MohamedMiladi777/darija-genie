# Tracing artwork

Turns a picture into an SVG that follows the app's light and dark colours.
Used for `public/assets/images/font-size-artwork.svg` and
`script-artwork.svg`.

Needs Python 3 and [ImageMagick 7](https://imagemagick.org) (`magick`). SVGO
runs through `pnpm dlx`, so it isn't a dependency of the app.

1. **Reduce the colours** with ImageMagick. The median filter removes paper
   and canvas texture first.
2. **`trace.py`** draws an outline around each colour. `--drop-background`
   leaves out the most common colour, so the page shows through.
3. **SVGO** shrinks the file (`svgo.config.mjs`).
4. **`finish.py`** swaps each colour for a CSS variable and crops the picture.

The source pictures, `script.jpeg` and `font-size.jpeg`, are not in the
repository. The commands below expect them in the repository root. Run them
from `apps/web`.

## Script screen

```sh
T=scripts/trace-artwork; W=$(mktemp -d)
magick ../../script.jpeg -colorspace Gray -statistic Median 3x3 -threshold 50% $W/flat.png
python3 $T/trace.py $W/flat.png $W/traced.svg --drop-background --tolerance 0.8 --min-area 12
pnpm dlx svgo@4.1.0 --config $T/svgo.config.mjs $W/traced.svg -o $W/small.svg
python3 $T/finish.py $W/small.svg public/assets/images/script-artwork.svg \
  --view-box "74 154 589 996" \
  --colour "#000=foreground,#2b1a14"
```

## Font size screen

The seven colours are the canvas, mandala, column, calligraphy and three reds.
They were picked by hand: left to choose, ImageMagick loses the red letter.

```sh
T=scripts/trace-artwork; W=$(mktemp -d)
magick xc:#d6cdc4 xc:#c5b5a8 xc:#a89380 xc:#5f4835 xc:#a8140c xc:#6e0605 xc:#3a0102 +append $W/palette.png
magick ../../font-size.jpeg -statistic Median 5x5 -dither None -remap $W/palette.png $W/flat.png
python3 $T/trace.py $W/flat.png $W/traced.svg --drop-background --tolerance 0.9 --min-area 30
pnpm dlx svgo@4.1.0 --config $T/svgo.config.mjs $W/traced.svg -o $W/small.svg
python3 $T/finish.py $W/small.svg public/assets/images/font-size-artwork.svg \
  --view-box "75 0 600 1200" \
  --colour "#a89380=art-calligraphy-panel,#e9dcc9" \
  --colour "#c5b5a8=art-mandala,#e6d9c7" \
  --colour "#5f4835=art-calligraphy,#5f4835" \
  --colour "#a8140c=art-letter-highlight,#a8140c" \
  --colour "#6e0605=art-letter,#6e0605" \
  --colour "#3a0102=art-letter-shadow,#3a0102"
```
