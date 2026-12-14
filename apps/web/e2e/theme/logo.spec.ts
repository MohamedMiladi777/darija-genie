import { expect, test, type Locator, type Page } from "@playwright/test"

import { stopPageClock } from "../helpers/clock"
import { palette } from "../helpers/palette"
import { cssColourAsHex } from "../helpers/readable-text"
import { saveTheme, themes } from "../helpers/theme"

// The logo follows one colour rule in both themes (Figma: Logo page):
// - the big D and "enie" ("letters") match the heading colour,
// - the G and "arija" ("accent") match the main button colour,
// - the flag stays Moroccan red with a green star.
// Each part of the logo carries a `data-logo-part` attribute so these tests can
// find it without depending on the drawing itself.

/** The colour a logo part is painted with, as `#rrggbb`. */
async function fillOf(
  page: Page,
  logo: Locator,
  part: string
): Promise<string> {
  const fill = await logo
    .locator(`[data-logo-part="${part}"]`)
    .first()
    .evaluate((element) => getComputedStyle(element).fill)
  return cssColourAsHex(page, fill)
}

/** The colour of a CSS property on an element, as `#rrggbb`. */
async function colourOf(
  page: Page,
  element: Locator,
  property: "color" | "backgroundColor"
): Promise<string> {
  const value = await element.evaluate(
    (node, name) => getComputedStyle(node)[name],
    property
  )
  return cssColourAsHex(page, value)
}

const flag = { red: "#c1272d", green: "#006233" }

for (const theme of themes) {
  test.describe(`logo in ${theme} mode`, () => {
    test.beforeEach(async ({ page }) => {
      await saveTheme(page, theme)
    })

    test("on the welcome screen, matches the heading and the button", async ({
      page,
    }) => {
      await page.goto("/onboarding/welcome")
      const logo = page.getByRole("img", { name: "Darija Genie Logo" })
      const heading = page.getByRole("heading", { level: 1 })
      const button = page.getByRole("link", { name: "Get Started" })

      // One drawn logo for both themes, not two picture files.
      await expect(logo).toHaveCount(1)
      expect(await fillOf(page, logo, "letters")).toBe(
        await colourOf(page, heading, "color")
      )
      expect(await fillOf(page, logo, "accent")).toBe(
        await colourOf(page, button, "backgroundColor")
      )
      expect(await fillOf(page, logo, "flag")).toBe(flag.red)
      expect(await fillOf(page, logo, "star")).toBe(flag.green)
    })

    test("on the splash screen, uses the palette's text and main colours", async ({
      page,
    }) => {
      // Stop the clock so the splash can't move on to the welcome screen,
      // whose logo would also pass, while we measure.
      await stopPageClock(page)
      await page.goto("/")
      const logo = page.getByRole("img", { name: "Darija Genie Logo" })

      expect(await fillOf(page, logo, "letters")).toBe(
        palette[theme].foreground
      )
      expect(await fillOf(page, logo, "accent")).toBe(palette[theme].primary)
      // Proof the clock held: this was the splash screen's logo.
      await expect(page).toHaveURL(/\/$/)
    })

    test("in the side menu, uses the side menu's text and highlight colours", async ({
      page,
    }) => {
      await page.setViewportSize({ width: 1280, height: 800 })
      await page.goto("/learning")
      const logo = page
        .getByRole("complementary")
        .or(page.locator("[data-sidebar='sidebar']"))
        .getByRole("img", { name: "Darija Genie Logo" })
        .first()

      expect(await fillOf(page, logo, "letters")).toBe(
        palette[theme]["sidebar-foreground"]
      )
      expect(await fillOf(page, logo, "accent")).toBe(
        palette[theme]["sidebar-primary"]
      )
    })
  })
}
