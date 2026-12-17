import { expect, test } from "../../fixtures"
import { testArtworkBehaviour } from "../shared/onboarding-artwork-behaviour-tests"
import { artworkOn } from "../shared/onboarding-artwork-helpers"
import { testPaintingColours } from "../shared/onboarding-painting-colour-tests"
import { readyArtwork } from "./ready-page"

// The tea pourer on the ready screen: one SVG file that keeps its own colours
// in light and dark mode. The checks are shared with the other artwork
// screens, in the shared/ folder.

test.describe("ready artwork", () => {
  testArtworkBehaviour(readyArtwork)
  testPaintingColours(readyArtwork)

  // The tea pourer belongs to this screen only.
  test("is only on the ready screen, not /onboarding/interaction", async ({
    page,
  }) => {
    await page.goto("/onboarding/interaction")
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible()

    await expect(artworkOn(page, readyArtwork.name)).toHaveCount(0)
  })
})
