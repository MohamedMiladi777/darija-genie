import { test } from "../../fixtures"
import { testArtworkLayout } from "../shared/onboarding-artwork-layout-tests"
import { interactionArtwork } from "./interaction-page"

// The interaction screen's layout with the souk painting: the picture fits
// beside the choices on wide screens and above them on narrow ones, never
// covers them, and is the same in both themes.

test.describe("interaction screen layout", () => {
  testArtworkLayout(interactionArtwork)
})
