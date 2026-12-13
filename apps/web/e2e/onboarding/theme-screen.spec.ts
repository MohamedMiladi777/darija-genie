import { expect, test, type Page } from "@playwright/test"

import { saveTheme, themes } from "../helpers/theme"

const themePath = "/onboarding/step-3"

// The three choices, by the names visitors and screen readers see.
const choiceNames = ["Light Mode", "Dark Mode", "Match my device"] as const

/** One theme choice on step 3, found the way a screen reader finds it. */
function choice(page: Page, name: (typeof choiceNames)[number]) {
  return page.getByRole("main").getByRole("button", { name, exact: true })
}

/** The button that moves on to step 4. */
function continueButton(page: Page) {
  return page.getByRole("main").getByRole("button", { name: "Continue" })
}

// Covers step 3, where visitors choose light mode, dark mode, or their
// device's setting (issue #7).
test.describe("theme screen", () => {
  test("has its own page title", async ({ page }) => {
    await page.goto(themePath)

    // The tab names the step, so screen readers announce the new screen.
    await expect(page).toHaveTitle(/^Choose your theme .*Darija Genie/)
  })

  test("follows the device until the visitor chooses", async ({ page }) => {
    // Nothing saved yet, on a device set to dark mode.
    await page.emulateMedia({ colorScheme: "dark" })
    await page.goto(themePath)

    await expect(choice(page, "Match my device")).toHaveAttribute(
      "aria-pressed",
      "true"
    )
    await expect(page.locator("html")).toContainClass("dark")

    // The device switches to light mode, and the app follows it.
    await page.emulateMedia({ colorScheme: "light" })
    await expect(page.locator("html")).toContainClass("light")
  })

  for (const theme of themes) {
    const name = theme === "dark" ? "Dark Mode" : "Light Mode"
    // Settings → Theme labels the same choices "Light" and "Dark".
    const settingsName = theme === "dark" ? "Dark" : "Light"
    // The other theme, so every test starts from the one not being chosen.
    const startingTheme = theme === "dark" ? "light" : "dark"
    const startingName = startingTheme === "dark" ? "Dark Mode" : "Light Mode"

    test(`choosing ${name} applies it at once and keeps it`, async ({
      page,
    }) => {
      await page.goto(themePath)
      // Start from the other theme by choosing it here, as a visitor would.
      // Not saveTheme(): its init script runs again on every load in this
      // tab, so after the reload below it would overwrite the visitor's
      // choice.
      await choice(page, startingName).click()
      await expect(page.locator("html")).toContainClass(startingTheme)

      await choice(page, name).click()

      // Applied straight away, while the visitor is still on step 3.
      await expect(page.locator("html")).toContainClass(theme)
      await expect(page).toHaveURL(new RegExp(`${themePath}$`))
      // Only the chosen button is marked, and screen readers hear it.
      for (const other of choiceNames) {
        await expect(choice(page, other)).toHaveAttribute(
          "aria-pressed",
          String(other === name)
        )
      }

      // Still chosen after a reload.
      await page.reload()
      await expect(page.locator("html")).toContainClass(theme)
      await expect(choice(page, name)).toHaveAttribute("aria-pressed", "true")
    })

    test(`choosing ${name} shows up in Settings`, async ({ page }) => {
      // Settings → Theme is blank on phones (issue #14), so use a laptop size.
      await page.setViewportSize({ width: 1280, height: 800 })
      await page.goto(themePath)
      // Chosen by clicking, for the same reason as above: the visit to
      // Settings is a new page load.
      await choice(page, startingName).click()

      await choice(page, name).click()
      await page.goto("/settings/theme")

      await expect(
        page.getByRole("button", { name: settingsName, exact: true })
      ).toHaveAttribute("aria-pressed", "true")
    })
  }

  test("Continue opens step 4 and keeps the choice", async ({ page }) => {
    await page.goto(themePath)

    await choice(page, "Dark Mode").click()
    await continueButton(page).click()

    await expect(page).toHaveURL(/\/onboarding\/step-4$/)
    await expect(page.locator("html")).toContainClass("dark")
  })

  test("works with only the keyboard", async ({ page }) => {
    await page.goto(themePath)

    // Tab moves through Light Mode, Dark Mode, Match my device, then Continue.
    await page.keyboard.press("Tab")
    await expect(choice(page, "Light Mode")).toBeFocused()
    await page.keyboard.press("Tab")
    await expect(choice(page, "Dark Mode")).toBeFocused()
    // Space presses a button, as it does everywhere else.
    await page.keyboard.press("Space")
    await expect(page.locator("html")).toContainClass("dark")

    await page.keyboard.press("Tab")
    await page.keyboard.press("Tab")
    await expect(continueButton(page)).toBeFocused()
    await page.keyboard.press("Enter")
    await expect(page).toHaveURL(/\/onboarding\/step-4$/)
  })

  for (const theme of themes) {
    test.describe(`in ${theme} mode`, () => {
      test.beforeEach(async ({ page }) => {
        await saveTheme(page, theme)
      })

      // The sizes issue #7 asks for, from a small phone to a big monitor.
      for (const viewport of [
        { width: 320, height: 568 },
        { width: 390, height: 844 },
        { width: 768, height: 1024 },
        { width: 844, height: 390 },
        { width: 1280, height: 800 },
        { width: 1920, height: 1080 },
      ]) {
        test(`every button fits a ${viewport.width}x${viewport.height} screen and is easy to tap`, async ({
          page,
        }) => {
          await page.setViewportSize(viewport)
          await page.goto(themePath)
          await expect(page.locator("html")).toContainClass(theme)

          const buttons = [
            ...choiceNames.map((name) => choice(page, name)),
            continueButton(page),
          ]
          for (const button of buttons) {
            // Fully on the screen, with no scrolling needed.
            await expect(button).toBeInViewport({ ratio: 1 })
            // At least 48 pixels tall, so it is easy to tap.
            const box = await button.boundingBox()
            expect(box?.height).toBeGreaterThanOrEqual(48)
          }

          // Nothing sticks out sideways.
          const overflow = await page.evaluate(
            () => document.documentElement.scrollWidth - window.innerWidth
          )
          expect(overflow).toBeLessThanOrEqual(0)
        })
      }
    })
  }

  test("centres the heading on phones, like steps 4 to 7", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto(themePath)

    await expect(page.getByRole("heading", { level: 1 })).toHaveCSS(
      "text-align",
      "center"
    )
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
        await page.goto(themePath)
        await expect(page.locator("html")).toContainClass(theme)
        // Measured after the fonts load, so text sizes are final.
        await page.evaluate(() => document.fonts.ready)
        const main = page.getByRole("main")
        layouts.push({
          heading: await main.getByRole("heading").boundingBox(),
          buttons: await Promise.all(
            [
              ...choiceNames.map((name) => choice(page, name)),
              continueButton(page),
            ].map((button) => button.boundingBox())
          ),
        })
      }

      expect(layouts[1]).toEqual(layouts[0])
    })
  }
})
