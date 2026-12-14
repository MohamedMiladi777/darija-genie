import type { Page } from "@playwright/test"

import { expect, test } from "../../fixtures"
import { contrastRatio } from "../../helpers/contrast"
import { palette } from "../../helpers/palette"
import { cssColourAsHex } from "../../helpers/readable-text"
import { themes, type Theme } from "../../helpers/theme"
import {
  artwork,
  artworkColours,
  artworkFile,
  continueButton,
  fontSizePath,
  option,
} from "./screen"

// The calligraphy artwork on the font size screen: one SVG file, drawn in
// the page's colours, so light and dark mode recolour it without a second
// picture (Figma: Font size screen, proposal B).

/** The six art colours as the artwork actually receives them, as `#rrggbb`. */
async function artworkColoursOf(page: Page): Promise<Record<string, string>> {
  const colours: Record<string, string> = {}
  for (const name of artworkColours) {
    // Read on the artwork itself: custom properties are inherited, so this is
    // the value the paths inside the picture use.
    const value = await artwork(page).evaluate(
      (element, property) =>
        getComputedStyle(element).getPropertyValue(property),
      `--${name}`
    )
    colours[name] = await cssColourAsHex(page, value.trim())
  }
  return colours
}

/** The six art colours the palette expects for a theme. */
function expectedColours(theme: Theme): Record<string, string> {
  return Object.fromEntries(
    artworkColours.map((name) => [name, palette[theme][name]!])
  )
}

/**
 * How big the picture's drawing is. `getBBox()` on the `<use>` element
 * measures what the referenced file actually drew: 0×0 until the file has
 * loaded, or if it never does.
 */
function drawnSize(page: Page) {
  return artwork(page)
    .locator("use")
    .evaluate((use: SVGUseElement) => {
      const box = use.getBBox()
      return box.width * box.height
    })
}

