import { expect, test } from "../../fixtures"
import {
  onlyReveal,
  readThemeReveal,
  recordThemeReveal,
  removeViewTransitions,
} from "../../helpers/theme-reveal"
import { choice, themePath } from "./theme-page"

// The new theme spreads out in a circle from the screen corner nearest to
// where the visitor pressed, using the browser's View Transitions API. These
// tests read what the page asked the browser to animate
// (helpers/theme-reveal.ts), not screenshots, so timing can't make them
// flaky.
test.describe("theme reveal", () => {
  /** The screen corner nearest to a point: left or right, top or bottom. */
  function nearestCorner(
    point: { x: number; y: number },
    viewport: { width: number; height: number }
  ): { x: number; y: number } {
    return {
      x: point.x < viewport.width / 2 ? 0 : viewport.width,
      y: point.y < viewport.height / 2 ? 0 : viewport.height,
    }
  }

  test.describe("starting from dark mode", () => {
    test.use({ savedTheme: "dark" })

    // Two presses on opposite sides of the screen, so the test shows the
    // corner follows the press instead of always being the same one. The page
    // starts dark, and each card switches it to a different theme.
    for (const press of [
      { card: "Light", side: "left", offset: 12 },
      { card: "Match my device", side: "right", offset: -12 },
    ] as const) {
      test(`a press on the ${press.side} spreads the new theme from the nearest corner`, async ({
        page,
      }) => {
        await recordThemeReveal(page)
        await page.goto(themePath)
        await expect(page.locator("html")).toContainClass("dark")

        // Press near the card's left or right edge.
        const box = (await choice(page, press.card).boundingBox())!
        const click = {
          x:
            press.offset > 0
              ? box.x + press.offset
              : box.x + box.width + press.offset,
          y: box.y + box.height / 2,
        }
        await page.mouse.click(click.x, click.y)

        await expect(page.locator("html")).toContainClass("light")
        const record = await readThemeReveal(page)
        expect(record.transitions).toBe(1)
        expect(record.animations).toHaveLength(1)

        const reveal = onlyReveal(record)
        // The new page's snapshot sits on top; clipping it to a growing circle
        // reveals the new theme over the old one.
        expect(reveal.pseudoElement).toBe("::view-transition-new(root)")
        const viewport = page.viewportSize()!
        const corner = nearestCorner(click, viewport)
        expect(corner.x).toBe(press.side === "left" ? 0 : viewport.width)
        // Starts as a dot in the corner nearest the press...
        expect(reveal.from).toEqual({ radius: 0, ...corner })
        // ...and grows from there until it covers the opposite corner, the
        // full screen diagonal away.
        expect(reveal.to.x).toBe(corner.x)
        expect(reveal.to.y).toBe(corner.y)
        expect(reveal.to.radius).toBeGreaterThanOrEqual(
          Math.hypot(viewport.width, viewport.height) - 1
        )
        // Unhurried but not slow.
        expect(reveal.duration).toBeGreaterThanOrEqual(500)
        expect(reveal.duration).toBeLessThanOrEqual(900)

        // The marker that switches off the browser's default cross-fade is
        // removed once the reveal finishes.
        await expect(page.locator("html")).not.toHaveAttribute(
          "data-theme-reveal"
        )
      })
    }
  })

  test("uses the corner nearest the card when chosen with the keyboard", async ({
    page,
  }) => {
    await recordThemeReveal(page)
    await page.goto(themePath)

    await page.keyboard.press("Tab")
    await page.keyboard.press("ArrowRight")
    await expect(choice(page, "Dark")).toBeFocused()
    const box = (await choice(page, "Dark").boundingBox())!
    await page.keyboard.press("Space")

    await expect(page.locator("html")).toContainClass("dark")
    const { from } = onlyReveal(await readThemeReveal(page))
    // A key press has no pointer position, so the card's centre decides the
    // corner.
    const centre = { x: box.x + box.width / 2, y: box.y + box.height / 2 }
    expect(from).toEqual({
      radius: 0,
      ...nearestCorner(centre, page.viewportSize()!),
    })
  })

  test("switches at once for visitors who ask for less motion", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await recordThemeReveal(page)
    await page.goto(themePath)

    await choice(page, "Dark").click()

    await expect(page.locator("html")).toContainClass("dark")
    const record = await readThemeReveal(page)
    expect(record.transitions).toBe(0)
    expect(record.animations).toHaveLength(0)
  })

  test("still switches in browsers without view transitions", async ({
    page,
  }) => {
    const errors: Error[] = []
    page.on("pageerror", (error) => errors.push(error))
    await removeViewTransitions(page)
    await page.goto(themePath)

    await choice(page, "Dark").click()

    await expect(page.locator("html")).toContainClass("dark")
    await expect(choice(page, "Dark")).toHaveAttribute("aria-pressed", "true")
    expect(errors).toEqual([])
  })
})
