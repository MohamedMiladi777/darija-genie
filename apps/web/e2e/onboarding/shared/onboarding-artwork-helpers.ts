import type { Locator, Page } from "@playwright/test"

import { palette } from "../../helpers/palette"
import { cssColourAsHex } from "../../helpers/readable-text"
import type { Theme } from "../../helpers/theme"

// How tests describe and measure a picture drawn with `OnboardingArtwork`
// (src/app/(onboarding)/_components/onboarding-artwork.tsx). The tests
// themselves are in the onboarding-*-tests.ts files beside this one.

/** An artwork as it appears on one screen. */
export type ScreenArtwork = {
  /** The screen's address, such as "/onboarding/script". */
  path: string
  /** The artwork's `data-artwork` name, such as "script". */
  name: string
  /** The SVG file in public/, such as "/assets/images/script-artwork.svg". */
  file: string
  /** Everything to press, the way a screen reader finds it. */
  controls: (page: Page) => Locator[]
  /**
   * A choice to press when checking the screen still works. Left out on
   * screens that ask nothing.
   */
  choose?: (page: Page) => Locator
  /** The button or link that moves on, such as Continue. */
  next: (page: Page) => Locator
  /** Where `next` leads. */
  nextPath: RegExp
  /** Sizes where `next` was already off-screen before the artwork (#8). */
  knownMisfits: readonly string[]
}

/** An artwork whose colours come from the palette, so each theme recolours it. */
export type RecolouredArtwork = ScreenArtwork & {
  /** The custom properties its paths are filled with, without `--`. */
  colours: readonly string[]
  /**
   * What must stay readable, as custom property names:
   * - `writing`: small letters, held to 4.5:1 (WCAG's minimum for text);
   * - `shapes`: large letters and marks, held to 3:1 (graphics);
   * - `background`: faint parts behind the letters. The letters must be
   *   readable on them, as on the page, and they must stay quiet.
   */
  contrast: {
    writing: readonly string[]
    shapes?: readonly string[]
    background?: readonly string[]
  }
}

/** A painting, which keeps its own colours in both themes. */
export type PaintingArtwork = ScreenArtwork & {
  /**
   * A few of the painting's solid colours, named after what they paint, as
   * `#rrggbb`. They must look the same on the light and the dark page.
   */
  paints: Record<string, string>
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

/** The colours the palette expects for a theme. */
export function expectedColours(
  theme: Theme,
  names: readonly string[]
): Record<string, string> {
  return Object.fromEntries(names.map((name) => [name, palette[theme][name]!]))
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

/**
 * How many screen pixels the artwork painted in each colour. A screenshot is
 * the only way to see this: the paths live in `<use>`'s shadow tree, which
 * scripts can't read. The page itself decodes the PNG by drawing it on a
 * canvas, so no image library is needed.
 */
export async function paintedPixels(
  page: Page,
  artwork: Locator,
  colours: Record<string, string>
): Promise<Record<string, number>> {
  const png = (await artwork.screenshot()).toString("base64")
  return page.evaluate(
    async ({ png, colours }) => {
      const image = new Image()
      image.src = `data:image/png;base64,${png}`
      await image.decode()
      const canvas = document.createElement("canvas")
      canvas.width = image.width
      canvas.height = image.height
      const context = canvas.getContext("2d")!
      context.drawImage(image, 0, 0)
      const { data } = context.getImageData(0, 0, image.width, image.height)

      const counts: Record<string, number> = {}
      for (const [name, hex] of Object.entries(colours)) {
        const wanted = [1, 3, 5].map((at) =>
          parseInt(hex.slice(at, at + 2), 16)
        )
        let count = 0
        // Four numbers per pixel: red, green, blue, alpha.
        for (let at = 0; at < data.length; at += 4) {
          // One step of rounding is allowed per channel, and no more: the
          // light panel and mandala are only three steps apart.
          if (wanted.every((value, i) => Math.abs(data[at + i]! - value) <= 1))
            count++
        }
        counts[name] = count
      }
      return counts
    },
    { png, colours }
  )
}

/**
 * Waits for the page's text font, so text can't change size between two
 * measurements. Not `document.fonts.ready`: WebKit only settles that once
 * the whole page has loaded, which a held-back picture prevents.
 */
export async function waitForTextFont(page: Page): Promise<void> {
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
