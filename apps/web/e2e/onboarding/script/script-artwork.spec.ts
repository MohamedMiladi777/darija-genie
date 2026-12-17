import { expect, test } from "../../fixtures"
import { testArtworkBehaviour } from "../shared/onboarding-artwork-behaviour-tests"
import { testArtworkColours } from "../shared/onboarding-artwork-colour-tests"
import { artworkOn } from "../shared/onboarding-artwork-helpers"
import { scriptArtwork } from "./script-page"

// The "S" artwork on the script screen: one SVG file whose ink follows the
// heading colour, so light and dark mode recolour it. The checks are shared
// with the other artwork screens, in the shared/ folder.

test.describe("script artwork", () => {
  testArtworkBehaviour(scriptArtwork)
  testArtworkColours(scriptArtwork)

  // The "S" belongs to this screen only.
  for (const other of ["/onboarding/font-size", "/onboarding/interaction"]) {
    test(`is only on the script screen, not ${other}`, async ({ page }) => {
      await page.goto(other)
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible()

      await expect(artworkOn(page, scriptArtwork.name)).toHaveCount(0)
    })
  }
})
