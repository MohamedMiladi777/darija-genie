import type { Page } from "@playwright/test"

import type { ScreenArtwork } from "../../helpers/artwork"

// The script screen (/onboarding/script): what its tests share. Visitors
// choose to learn Darija in Latin or Arabic letters.

export const scriptPath = "/onboarding/script"

// The two scripts, by the names visitors and screen readers see.
export const optionNames = ["Latin", "Arabic"] as const

/**
 * One script option, found the way a screen reader finds it. A button's name
 * is all of its text ("A Latin Darija in Latin letters"), so this matches
 * the script as a whole word rather than the exact name.
 */
export function option(page: Page, name: (typeof optionNames)[number]) {
  return page
    .getByRole("main")
    .getByRole("button", { name: new RegExp(`\\b${name}\\b`) })
}

/** The button that moves on to the interaction screen. */
export function continueButton(page: Page) {
  return page.getByRole("main").getByRole("button", { name: "Continue" })
}

/**
 * The script artwork: a Latin "S" built from Arabic calligraphy, in a single
 * ink that matches the heading (Figma: Script screen, version B).
 */
export const scriptArtwork: ScreenArtwork = {
  path: scriptPath,
  name: "script",
  file: "/assets/images/script.svg",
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
  continueButton,
  choose: (page) => option(page, "Arabic"),
  nextPath: /\/onboarding\/interaction$/,
  // Measured on the screen before the artwork existed.
  knownMisfits: ["320x568", "844x390"],
}
