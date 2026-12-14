import type { Locator, Page } from "@playwright/test"

import { expect, test } from "../fixtures"
import { contrastRatio } from "./contrast"
import { palette } from "./palette"
import { cssColourAsHex } from "./readable-text"
import { screenSizes } from "./screen-sizes"
import { saveTheme, themes, type Theme } from "./theme"

// Shared tests for screens that draw an SVG artwork with `ThemedArtwork`
// (src/components/assets/themed-artwork.tsx). Each screen's spec calls these
// with its own picture, colours and choices, so every artwork is held to the
// same rules without copying the tests.

/** An artwork as it appears on one screen. */
export type ScreenArtwork = {
  /** The screen's address, such as "/onboarding/script". */
  path: string
  /** The artwork's `data-artwork` name, such as "script". */
  name: string
  /** The SVG file in public/, such as "/assets/images/script.svg". */
  file: string
  /** The custom properties its paths are filled with, without `--`. */
  colours: readonly string[]
  /**
   * What must stay readable, as custom property names:
   * - `writing`: small letters, held to 4.5:1 (WCAG's minimum for text);
   * - `shapes`: large letters and marks, held to 3:1 (graphics);
   * - `surfaces`: parts of the picture the letters sit on, besides the page;
   * - `ornaments`: faint background parts that must stay quiet.
   */
  contrast: {
    writing: readonly string[]
    shapes?: readonly string[]
    surfaces?: readonly string[]
    ornaments?: readonly string[]
  }
  /** The screen's choices and Continue, the way a screen reader finds them. */
  controls: (page: Page) => Locator[]
  /** Continue, which moves on to the next screen. */
  continueButton: (page: Page) => Locator
  /** A choice to press when checking the screen still works. */
  choose: (page: Page) => Locator
  /** Where Continue leads. */
  nextPath: RegExp
  /** Sizes where Continue was already off-screen before the artwork (#8). */
  knownMisfits: readonly string[]
}

/** The artwork on the page, found by its `data-artwork` name. */
export function artworkOn(page: Page, name: string): Locator {
  return page.getByRole("main").locator(`[data-artwork="${name}"]`)
}

/**
 * How much the picture drew. `getBBox()` on the `<use>` element measures what
 * the referenced file actually drew: 0 until the file has loaded, or if it
 * never does.
 */
export function drawnArea(artwork: Locator): Promise<number> {
  return artwork.locator("use").evaluate((use: SVGUseElement) => {
    const box = use.getBBox()
    return box.width * box.height
  })
}

/** The artwork's colours as the picture receives them, as `#rrggbb`. */
export async function coloursOf(
  page: Page,
  artwork: Locator,
  names: readonly string[]
): Promise<Record<string, string>> {
  const colours: Record<string, string> = {}
  for (const name of names) {
    // Read on the artwork itself: custom properties are inherited, so this is
    // the value the paths inside the picture use.
    const value = await artwork.evaluate(
      (element, property) =>
        getComputedStyle(element).getPropertyValue(property),
      `--${name}`
    )
    colours[name] = await cssColourAsHex(page, value.trim())
  }
  return colours
}

/** The colours the palette expects for a theme. */
function expectedColours(
  theme: Theme,
  names: readonly string[]
): Record<string, string> {
  return Object.fromEntries(names.map((name) => [name, palette[theme][name]!]))
}

/**
 * Waits for the page's text font, so text can't change size between two
 * measurements. Not `document.fonts.ready`: WebKit only settles that once
 * the whole page has loaded, which a held-back picture prevents.
 */
async function waitForTextFont(page: Page): Promise<void> {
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
}

