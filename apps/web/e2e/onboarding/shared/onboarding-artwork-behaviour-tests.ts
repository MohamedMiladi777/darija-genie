import type { Page } from "@playwright/test"

import { expect, test } from "../../fixtures"
import { themes } from "../../helpers/theme"
import {
  artworkOn,
  drawnArea,
  waitForTextFont,
  type ScreenArtwork,
} from "./onboarding-artwork-helpers"

/**
 * How an artwork draws, holds its space and fails safely. Each screen's
 * artwork spec calls this with its own picture, so every picture is held to
 * the same rules. Colours are checked separately, because pictures differ
 * there: see onboarding-artwork-colour-tests.ts and
 * onboarding-painting-colour-tests.ts.
 */
export function testArtworkBehaviour(screen: ScreenArtwork): void {
  const artwork = (page: Page) => artworkOn(page, screen.name)

  for (const theme of themes) {
    test.describe(`in ${theme} mode`, () => {
      test.use({ savedTheme: theme })

      test("draws the picture from its file", async ({ page }) => {
        await page.goto(screen.path)

        await expect(artwork(page)).toBeVisible()
        await expect(artwork(page).locator("use")).toHaveAttribute(
          "href",
          `${screen.file}#artwork`
        )
        // The file loaded and drew something.
        await expect.poll(() => drawnArea(artwork(page))).toBeGreaterThan(0)
      })
    })
  }

  test("is decoration that screen readers skip", async ({ page }) => {
    await page.goto(screen.path)

    await expect(artwork(page)).toHaveAttribute("aria-hidden", "true")
    // No image in the screen reader's view: the picture adds nothing to read.
    await expect(page.getByRole("main").getByRole("img")).toHaveCount(0)
  })

  test("keeps the picture's proportions", async ({ page }) => {
    await page.goto(screen.path)

    // The width-to-height ratio the file was drawn at, from its viewBox.
    const viewBox = await artwork(page).getAttribute("viewBox")
    const [, , width, height] = viewBox!.split(" ").map(Number)
    const box = (await artwork(page).boundingBox())!

    expect(box.width / box.height).toBeCloseTo(width! / height!, 2)
  })

  test("holds its space while the picture downloads", async ({ page }) => {
    // Hold the picture back until the page has been measured.
    let release!: () => void
    const released = new Promise<void>((resolve) => (release = resolve))
    await page.route(`**${screen.file}`, async (route) => {
      await released
      await route.continue()
    })

    // The picture counts towards the page's `load` event, which goto waits
    // for by default. Wait only for the HTML, or goto would wait for the
    // picture this test is holding back.
    await page.goto(screen.path, { waitUntil: "domcontentloaded" })
    await expect(screen.next(page)).toBeVisible()
    await waitForTextFont(page)
    // Still nothing drawn: the picture really is held back.
    expect(await drawnArea(artwork(page))).toBe(0)
    const before = await screen.next(page).boundingBox()
    // The picture's box is already its full size, though nothing is drawn.
    expect((await artwork(page).boundingBox())!.height).toBeGreaterThan(100)

    release()
    await expect.poll(() => drawnArea(artwork(page))).toBeGreaterThan(0)

    // Nothing moved when the picture arrived (no layout shift).
    expect(await screen.next(page).boundingBox()).toEqual(before)
  })

  test("leaves the screen working if the picture fails to load", async ({
    page,
  }) => {
    const errors: Error[] = []
    page.on("pageerror", (error) => errors.push(error))
    await page.route(`**${screen.file}`, (route) => route.abort())

    await page.goto(screen.path)
    if (screen.choose) {
      await screen.choose(page).click()
      await expect(screen.choose(page)).toHaveAttribute("aria-pressed", "true")
    }
    await screen.next(page).click()

    await expect(page).toHaveURL(screen.nextPath)
    expect(errors).toEqual([])
  })
}
