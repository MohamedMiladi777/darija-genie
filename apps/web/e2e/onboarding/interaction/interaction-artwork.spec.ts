import { expect, test } from "../../fixtures"
import { testArtworkBehaviour } from "../shared/onboarding-artwork-behaviour-tests"
import { artworkOn } from "../shared/onboarding-artwork-helpers"
import { testPaintingColours } from "../shared/onboarding-painting-colour-tests"
import { interactionArtwork } from "./interaction-page"

// The souk painting on the interaction screen: one SVG file that keeps its own
// colours in light and dark mode. The checks are shared with the other artwork
// screens, in the shared/ folder.

test.describe("interaction artwork", () => {
  testArtworkBehaviour(interactionArtwork)
  testPaintingColours(interactionArtwork)

  // The souk belongs to this screen only.
  for (const other of ["/onboarding/script", "/onboarding/ready"]) {
    test(`is only on the interaction screen, not ${other}`, async ({
      page,
    }) => {
      await page.goto(other)
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible()

      await expect(artworkOn(page, interactionArtwork.name)).toHaveCount(0)
    })
  }
})
