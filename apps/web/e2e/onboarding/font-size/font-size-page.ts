import type { RecolouredArtwork } from "../shared/onboarding-artwork-helpers"
import { continueButton, option } from "../shared/onboarding-controls"

// The font size screen (/onboarding/font-size): what its tests share.
// Visitors choose how big the dialogue text is, beside the calligraphy art.

const fontSizePath = "/onboarding/font-size"

// The three sizes, by the names visitors and screen readers see.
const optionNames = ["Small", "Medium", "Large"] as const

/**
 * The calligraphy artwork: a red letter م (meem) before a mandala and a
 * column of smaller calligraphy, in six colours that change with the theme.
 */
export const fontSizeArtwork: RecolouredArtwork = {
  path: fontSizePath,
  name: "font-size",
  file: "/assets/images/font-size-artwork.svg",
  colours: [
    "art-calligraphy-panel",
    "art-mandala",
    "art-calligraphy",
    "art-letter-highlight",
    "art-letter",
    "art-letter-shadow",
  ],
  contrast: {
    // The column of small calligraphy is writing.
    writing: ["art-calligraphy"],
    // The big red letter is a shape.
    shapes: ["art-letter-highlight", "art-letter", "art-letter-shadow"],
    // The column and mandala: faint, and the letters must be readable on them.
    background: ["art-calligraphy-panel", "art-mandala"],
  },
  controls: (page) => [
    ...optionNames.map((name) => option(page, name)),
    continueButton(page),
  ],
  choose: (page) => option(page, "Large"),
  next: continueButton,
  nextPath: /\/onboarding\/script$/,
  // Measured on the screen before the artwork existed.
  knownMisfits: ["320x568", "844x390"],
}
