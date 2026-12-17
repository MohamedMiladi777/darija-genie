import { test } from "../../fixtures"
import { testArtworkLayout } from "../shared/onboarding-artwork-layout-tests"
import { readyArtwork } from "./ready-page"

// The ready screen's layout with the tea pourer: the picture fits beside the
// words on wide screens and above them on narrow ones, never covers the link,
// and is the same in both themes.

test.describe("ready screen layout", () => {
  testArtworkLayout(readyArtwork)
})
