import { cn } from "@workspace/ui/lib/utils"

/**
 * An SVG picture whose colours come from the page's palette.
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
 * Draws an artwork file with `<use>`, so light and dark mode can recolour
 * one file.
 *
 * How the colours reach the picture:
 * - Each path in the file is filled with `var(--colour, #fallback)`, such as
 *   `var(--art-letter, #6e0605)` or `var(--foreground, #2b1a14)`.
 * - `<use>` copies the file's drawing into a hidden "shadow tree" under this
 *   `<svg>`. CSS custom properties are inherited into shadow trees, so the
 *   paths read the values set for `:root` or `.dark` in
 *   `globals.css`, and repaint when the theme changes.
 * - An `<img>` couldn't do this: an image is a separate document that can't
 *   see the page's CSS.
 *
 * The file loads separately and the browser caches it, so a large drawing
 * doesn't swell the page's HTML. It is decoration: hidden from screen
 * readers, and never focusable (`focusable` is for old Edge, which made SVGs
 * keyboard stops).
 */
export function ThemedArtwork({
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
