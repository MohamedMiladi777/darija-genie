import { expect, test } from "../../fixtures"
import { artworkOn, testArtworkBehaviour } from "../../helpers/artwork"
import { fontSizeArtwork } from "./screen"

// The calligraphy artwork on the font size screen: one SVG file, drawn in
// the page's colours, so light and dark mode recolour it without a second
// picture (Figma: Font size screen, proposal B). The checks themselves are
// shared with every artwork screen, in helpers/artwork.ts.

test.describe("font size artwork", () => {
  testArtworkBehaviour(fontSizeArtwork)

  // The calligraphy belongs to this screen only.
  for (const other of ["/onboarding/script", "/onboarding/interaction"]) {
    test(`is only on the font size screen, not ${other}`, async ({ page }) => {
      await page.goto(other)
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible()

      await expect(artworkOn(page, fontSizeArtwork.name)).toHaveCount(0)
    })
  }
})
