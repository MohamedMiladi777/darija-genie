import type { Locator, Page } from "@playwright/test"

import type { PaintingArtwork } from "../shared/onboarding-artwork-helpers"

// The ready screen (/onboarding/ready), the last one: what its tests share.
// It asks nothing; one link leads into the app.

const readyPath = "/onboarding/ready"

/** The round arrow that leads to the learning page. */
function startLearningLink(page: Page): Locator {
  return page.getByRole("main").getByRole("link", { name: "Start learning" })
}

/**
 * The ready artwork: a man in a blue robe pouring tea, its folds covered in
 * gold calligraphy (Figma: Ready screen).
 */
export const readyArtwork: PaintingArtwork = {
  path: readyPath,
  name: "ready",
  file: "/assets/images/ready-artwork.svg",
  paints: { turban: "#b9b1a6", robe: "#254376", calligraphy: "#c4a66b" },
  controls: (page) => [startLearningLink(page)],
  next: startLearningLink,
  nextPath: /\/learning$/,
  // Measured on the screen before this artwork replaced the old picture.
  knownMisfits: ["844x390"],
}
