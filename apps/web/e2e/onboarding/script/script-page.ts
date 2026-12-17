import type { RecolouredArtwork } from "../shared/onboarding-artwork-helpers"
import { continueButton, option } from "../shared/onboarding-controls"

// The script screen (/onboarding/script): what its tests share. Visitors
// choose to learn Darija in Latin or Arabic letters.

const scriptPath = "/onboarding/script"

// The two scripts, by the names visitors and screen readers see.
const optionNames = ["Latin", "Arabic"] as const

/**
 * The script artwork: a Latin "S" built from Arabic calligraphy, in a single
 * ink that matches the heading (Figma: Script screen, version B).
 */
export const scriptArtwork: RecolouredArtwork = {
  path: scriptPath,
  name: "script",
  file: "/assets/images/script-artwork.svg",
  colours: ["foreground"],
  contrast: {
    // The calligraphy inside the S is writing, so the whole ink is held to
    // the text minimum; it sits on nothing but the page.
    writing: ["foreground"],
  },
  controls: (page) => [
    ...optionNames.map((name) => option(page, name)),
    continueButton(page),
  ],
  choose: (page) => option(page, "Arabic"),
  next: continueButton,
  nextPath: /\/onboarding\/interaction$/,
  // Measured on the screen before the artwork existed.
  knownMisfits: ["320x568", "844x390"],
}
