import { cn } from "@workspace/ui/lib/utils"

/**
 * An SVG picture: calligraphy coloured by the page's palette, or a painting
 * that keeps its own colours.
 * - `name`: what tests and styles call it (`data-artwork`).
 * - `src`: the file in `public/`, which holds the drawing in `<g id="artwork">`.
 * - `viewBox`: the file's own viewBox, so the page draws it at the same
 *   coordinates and knows its proportions before the file has loaded.
 */
export type Artwork = {
  name: string
  src: string
  viewBox: string
}

/**
 * Draws an artwork file on the page. `<use>` lets the file's paths
 * read CSS variables such as `--foreground`, so one file works in light and
 * dark mode. An `<img>` can't see the page's CSS.
 */
export function OnboardingArtwork({
  artwork,
  className,
}: {
  artwork: Artwork
  className?: string
}): React.JSX.Element {
  const [, , width, height] = artwork.viewBox.split(" ")

  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox={artwork.viewBox}
      data-artwork={artwork.name}
      // Fixing the shape up front means the box is its final size before the
      // file arrives, so nothing jumps when the picture appears.
      style={{ aspectRatio: `${width} / ${height}` }}
      className={cn("shrink-0", className)}
    >
      <use href={`${artwork.src}#artwork`} />
    </svg>
  )
}
