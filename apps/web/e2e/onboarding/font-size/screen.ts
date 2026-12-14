import type { Page } from "@playwright/test"

// The font size screen (/onboarding/font-size): what its tests share.
// Visitors choose how big the dialogue text is, beside the calligraphy art.

export const fontSizePath = "/onboarding/font-size"

// The three sizes, by the names visitors and screen readers see.
export const optionNames = ["Small", "Medium", "Large"] as const

// The picture file and the six colours it is drawn in. Each colour is a CSS
// custom property, so light and dark mode recolour the same file.
export const artworkFile = "/assets/images/calligraphy.svg"
export const artworkColours = [
  "art-calligraphy-panel",
  "art-mandala",
  "art-calligraphy",
  "art-letter-highlight",
  "art-letter",
  "art-letter-shadow",
] as const

/**
 * The calligraphy artwork. It is decoration, hidden from screen readers, so
 * it has no role or name to find it by; `data-artwork` names it instead.
 */
export function artwork(page: Page) {
  return page.getByRole("main").locator('[data-artwork="calligraphy"]')
}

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
