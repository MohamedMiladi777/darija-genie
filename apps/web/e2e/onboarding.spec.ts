import { expect, test } from "@playwright/test"

import { fillContrastWithSurface } from "./helpers/contrast"
import { saveTheme, themes } from "./helpers/theme"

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

  test("puts the scene beside the text on a sideways phone", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 844, height: 390 })

    await page.goto(welcomePath)

    const main = page.getByRole("main")
    const logo = await main.getByRole("img").boundingBox()
    const heading = await main.getByRole("heading").boundingBox()
    expect(logo!.x + logo!.width).toBeLessThanOrEqual(heading!.x)
  })

  for (const viewport of [
    { width: 1024, height: 560 },
    { width: 1280, height: 600 },
    { width: 1366, height: 625 },
  ]) {
    // Laptop windows lose height to the browser's toolbars, and still show
    // the vine above the text, as on a large screen.
    test(`shows the vine above the text at ${viewport.width}x${viewport.height}`, async ({
      page,
    }) => {
      await page.setViewportSize(viewport)

      await page.goto(welcomePath)

      const vine = page.locator('use[href$="#wall-vine"]')
      await expect(vine).toBeVisible()
      // The vine hangs to about 235 drawing units, so the lettering starts
      // below that. The drawing is 660 x 800 units and covers its box.
      const wall = (await page.locator("svg", { has: vine }).boundingBox())!
      const unit = Math.max(wall.width / 660, wall.height / 800)
      const lettering = (await page.getByText("T3allim Darija").boundingBox())!
      expect(lettering.y).toBeGreaterThanOrEqual(wall.y + 230 * unit)
    })
  }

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
        // The two logo files differ in width by about a pixel, so the logo
        // is compared by its centre and height.
        const logo = (await main.getByRole("img").boundingBox())!
        layouts.push({
          logo: {
            centre: Math.round(logo.x + logo.width / 2),
            top: logo.y,
            height: logo.height,
          },
          lettering: await main.getByText("T3allim Darija").boundingBox(),
          heading: await main.getByRole("heading").boundingBox(),
          button: await main
            .getByRole("link", { name: "Get Started" })
            .boundingBox(),
        })
      }

      expect(layouts[0]!.lettering).not.toBeNull()
      expect(layouts[1]).toEqual(layouts[0])
    })
  }

  for (const theme of themes) {
    test(`shows the painted scene in ${theme} mode`, async ({ page }) => {
      await saveTheme(page, theme)
      const scene = page.waitForResponse(/welcome-scene\.svg/)

      await page.goto(welcomePath)

      expect((await scene).ok()).toBe(true)
      await expect(page.getByText("T3allim Darija")).toBeVisible()
      // The scene is decorative, so the logo is the only image announced.
      await expect(page.getByRole("main").getByRole("img")).toHaveCount(1)
    })
  }
})
