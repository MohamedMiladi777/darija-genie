import type { PaintingArtwork } from "../shared/onboarding-artwork-helpers"
import { continueButton, option } from "../shared/onboarding-controls"

// The interaction screen (/onboarding/interaction): what its tests share.
// Visitors choose to practise by typing, by speaking, or both.

const interactionPath = "/onboarding/interaction"

// The two ways to practise, by the names visitors and screen readers see.
const optionNames = ["Text", "Audio"] as const

/**
 * The interaction artwork: three men talking under a souk awning, painted in
 * watercolour (Figma: Interaction screen).
 */
export const interactionArtwork: PaintingArtwork = {
  path: interactionPath,
  name: "interaction",
  file: "/assets/images/interaction-artwork.svg",
  paints: { robes: "#f7f3f0", "red robe": "#a93a2b", awning: "#3c76d5" },
  controls: (page) => [
    ...optionNames.map((name) => option(page, name)),
    continueButton(page),
  ],
  choose: (page) => option(page, "Audio"),
  next: continueButton,
  nextPath: /\/onboarding\/ready$/,
  // Measured on the screen before the artwork existed.
  knownMisfits: ["320x568", "844x390"],
}
