import { test } from "../../fixtures"
import { testArtworkLayout } from "../shared/onboarding-artwork-layout-tests"
import { fontSizeArtwork } from "./font-size-page"

// The font size screen's layout with the calligraphy artwork: the picture
// fits beside the choices on wide screens and above them on narrow ones,
// never covers them, and is the same in both themes.

test.describe("font size screen layout", () => {
  testArtworkLayout(fontSizeArtwork)
})
