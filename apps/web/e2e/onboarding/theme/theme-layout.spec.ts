import { expect, test } from "../../fixtures"
import { saveTheme, themes } from "../../helpers/theme"
import { continueButton } from "../shared/onboarding-controls"
import { choice, choiceNames, themePath } from "./theme-page"

// The theme screen's layout: every button fits and is easy to tap at every
// size, and only the colours change between themes.

// The sizes issue #7 asks for, from a small phone to a big monitor.
const sizes = [
  { width: 320, height: 568 },
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 844, height: 390 },
  { width: 1280, height: 800 },
  { width: 1920, height: 1080 },
]

test.describe("theme screen layout", () => {
  for (const theme of themes) {
    for (const viewport of sizes) {
      test.describe(`in ${theme} mode at ${viewport.width}x${viewport.height}`, () => {
        // The browser context is created at this size with this theme saved,
        // so the page never renders at another size first.
        test.use({ savedTheme: theme, viewport })

        test("every button fits the screen and is easy to tap", async ({
          page,
        }) => {
          await page.goto(themePath)
          await expect(page.locator("html")).toContainClass(theme)

          const buttons = [
            ...choiceNames.map((name) => choice(page, name)),
            continueButton(page),
          ]
          for (const button of buttons) {
            // expect.soft records a failure and carries on, so one run lists
            // every button that doesn't fit, not just the first.
            // Fully on the screen, with no scrolling needed.
            await expect.soft(button).toBeInViewport({ ratio: 1 })
            // At least 48 pixels tall, so it is easy to tap.
            const box = await button.boundingBox()
            expect.soft(box?.height).toBeGreaterThanOrEqual(48)
          }

          // Nothing sticks out sideways.
          const overflow = await page.evaluate(
            () => document.documentElement.scrollWidth - window.innerWidth
          )
          expect(overflow).toBeLessThanOrEqual(0)
        })
      })
    }
  }

  test.describe("on a phone", () => {
    test.use({ viewport: { width: 390, height: 844 } })

    test("centres the heading, like the other onboarding screens", async ({
      page,
    }) => {
      await page.goto(themePath)

      await expect(page.getByRole("heading", { level: 1 })).toHaveCSS(
        "text-align",
        "center"
      )
    })
  })

  for (const viewport of [
    { width: 390, height: 844 },
    { width: 1280, height: 800 },
  ]) {
    test.describe(`at ${viewport.width}x${viewport.height}`, () => {
      test.use({ viewport })

      // Only the colours may differ between the themes, never the layout.
      // This one test loads the screen in both themes, so it saves each theme
      // itself rather than through the `savedTheme` option.
      test("light and dark share one layout", async ({ page }) => {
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
    })
  }
})
