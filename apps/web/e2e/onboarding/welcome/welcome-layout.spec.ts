import { expect, test } from "../../fixtures"
import { fillContrastWithSurface } from "../../helpers/contrast"
import { screenSizes } from "../../helpers/screen-sizes"
import { saveTheme, themes } from "../../helpers/theme"
import { welcomePath } from "./welcome-page"

// The welcome screen's layout in both themes and at common screen sizes.
test.describe("welcome screen layout", () => {
  for (const theme of themes) {
    test.describe(`in ${theme} mode`, () => {
      // Every test in this group starts with this theme saved.
      test.use({ savedTheme: theme })

      test("Get Started is easy to see and tap", async ({ page }) => {
        await page.goto(welcomePath)
        await expect(page.locator("html")).toContainClass(theme)
        const getStarted = page.getByRole("link", { name: "Get Started" })

        const box = await getStarted.boundingBox()
        expect(box?.height).toBeGreaterThanOrEqual(48)
        // WCAG 1.4.11 asks for 3:1 on the visible shape of a control.
        // expect.poll re-measures until it passes or times out, instead of
        // judging one reading taken mid-paint.
        await expect
          .poll(() => fillContrastWithSurface(getStarted))
          .toBeGreaterThanOrEqual(3)
      })

      for (const viewport of screenSizes) {
        test.describe(`at ${viewport.width}x${viewport.height}`, () => {
          // The browser context is created at this size, so the screen never
          // renders at another size first.
          test.use({ viewport })

          test("fits the screen", async ({ page }) => {
            await page.goto(welcomePath)

            await expect(
              page.getByRole("link", { name: "Get Started" })
            ).toBeInViewport({ ratio: 1 })
            await expect(
              page.getByRole("main").getByRole("img")
            ).toBeInViewport({ ratio: 1 })
            const overflow = await page.evaluate(
              () => document.documentElement.scrollWidth - window.innerWidth
            )
            expect(overflow).toBeLessThanOrEqual(0)
          })
        })
      }
    })
  }

  for (const viewport of [
    { width: 390, height: 844 },
    { width: 1280, height: 800 },
  ]) {
    test.describe(`at ${viewport.width}x${viewport.height}`, () => {
      test.use({ viewport })

      // Only the colours may differ between the themes, never the layout. This
      // test loads the screen in both themes, so it saves each one itself.
      test("light and dark share one layout", async ({ page }) => {
        const layouts = []
        for (const theme of themes) {
          await saveTheme(page, theme)
          await page.goto(welcomePath)
          await expect(page.locator("html")).toContainClass(theme)
          // Text is measured after the fonts load, so its size is final.
          await page.evaluate(() => document.fonts.ready)
          const main = page.getByRole("main")
          // The two logo files differ in width by about 3 pixels, which moves
          // the text beside it sideways by up to 2 pixels. Positions are
          // rounded to 4 pixels so that alone doesn't count as a new layout.
          const near = (box: { x: number; y: number } | null) =>
            box && { x: Math.round(box.x / 4), y: Math.round(box.y / 4) }
          const logo = (await main.getByRole("img").boundingBox())!
          layouts.push({
            logo: {
              centre: Math.round((logo.x + logo.width / 2) / 4),
              top: logo.y,
              height: logo.height,
            },
            heading: near(await main.getByRole("heading").boundingBox()),
            button: near(
              await main
                .getByRole("link", { name: "Get Started" })
                .boundingBox()
            ),
          })
        }

        expect(layouts[1]).toEqual(layouts[0])
      })
    })
  }
})
