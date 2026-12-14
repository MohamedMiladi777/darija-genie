import { test } from "../../fixtures"
import { testArtworkLayout } from "../../helpers/artwork"
import { scriptArtwork } from "./screen"

// The script screen's layout with the "S" artwork: the picture fits beside
// the choices on wide screens and above them on narrow ones, never covers
// them, and is the same in both themes.

test.describe("script screen layout", () => {
  testArtworkLayout(scriptArtwork)
})
