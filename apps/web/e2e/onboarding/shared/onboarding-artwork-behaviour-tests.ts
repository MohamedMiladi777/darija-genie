import type { Page } from "@playwright/test"

import { expect, test } from "../../fixtures"
import { contrastRatio } from "../../helpers/contrast"
import { cssColourAsHex } from "../../helpers/readable-text"
import { themes } from "../../helpers/theme"
import {
  artworkOn,
  coloursOf,
  drawnArea,
  expectedColours,
  paintedPixels,
  waitForTextFont,
  type ScreenArtwork,
} from "./onboarding-artwork-helpers"
import { continueButton } from "./onboarding-controls"

/**
 * How an artwork draws, colours itself and fails safely. Each screen's
 * artwork spec calls this with its own picture, so every picture is held to
 * the same rules.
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

      test("shows the theme's colours on the screen", async ({ page }) => {
        await page.goto(screen.path)
        await expect(page.locator("html")).toContainClass(theme)
        await expect.poll(() => drawnArea(artwork(page))).toBeGreaterThan(0)

        const painted = await paintedPixels(
          page,
          artwork(page),
          expectedColours(theme, screen.colours)
        )
        for (const name of screen.colours) {
          // Enough to be a painted area, not a few blended edge pixels.
          expect.soft(painted[name], name).toBeGreaterThan(50)
        }
      })

      test("keeps its letters readable against the page", async ({ page }) => {
        await page.goto(screen.path)
        await expect(page.locator("html")).toContainClass(theme)

        const { writing, shapes = [], background = [] } = screen.contrast
        const colours = await coloursOf(page, artwork(page), [
          ...writing,
          ...shapes,
          ...background,
        ])
        const pageColour = await cssColourAsHex(
          page,
          await page.evaluate(
            () => getComputedStyle(document.body).backgroundColor
          )
        )

        // Everything the letters can sit on: the page and any picture parts.
        const surfaces = [
          pageColour,
          ...background.map((name) => colours[name]!),
        ]
        // WCAG's minimums: 4.5:1 for text, 3:1 for graphics.
        for (const [names, minimum] of [
          [writing, 4.5],
          [shapes, 3],
        ] as const) {
          for (const name of names) {
            for (const surface of surfaces) {
              expect
                .soft(
                  contrastRatio(colours[name]!, surface),
                  `${name} on ${surface}`
                )
                .toBeGreaterThanOrEqual(minimum)
            }
          }
        }
        // Quiet background: visible against the page, but far below text
        // contrast, so it never competes with the writing.
        for (const name of background) {
          const ratio = contrastRatio(colours[name]!, pageColour)
          expect.soft(ratio, name).toBeGreaterThan(1.05)
          expect.soft(ratio, name).toBeLessThan(1.6)
        }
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

  test.describe("with no theme chosen", () => {
    // No saved theme, so the app follows the device ("Match my device").
    test.use({ colorScheme: "light" })

    test("recolours itself when the device switches to dark", async ({
      page,
    }) => {
      await page.goto(screen.path)
      await expect
        .poll(() => coloursOf(page, artwork(page), screen.colours))
        .toEqual(expectedColours("light", screen.colours))

      // The device turns dark mode on while the screen is open.
      await page.emulateMedia({ colorScheme: "dark" })

      await expect
        .poll(() => coloursOf(page, artwork(page), screen.colours))
        .toEqual(expectedColours("dark", screen.colours))
    })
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
    await expect(continueButton(page)).toBeVisible()
    await waitForTextFont(page)
    // Still nothing drawn: the picture really is held back.
    expect(await drawnArea(artwork(page))).toBe(0)
    const before = await continueButton(page).boundingBox()
    // The picture's box is already its full size, though nothing is drawn.
    expect((await artwork(page).boundingBox())!.height).toBeGreaterThan(100)

    release()
    await expect.poll(() => drawnArea(artwork(page))).toBeGreaterThan(0)

    // Nothing moved when the picture arrived (no layout shift).
    expect(await continueButton(page).boundingBox()).toEqual(before)
  })

  test("leaves the screen working if the picture fails to load", async ({
    page,
  }) => {
    const errors: Error[] = []
    page.on("pageerror", (error) => errors.push(error))
    await page.route(`**${screen.file}`, (route) => route.abort())

    await page.goto(screen.path)
    await screen.choose(page).click()
    await expect(screen.choose(page)).toHaveAttribute("aria-pressed", "true")
    await continueButton(page).click()

    await expect(page).toHaveURL(screen.nextPath)
    expect(errors).toEqual([])
  })
}
