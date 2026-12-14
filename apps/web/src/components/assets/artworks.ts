import type { Artwork } from "@/components/assets/themed-artwork"

/**
 * The artworks drawn with `ThemedArtwork`. Each file lives in
 * `public/assets/images/` and colours its paths with custom properties from
 * `packages/ui/src/styles/globals.css`: its own `--art-…` colours, or a
 * palette colour such as `--foreground`.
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

/**
 * A Latin "S" built from Arabic calligraphy, used on the script screen
 * (Figma: Script screen, version B). Traced as one ink layer, coloured like
 * the heading (`--foreground`), with the paper removed.
 */
export const script: Artwork = {
  name: "script",
  src: "/assets/images/script.svg",
  viewBox: "74 154 589 996",
}

/** Every artwork, so the file checks run for each one. */
export const artworks = [calligraphy, script]
