import { expect, test } from "@playwright/test"

import { stopPageClock } from "../../helpers/clock"
import { palette } from "../../helpers/palette"
import { cssColourAsHex } from "../../helpers/readable-text"
import { saveTheme, themes } from "../../helpers/theme"

// The Marrakech (light) and Chefchaouen (dark) colour settings themselves:
// every value matches Figma, and the browser knows which scheme is in use.

const cityOf = { light: "Marrakech", dark: "Chefchaouen" } as const

for (const theme of themes) {
  test.describe(`${theme} mode (${cityOf[theme]})`, () => {
    test.beforeEach(async ({ page }) => {
      await saveTheme(page, theme)
    })

    test("uses the approved palette for every colour setting", async ({
      page,
    }) => {
      await page.goto("/settings")
      await expect(page.locator("html")).toHaveClass(
        new RegExp(`\\b${theme}\\b`)
      )

      // Read each colour setting from the page and compare it with Figma.
      const actual: Record<string, string> = {}
      for (const name of Object.keys(palette[theme])) {
        const value = await page.evaluate(
          (property) =>
            getComputedStyle(document.documentElement).getPropertyValue(
              property
            ),
          `--${name}`
        )
        actual[name] = await cssColourAsHex(page, value.trim())
      }
      expect(actual).toEqual(palette[theme])
    })

    test("tells the browser which colour scheme is in use", async ({
      page,
    }) => {
      await page.goto("/settings")

      // Scrollbars, form controls and the page behind the app follow this.
      await expect(page.locator("html")).toHaveCSS("color-scheme", theme)
      await expect(page.locator('meta[name="color-scheme"]')).toHaveAttribute(
        "content",
        "light dark"
      )
    })

    test("paints the splash screen with the palette background", async ({
      page,
    }) => {
      // With the clock stopped, the splash's 1.4-second timer can't move the
      // page on while we measure, however slow the machine is.
      await stopPageClock(page)
      await page.goto("/")

      const background = await page.evaluate(
        () => getComputedStyle(document.body).backgroundColor
      )
      expect(await cssColourAsHex(page, background)).toBe(
        palette[theme].background
      )
      // Proof the clock held: we measured the splash, not the welcome screen.
      await expect(page).toHaveURL(/\/$/)
    })
  })
}
