import type { Artwork } from "@/components/assets/themed-artwork"

/**
 * The artworks drawn with `ThemedArtwork`. Each file lives in
 * `public/assets/images/` and colours its paths with the `--art-…` custom
 * properties in `packages/ui/src/styles/globals.css`.
 */

/**
 * A red calligraphy letter م (meem) in front of a mandala and a column of
 * smaller calligraphy, used on the font size screen (Figma: Font size
 * screen, proposal B). Traced from a picture into six colour layers, with
 * the beige canvas removed so the page shows through.
 */
export const calligraphy: Artwork = {
  name: "calligraphy",
  src: "/assets/images/calligraphy.svg",
  viewBox: "75 0 600 1200",
}