test.describe("font size artwork", () => {
  for (const theme of themes) {
    test.describe(`in ${theme} mode`, () => {
      test.use({ savedTheme: theme })

      test("draws the calligraphy picture from its file", async ({ page }) => {
        await page.goto(fontSizePath)

        await expect(artwork(page)).toBeVisible()
        await expect(artwork(page).locator("use")).toHaveAttribute(
          "href",
          `${artworkFile}#artwork`
        )
        // The file loaded and drew something.
        await expect.poll(() => drawnSize(page)).toBeGreaterThan(0)
      })

      test("is painted in the theme's art colours", async ({ page }) => {
        await page.goto(fontSizePath)
        await expect(page.locator("html")).toContainClass(theme)

        await expect
          .poll(() => artworkColoursOf(page))
          .toEqual(expectedColours(theme))
      })

      test("keeps its letters readable against the page", async ({ page }) => {
        await page.goto(fontSizePath)
        await expect(page.locator("html")).toContainClass(theme)

        const art = await artworkColoursOf(page)
        const pageColour = await cssColourAsHex(
          page,
          await page.evaluate(
            () => getComputedStyle(document.body).backgroundColor
          )
        )
        // Everything the letters can sit on: the page, the column behind the
        // small calligraphy and the mandala behind the red letter.
        const surfaces = [
          pageColour,
          art["art-calligraphy-panel"]!,
          art["art-mandala"]!,
        ]

        for (const surface of surfaces) {
          // The small calligraphy is writing: 4.5:1, WCAG's minimum for text.
          expect
            .soft(contrastRatio(art["art-calligraphy"]!, surface))
            .toBeGreaterThanOrEqual(4.5)
          // The big red letter is a shape: 3:1, the minimum for graphics.
          for (const red of [
            "art-letter-highlight",
            "art-letter",
            "art-letter-shadow",
          ]) {
            expect
              .soft(contrastRatio(art[red]!, surface), `${red} on ${surface}`)
              .toBeGreaterThanOrEqual(3)
          }
        }
        // The column and mandala are quiet ornament: visible against the
        // page, but far below text contrast so they never compete with it.
        for (const ornament of ["art-calligraphy-panel", "art-mandala"]) {
          const ratio = contrastRatio(art[ornament]!, pageColour)
          expect.soft(ratio, ornament).toBeGreaterThan(1.05)
          expect.soft(ratio, ornament).toBeLessThan(1.6)
        }
      })
    })
  }

  test("is decoration that screen readers skip", async ({ page }) => {
    await page.goto(fontSizePath)

    await expect(artwork(page)).toHaveAttribute("aria-hidden", "true")
    // No image in the screen reader's view of the page: the old round icon
    // is gone too, and the picture adds nothing to read out.
    await expect(page.getByRole("main").getByRole("img")).toHaveCount(0)
  })

  test("keeps the picture's proportions", async ({ page }) => {
    await page.goto(fontSizePath)

    // The width-to-height ratio the file was drawn at, from its viewBox.
    const viewBox = await artwork(page).getAttribute("viewBox")
    const [, , width, height] = viewBox!.split(" ").map(Number)
    const box = await artwork(page).boundingBox()

    expect(box!.width / box!.height).toBeCloseTo(width! / height!, 2)
  })

  test.describe("with no theme chosen", () => {
    // No saved theme, so the app follows the device ("Match my device").
    test.use({ colorScheme: "light" })

    test("recolours itself when the device switches to dark", async ({
      page,
    }) => {
      await page.goto(fontSizePath)
      await expect
        .poll(() => artworkColoursOf(page))
        .toEqual(expectedColours("light"))

      // The device turns dark mode on while the screen is open.
      await page.emulateMedia({ colorScheme: "dark" })

      await expect
        .poll(() => artworkColoursOf(page))
        .toEqual(expectedColours("dark"))
    })
  })

  test("holds its space while the picture downloads", async ({ page }) => {
    // Hold the picture back until the page has been measured.
    let release!: () => void
    const released = new Promise<void>((resolve) => (release = resolve))
    await page.route(`**${artworkFile}`, async (route) => {
      await released
      await route.continue()
    })

    // The picture counts towards the page's `load` event, which goto waits
    // for by default. Wait only for the HTML, or goto would wait for the
    // picture this test is holding back.
    await page.goto(fontSizePath, { waitUntil: "domcontentloaded" })
    await expect(continueButton(page)).toBeVisible()
    // Wait for the text fonts, so text can't change size between the two
    // measurements. Not `document.fonts.ready`: WebKit only settles that once
    // the whole page has loaded, which the held picture prevents.
    // `fonts.load()` waits for just the fonts asked for.
    await page.evaluate(async () => {
      // Only the first family (Nunito). The rest are Next.js's size-matched
      // fallbacks, built from local fonts a machine may not have.
      const family = getComputedStyle(document.body).fontFamily.split(",")[0]
      await Promise.all(
        ["400", "500"].map((weight) =>
          document.fonts.load(`${weight} 16px ${family}`)
        )
      )
    })
    // Still nothing drawn: the picture really is held back.
    expect(await drawnSize(page)).toBe(0)
    const before = await continueButton(page).boundingBox()
    const spaceBefore = await artwork(page).boundingBox()
    // The picture's box is already its full size, though nothing is drawn.
    expect(spaceBefore!.height).toBeGreaterThan(100)

    release()
    await expect.poll(() => drawnSize(page)).toBeGreaterThan(0)

    // Nothing moved when the picture arrived (no layout shift).
    expect(await continueButton(page).boundingBox()).toEqual(before)
  })

  test("leaves the screen working if the picture fails to load", async ({
    page,
  }) => {
    const errors: Error[] = []
    page.on("pageerror", (error) => errors.push(error))
    await page.route(`**${artworkFile}`, (route) => route.abort())

    await page.goto(fontSizePath)
    await option(page, "Large").click()
    await expect(option(page, "Large")).toHaveAttribute("aria-pressed", "true")
    await continueButton(page).click()

    await expect(page).toHaveURL(/\/onboarding\/script$/)
    expect(errors).toEqual([])
  })

  for (const other of ["/onboarding/script", "/onboarding/interaction"]) {
    test(`is only on the font size screen, not ${other}`, async ({ page }) => {
      await page.goto(other)
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible()

      await expect(artwork(page)).toHaveCount(0)
    })
  }
})
