import { expect, test } from "@playwright/test"

import { fillContrastWithSurface } from "../helpers/contrast"
import { saveTheme, themes } from "../helpers/theme"

const welcomePath = "/onboarding/step-2"

// Covers the first onboarding screen in both themes and at common screen sizes.
test.describe("welcome screen", () => {
  test("has a page title", async ({ page }) => {
    await page.goto(welcomePath)

    await expect(page).toHaveTitle(/Darija Genie/)
  })

  test("Get Started opens theme selection", async ({ page }) => {
    await page.goto(welcomePath)
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: "Learn Moroccan Darija with DarijaGenie",
      })
    ).toBeVisible()

    await page.getByRole("link", { name: "Get Started" }).click()

    await expect(page).toHaveURL(/\/onboarding\/step-3$/)
    await expect(
      page.getByRole("heading", { level: 1, name: "Choose your theme" })
    ).toBeVisible()
  })

  test("Get Started works with only the keyboard", async ({ page }) => {
    await page.goto(welcomePath)

    await page.keyboard.press("Tab")
    await expect(page.getByRole("link", { name: "Get Started" })).toBeFocused()
    await page.keyboard.press("Enter")

    await expect(page).toHaveURL(/\/onboarding\/step-3$/)
  })

  for (const theme of themes) {
    test.describe(`in ${theme} mode`, () => {
      test.beforeEach(async ({ page }) => {
        await saveTheme(page, theme)
      })

      test("Get Started is easy to see and tap", async ({ page }) => {
        await page.goto(welcomePath)
        await expect(page.locator("html")).toContainClass(theme)
        const getStarted = page.getByRole("link", { name: "Get Started" })

        const box = await getStarted.boundingBox()
        expect(box?.height).toBeGreaterThanOrEqual(48)
        // WCAG 1.4.11 asks for 3:1 on the visible shape of a control.
        expect(
          await fillContrastWithSurface(getStarted)
        ).toBeGreaterThanOrEqual(3)
      })

      for (const viewport of [
        { width: 320, height: 568 },
        { width: 390, height: 844 },
        { width: 768, height: 1024 },
        { width: 844, height: 390 },
        { width: 1024, height: 500 },
        { width: 1024, height: 768 },
        { width: 1280, height: 800 },
        { width: 1366, height: 625 },
        { width: 1920, height: 1080 },
      ]) {
        test(`fits a ${viewport.width}x${viewport.height} screen`, async ({
          page,
        }) => {
          await page.setViewportSize(viewport)
          await page.goto(welcomePath)

          await expect(
            page.getByRole("link", { name: "Get Started" })
          ).toBeInViewport({ ratio: 1 })
          await expect(page.getByRole("main").getByRole("img")).toBeInViewport({
            ratio: 1,
          })
          const overflow = await page.evaluate(
            () => document.documentElement.scrollWidth - window.innerWidth
          )
          expect(overflow).toBeLessThanOrEqual(0)
        })
      }
    })
  }

  test("introduces the app in one short line", async ({ page }) => {
    await page.goto(welcomePath)

    await expect(
      page
        .getByRole("main")
        .getByText(
          "A friendly way to build your Darija listening and reading skills."
        )
    ).toBeVisible()
  })

  test("shows the logo as the only image", async ({ page }) => {
    await page.goto(welcomePath)

    // The dark-mode logo is hidden in light mode, so screen readers hear one.
    await expect(page.getByRole("main").getByRole("img")).toHaveCount(1)
    await expect(
      page.getByRole("img", { name: "Darija Genie Logo" })
    ).toBeVisible()
  })

  for (const viewport of [
    { width: 390, height: 844 },
    { width: 1280, height: 800 },
  ]) {
    // Only the colours may differ between the themes, never the layout.
    test(`light and dark share one layout at ${viewport.width}x${viewport.height}`, async ({
      page,
    }) => {
      await page.setViewportSize(viewport)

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
            await main.getByRole("link", { name: "Get Started" }).boundingBox()
          ),
        })
      }

      expect(layouts[1]).toEqual(layouts[0])
    })
  }
})