/** How the artwork draws, colours itself and fails safely. */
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

      test("is painted in the theme's colours", async ({ page }) => {
        await page.goto(screen.path)
        await expect(page.locator("html")).toContainClass(theme)

        await expect
          .poll(() => coloursOf(page, artwork(page), screen.colours))
          .toEqual(expectedColours(theme, screen.colours))
      })

      test("keeps its letters readable against the page", async ({ page }) => {
        await page.goto(screen.path)
        await expect(page.locator("html")).toContainClass(theme)

        const {
          writing,
          shapes = [],
          surfaces = [],
          ornaments = [],
        } = screen.contrast
        const colours = await coloursOf(page, artwork(page), [
          ...new Set([...writing, ...shapes, ...surfaces, ...ornaments]),
        ])
        const pageColour = await cssColourAsHex(
          page,
          await page.evaluate(
            () => getComputedStyle(document.body).backgroundColor
          )
        )

        // Everything the letters can sit on: the page and any picture parts.
        for (const surface of [
          pageColour,
          ...surfaces.map((name) => colours[name]!),
        ]) {
          for (const name of writing) {
            expect
              .soft(
                contrastRatio(colours[name]!, surface),
                `${name} on ${surface}`
              )
              .toBeGreaterThanOrEqual(4.5)
          }
          for (const name of shapes) {
            expect
              .soft(
                contrastRatio(colours[name]!, surface),
                `${name} on ${surface}`
              )
              .toBeGreaterThanOrEqual(3)
          }
        }
        // Quiet ornament: visible against the page, but far below text
        // contrast, so it never competes with the writing.
        for (const name of ornaments) {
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
    await expect(screen.continueButton(page)).toBeVisible()
    await waitForTextFont(page)
    // Still nothing drawn: the picture really is held back.
    expect(await drawnArea(artwork(page))).toBe(0)
    const before = await screen.continueButton(page).boundingBox()
    // The picture's box is already its full size, though nothing is drawn.
    expect((await artwork(page).boundingBox())!.height).toBeGreaterThan(100)

    release()
    await expect.poll(() => drawnArea(artwork(page))).toBeGreaterThan(0)

    // Nothing moved when the picture arrived (no layout shift).
    expect(await screen.continueButton(page).boundingBox()).toEqual(before)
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
    await screen.continueButton(page).click()

    await expect(page).toHaveURL(screen.nextPath)
    expect(errors).toEqual([])
  })
}

/** Where the artwork sits, at every screen size in both themes. */
export function testArtworkLayout(screen: ScreenArtwork): void {
  const artwork = (page: Page) => artworkOn(page, screen.name)
  // Tailwind's `lg` breakpoint (1024px), where the picture moves beside the
  // choices.
  const besideFrom = 1024

  for (const theme of themes) {
    for (const viewport of screenSizes) {
      const size = `${viewport.width}x${viewport.height}`

      test.describe(`in ${theme} mode at ${size}`, () => {
        test.use({ savedTheme: theme, viewport })

        test("the picture fits and stays clear of the choices", async ({
          page,
        }) => {
          await page.goto(screen.path)
          await page.evaluate(() => document.fonts.ready)

          const art = (await artwork(page).boundingBox())!
          // Fully across the screen, never cut off at the sides.
          expect(art.x).toBeGreaterThanOrEqual(0)
          expect(art.x + art.width).toBeLessThanOrEqual(viewport.width)

          // Beside the text on wide screens, above it on narrow ones.
          const heading = (await page
            .getByRole("heading", { level: 1 })
            .boundingBox())!
          if (viewport.width >= besideFrom) {
            expect(art.x + art.width).toBeLessThanOrEqual(heading.x)
          } else {
            expect(art.y + art.height).toBeLessThanOrEqual(heading.y)
          }

          // It never overlaps a choice or Continue.
          for (const control of screen.controls(page)) {
            const box = (await control.boundingBox())!
            const overlaps =
              art.x < box.x + box.width &&
              box.x < art.x + art.width &&
              art.y < box.y + box.height &&
              box.y < art.y + art.height
            expect.soft(overlaps).toBe(false)
          }

          // Nothing sticks out sideways.
          const overflow = await page.evaluate(
            () => document.documentElement.scrollWidth - window.innerWidth
          )
          expect(overflow).toBeLessThanOrEqual(0)
        })

        test("Continue fits the screen", async ({ page }) => {
          test.fail(
            screen.knownMisfits.includes(size),
            "Continue was already off-screen here before the artwork (#8)"
          )
          await page.goto(screen.path)
          await page.evaluate(() => document.fonts.ready)

          await expect(screen.continueButton(page)).toBeInViewport({ ratio: 1 })
        })
      })
    }
  }

  for (const viewport of [
    { width: 390, height: 844 },
    { width: 1280, height: 800 },
  ]) {
    test.describe(`at ${viewport.width}x${viewport.height}`, () => {
      test.use({ viewport })

      // Only the colours may differ between the themes, never the layout.
      test("light and dark share one layout", async ({ page }) => {
        const layouts = []
        for (const theme of themes) {
          await saveTheme(page, theme)
          await page.goto(screen.path)
          await expect(page.locator("html")).toContainClass(theme)
          await page.evaluate(() => document.fonts.ready)
          layouts.push({
            artwork: await artwork(page).boundingBox(),
            continue: await screen.continueButton(page).boundingBox(),
          })
        }

        expect(layouts[1]).toEqual(layouts[0])
      })
    })
  }
}
