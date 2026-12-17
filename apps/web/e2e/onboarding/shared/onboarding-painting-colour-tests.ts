import type { Page } from "@playwright/test"

import { expect, test } from "../../fixtures"
import { themes } from "../../helpers/theme"
import {
  artworkOn,
  drawnArea,
  paintedPixels,
  type PaintingArtwork,
} from "./onboarding-artwork-helpers"

/**
 * How a painting keeps its own colours. Its solid parts must look the same on
 * both pages: see-through paint would turn white robes navy in dark mode.
 */
export function testPaintingColours(screen: PaintingArtwork): void {
  const artwork = (page: Page) => artworkOn(page, screen.name)

  for (const theme of themes) {
    test.describe(`in ${theme} mode`, () => {
      test.use({ savedTheme: theme })

      test("shows the painting's own colours", async ({ page }) => {
        await page.goto(screen.path)
        await expect(page.locator("html")).toContainClass(theme)
        await expect.poll(() => drawnArea(artwork(page))).toBeGreaterThan(0)

        const painted = await paintedPixels(page, artwork(page), screen.paints)
        for (const name of Object.keys(screen.paints)) {
          // Enough to be a painted area, not a few blended edge pixels.
          expect.soft(painted[name], name).toBeGreaterThan(50)
        }
      })
    })
  }
}
