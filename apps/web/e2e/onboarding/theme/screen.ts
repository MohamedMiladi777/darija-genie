import type { Page } from "@playwright/test"

// The theme screen (/onboarding/theme): what its tests share. Visitors choose
// light mode, dark mode, or their device's setting here (issue #7).

export const themePath = "/onboarding/theme"

// The three choices, by the names visitors and screen readers see.
export const choiceNames = ["Light", "Dark", "Match my device"] as const

/** One theme choice, found the way a screen reader finds it. */
export function choice(page: Page, name: (typeof choiceNames)[number]) {
  return page.getByRole("main").getByRole("button", { name, exact: true })
}

/** The button that moves on to the font size screen. */
export function continueButton(page: Page) {
  return page.getByRole("main").getByRole("button", { name: "Continue" })
}
