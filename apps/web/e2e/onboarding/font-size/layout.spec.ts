import { expect, test } from "../../fixtures"
import { screenSizes } from "../../helpers/screen-sizes"
import { saveTheme, themes } from "../../helpers/theme"
import {
  artwork,
  continueButton,
  fontSizePath,
  option,
  optionNames,
} from "./screen"

// The font size screen's layout with the calligraphy artwork: the picture
// fits beside the choices on wide screens and above them on narrow ones,
// never covers them, and is the same in both themes.

// Wide enough for Tailwind's `lg` breakpoint (1024px), where the picture
// moves beside the choices.
const besideFrom = 1024

// Before the artwork, Continue already fell below the screen at these sizes.
// Issue #8 fixes that; until then these are expected to fail.
const knownMisfits = ["320x568", "844x390"]

test.describe("font size screen layout", () => {
  for (const theme of themes) {
    for (const viewport of screenSizes) {
      const size = `${viewport.width}x${viewport.height}`

      test.describe(`in ${theme} mode at ${size}`, () => {
        test.use({ savedTheme: theme, viewport })

        test("the picture fits and stays clear of the choices", async ({
          page,
        }) => {
          await page.goto(fontSizePath)
          await page.evaluate(() => document.fonts.ready)

          const art = (await artwork(page).boundingBox())!
          // Fully across the screen, never cut off at the sides.
          expect(art.x).toBeGreaterThanOrEqual(0)
          expect(art.x + art.width).toBeLessThanOrEqual(viewport.width)

          // Beside the text on wide screens, above it on narrow ones.
          const heading = (await page
            .getByRole("heading", { level: 1 })
            .boundingBox())!
          if (viewport.width >= besideFrom) {
            expect(art.x + art.width).toBeLessThanOrEqual(heading.x)
          } else {
            expect(art.y + art.height).toBeLessThanOrEqual(heading.y)
          }

          // It never overlaps a choice or Continue.
          for (const target of [
            ...optionNames.map((name) => option(page, name)),
            continueButton(page),
          ]) {
            const box = (await target.boundingBox())!
            const overlaps =
              art.x < box.x + box.width &&
              box.x < art.x + art.width &&
              art.y < box.y + box.height &&
              box.y < art.y + art.height
            expect.soft(overlaps).toBe(false)
          }

          // Nothing sticks out sideways.
          const overflow = await page.evaluate(
            () => document.documentElement.scrollWidth - window.innerWidth
          )
          expect(overflow).toBeLessThanOrEqual(0)
        })

        test("Continue fits the screen", async ({ page }) => {
          test.fail(
            knownMisfits.includes(size),
            "Continue was already off-screen here before the artwork (#8)"
          )
          await page.goto(fontSizePath)
          await page.evaluate(() => document.fonts.ready)

          await expect(continueButton(page)).toBeInViewport({ ratio: 1 })
        })
      })
    }
  }

  for (const viewport of [
    { width: 390, height: 844 },
    { width: 1280, height: 800 },
  ]) {
    test.describe(`at ${viewport.width}x${viewport.height}`, () => {
      test.use({ viewport })

      // Only the colours may differ between the themes, never the layout.
      test("light and dark share one layout", async ({ page }) => {
        const layouts = []
        for (const theme of themes) {
          await saveTheme(page, theme)
          await page.goto(fontSizePath)
          await expect(page.locator("html")).toContainClass(theme)
          await page.evaluate(() => document.fonts.ready)
          layouts.push({
            artwork: await artwork(page).boundingBox(),
            continue: await continueButton(page).boundingBox(),
          })
        }

        expect(layouts[1]).toEqual(layouts[0])
      })
    })
  }
})
