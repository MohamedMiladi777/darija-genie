import type { Page } from "@playwright/test"

import type { ScreenArtwork } from "../../helpers/artwork"

// The font size screen (/onboarding/font-size): what its tests share.
// Visitors choose how big the dialogue text is, beside the calligraphy art.

export const fontSizePath = "/onboarding/font-size"

// The three sizes, by the names visitors and screen readers see.
export const optionNames = ["Small", "Medium", "Large"] as const

/**
 * One font size option, found the way a screen reader finds it. A button's
 * name is all of its text ("A Large Extra readable"), so this matches the
 * size as a whole word rather than the exact name.
 */
export function option(page: Page, name: (typeof optionNames)[number]) {
  return page
    .getByRole("main")
    .getByRole("button", { name: new RegExp(`\\b${name}\\b`) })
}

/** The button that moves on to the script screen. */
export function continueButton(page: Page) {
  return page.getByRole("main").getByRole("button", { name: "Continue" })
}

/**
 * The calligraphy artwork: a red letter م (meem) before a mandala and a
 * column of smaller calligraphy, in six colours that change with the theme.
 */
export const fontSizeArtwork: ScreenArtwork = {
  path: fontSizePath,
  name: "calligraphy",
  file: "/assets/images/calligraphy.svg",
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
    // The letters sit on the column and the mandala as well as the page.
    surfaces: ["art-calligraphy-panel", "art-mandala"],
    ornaments: ["art-calligraphy-panel", "art-mandala"],
  },
  controls: (page) => [
    ...optionNames.map((name) => option(page, name)),
    continueButton(page),
  ],
  continueButton,
  choose: (page) => option(page, "Large"),
  nextPath: /\/onboarding\/script$/,
  // Measured on the screen before the artwork existed.
  knownMisfits: ["320x568", "844x390"],
}
