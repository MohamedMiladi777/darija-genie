import { expect, test } from "../../fixtures"
import { themes } from "../../helpers/theme"
import { continueButton } from "../shared/onboarding-controls"
import { choice, choiceNames, themePath } from "./theme-page"

// Choosing a theme: it applies at once, is remembered, reaches Settings, and
// Continue moves on.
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
    const name = theme === "dark" ? "Dark" : "Light"
    // The other theme, so every test starts from the one not being chosen.
    const startingTheme = theme === "dark" ? "light" : "dark"
    const startingName = startingTheme === "dark" ? "Dark" : "Light"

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

      // Applied straight away, while the visitor is still on the theme screen.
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

    test.describe("in Settings", () => {
      // Settings → Theme is blank on phones (issue #14), so use a laptop size.
      test.use({ viewport: { width: 1280, height: 800 } })

      test(`choosing ${name} shows up there`, async ({ page }) => {
        await page.goto(themePath)
        // Chosen by clicking, for the same reason as above: the visit to
        // Settings is a new page load.
        await choice(page, startingName).click()

        await choice(page, name).click()
        // The corner sweep applies and saves the theme just after the click,
        // so wait for it. Leaving sooner would lose the choice.
        await expect(choice(page, name)).toHaveAttribute("aria-pressed", "true")
        await page.goto("/settings/theme")

        await expect(
          page.getByRole("button", { name, exact: true })
        ).toHaveAttribute("aria-pressed", "true")
      })
    })
  }

  test("Continue opens the font size screen and keeps the choice", async ({
    page,
  }) => {
    await page.goto(themePath)

    await choice(page, "Dark").click()
    await continueButton(page).click()

    await expect(page).toHaveURL(/\/onboarding\/font-size$/)
    await expect(page.locator("html")).toContainClass("dark")
  })

  test("works with only the keyboard", async ({ page }) => {
    await page.goto(themePath)

    // Tab enters the group of choices, and the arrow keys move inside it.
    await page.keyboard.press("Tab")
    await expect(choice(page, "Light")).toBeFocused()
    await page.keyboard.press("ArrowRight")
    await expect(choice(page, "Dark")).toBeFocused()
    // Space presses a button, as it does everywhere else.
    await page.keyboard.press("Space")
    await expect(page.locator("html")).toContainClass("dark")

    // The next Tab leaves the group, whichever choice had the focus.
    await page.keyboard.press("Tab")
    await expect(continueButton(page)).toBeFocused()
    await page.keyboard.press("Enter")
    await expect(page).toHaveURL(/\/onboarding\/font-size$/)
  })
})
