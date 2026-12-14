import { expect, test } from "../../fixtures"
import { artworkOn, testArtworkBehaviour } from "../../helpers/artwork"
import { scriptArtwork } from "./screen"

// The "S" artwork on the script screen: one SVG file whose ink follows the
// heading colour, so light and dark mode recolour it. The checks are shared
// with every artwork screen, in helpers/artwork.ts.

test.describe("script artwork", () => {
  testArtworkBehaviour(scriptArtwork)

  // The "S" belongs to this screen only.
  for (const other of ["/onboarding/font-size", "/onboarding/interaction"]) {
    test(`is only on the script screen, not ${other}`, async ({ page }) => {
      await page.goto(other)
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible()

      await expect(artworkOn(page, scriptArtwork.name)).toHaveCount(0)
    })
  }
})
