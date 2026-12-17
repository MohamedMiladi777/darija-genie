import type { Page } from "@playwright/test"

import { expect, test } from "../../fixtures"
import { contrastRatio } from "../../helpers/contrast"
import { cssColourAsHex } from "../../helpers/readable-text"
import { themes } from "../../helpers/theme"
import {
  artworkOn,
  coloursOf,
  drawnArea,
  expectedColours,
  paintedPixels,
  type RecolouredArtwork,
} from "./onboarding-artwork-helpers"

/**
 * How an artwork drawn in the palette's colours follows the theme and stays
 * readable. Paintings keep their own colours: see
 * onboarding-painting-colour-tests.ts.
 */
export function testArtworkColours(screen: RecolouredArtwork): void {
  const artwork = (page: Page) => artworkOn(page, screen.name)

  for (const theme of themes) {
    test.describe(`in ${theme} mode`, () => {
      test.use({ savedTheme: theme })

      test("shows the theme's colours on the screen", async ({ page }) => {
        await page.goto(screen.path)
        await expect(page.locator("html")).toContainClass(theme)
        await expect.poll(() => drawnArea(artwork(page))).toBeGreaterThan(0)

        const painted = await paintedPixels(
          page,
          artwork(page),
          expectedColours(theme, screen.colours)
        )
        for (const name of screen.colours) {
          // Enough to be a painted area, not a few blended edge pixels.
          expect.soft(painted[name], name).toBeGreaterThan(50)
        }
      })

      test("keeps its letters readable against the page", async ({ page }) => {
        await page.goto(screen.path)
        await expect(page.locator("html")).toContainClass(theme)

        const { writing, shapes = [], background = [] } = screen.contrast
        const colours = await coloursOf(page, artwork(page), [
          ...writing,
          ...shapes,
          ...background,
        ])
        const pageColour = await cssColourAsHex(
          page,
          await page.evaluate(
            () => getComputedStyle(document.body).backgroundColor
          )
        )

        // Everything the letters can sit on: the page and any picture parts.
        const surfaces = [
          pageColour,
          ...background.map((name) => colours[name]!),
        ]
        // WCAG's minimums: 4.5:1 for text, 3:1 for graphics.
        for (const [names, minimum] of [
          [writing, 4.5],
          [shapes, 3],
        ] as const) {
          for (const name of names) {
            for (const surface of surfaces) {
              expect
                .soft(
                  contrastRatio(colours[name]!, surface),
                  `${name} on ${surface}`
                )
                .toBeGreaterThanOrEqual(minimum)
            }
          }
        }
        // Quiet background: visible against the page, but far below text
        // contrast, so it never competes with the writing.
        for (const name of background) {
          const ratio = contrastRatio(colours[name]!, pageColour)
          expect.soft(ratio, name).toBeGreaterThan(1.05)
          expect.soft(ratio, name).toBeLessThan(1.6)
        }
      })
    })
  }

  test.describe("with no theme chosen", () => {
    // No saved theme, so the app follows the device ("Match my device").
    test.use({ colorScheme: "light" })

    test("recolours itself when the device switches to dark", async ({
      page,
    }) => {
      await page.goto(screen.path)
      await expect
        .poll(() => coloursOf(page, artwork(page), screen.colours))
        .toEqual(expectedColours("light", screen.colours))

      // The device turns dark mode on while the screen is open.
      await page.emulateMedia({ colorScheme: "dark" })

      await expect
        .poll(() => coloursOf(page, artwork(page), screen.colours))
        .toEqual(expectedColours("dark", screen.colours))
    })
  })
}
