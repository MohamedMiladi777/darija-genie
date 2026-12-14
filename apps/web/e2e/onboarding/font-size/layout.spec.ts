import { test } from "../../fixtures"
import { testArtworkLayout } from "../../helpers/artwork"
import { fontSizeArtwork } from "./screen"

// The font size screen's layout with the calligraphy artwork: the picture
// fits beside the choices on wide screens and above them on narrow ones,
// never covers them, and is the same in both themes.

test.describe("font size screen layout", () => {
  testArtworkLayout(fontSizeArtwork)
})
