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
        { width: 1280, height: 800 },
      ]) {
        test(`fits a ${viewport.width}x${viewport.height} screen`, async ({
          page,
        }) => {
          await page.setViewportSize(viewport)
          await page.goto(welcomePath)

          await expect(
            page.getByRole("link", { name: "Get Started" })
          ).toBeInViewport({ ratio: 1 })
          const overflow = await page.evaluate(
            () => document.documentElement.scrollWidth - window.innerWidth
          )
          expect(overflow).toBeLessThanOrEqual(0)
        })
      }
    })
  }

  test("sits side by side on a sideways phone in dark mode", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 844, height: 390 })
    await saveTheme(page, "dark")

    await page.goto(welcomePath)

    await expect(
      page.getByRole("link", { name: "Get Started" })
    ).toBeInViewport({ ratio: 1 })
  })

  test("shows the Chefchaouen artwork in dark mode", async ({ page }) => {
    await saveTheme(page, "dark")
    const artwork = page.waitForResponse(/chefchaouen-stairs\.svg/)

    await page.goto(welcomePath)

    expect((await artwork).ok()).toBe(true)
    await expect(page.getByText("T3allim Darija")).toBeVisible()
    // The artwork is decorative, so the logo is the only image announced.
    await expect(page.getByRole("main").getByRole("img")).toHaveCount(1)
  })

  test("does not download the artwork in light mode", async ({ page }) => {
    const artwork: string[] = []
    page.on("request", (request) => {
      if (request.url().includes("chefchaouen")) artwork.push(request.url())
    })

    await page.goto(welcomePath, { waitUntil: "networkidle" })

    await expect(page.getByText("T3allim Darija")).toBeHidden()
    expect(artwork).toEqual([])
  })
})
