import type { Page } from "@playwright/test"

export const themes = ["light", "dark"] as const

export type Theme = (typeof themes)[number]

/** Saves the theme before the page loads, as a returning visitor would have it. */
export async function saveTheme(page: Page, theme: Theme): Promise<void> {
  await page.addInitScript(
    (value) => localStorage.setItem("theme", value),
    theme
  )
}
