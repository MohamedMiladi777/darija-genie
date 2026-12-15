import type { Locator, Page } from "@playwright/test"

// The buttons that several onboarding screens have in common.

/**
 * One choice on a screen built with `PreferenceScreen`, found the way a screen
 * reader finds it. A button's name is all of its text ("A Large Extra
 * readable"), so this matches the choice as a whole word rather than the
 * exact name.
 */
export function option(page: Page, name: string): Locator {
  return page
    .getByRole("main")
    .getByRole("button", { name: new RegExp(`\\b${name}\\b`) })
}

/** The button that moves on to the next screen. */
export function continueButton(page: Page): Locator {
  return page.getByRole("main").getByRole("button", { name: "Continue" })
}
