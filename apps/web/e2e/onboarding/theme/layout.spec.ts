import { expect, test } from "@playwright/test"

import { saveTheme, themes } from "../../helpers/theme"
import { choice, choiceNames, continueButton, themePath } from "./screen"

// The theme screen's layout: every button fits and is easy to tap at every
// size, and only the colours change between themes.
test.describe("theme screen layout", () => {
  for (const theme of themes) {
    test.describe(`in ${theme} mode`, () => {
      test.beforeEach(async ({ page }) => {
        await saveTheme(page, theme)
      })

      // The sizes issue #7 asks for, from a small phone to a big monitor.
      for (const viewport of [
        { width: 320, height: 568 },
        { width: 390, height: 844 },
        { width: 768, height: 1024 },
        { width: 844, height: 390 },
        { width: 1280, height: 800 },
        { width: 1920, height: 1080 },
      ]) {
        test(`every button fits a ${viewport.width}x${viewport.height} screen and is easy to tap`, async ({
          page,
        }) => {
          await page.setViewportSize(viewport)
          await page.goto(themePath)
          await expect(page.locator("html")).toContainClass(theme)

          const buttons = [
            ...choiceNames.map((name) => choice(page, name)),
            continueButton(page),
          ]
          for (const button of buttons) {
            // Fully on the screen, with no scrolling needed.
            await expect(button).toBeInViewport({ ratio: 1 })
            // At least 48 pixels tall, so it is easy to tap.
            const box = await button.boundingBox()
            expect(box?.height).toBeGreaterThanOrEqual(48)
          }

          // Nothing sticks out sideways.
          const overflow = await page.evaluate(
            () => document.documentElement.scrollWidth - window.innerWidth
          )
          expect(overflow).toBeLessThanOrEqual(0)
        })
      }
    })
  }

  test("centres the heading on phones, like steps 4 to 7", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto(themePath)

    await expect(page.getByRole("heading", { level: 1 })).toHaveCSS(
      "text-align",
      "center"
    )
  })

  for (const viewport of [
    { width: 390, height: 844 },
    { width: 1280, height: 800 },
  ]) {
    // Only the colours may differ between the themes, never the layout.
    test(`light and dark share one layout at ${viewport.width}x${viewport.height}`, async ({
      page,
    }) => {
      await page.setViewportSize(viewport)

      const layouts = []
      for (const theme of themes) {
        await saveTheme(page, theme)
        await page.goto(themePath)
        await expect(page.locator("html")).toContainClass(theme)
        // Measured after the fonts load, so text sizes are final.
        await page.evaluate(() => document.fonts.ready)
        const main = page.getByRole("main")
        layouts.push({
          heading: await main.getByRole("heading").boundingBox(),
          buttons: await Promise.all(
            [
              ...choiceNames.map((name) => choice(page, name)),
              continueButton(page),
            ].map((button) => button.boundingBox())
          ),
        })
      }

      expect(layouts[1]).toEqual(layouts[0])
    })
  }
})
