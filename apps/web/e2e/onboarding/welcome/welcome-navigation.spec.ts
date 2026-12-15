import { expect, test } from "../../fixtures"
import { welcomePath } from "./welcome-page"

// The welcome screen's content and how visitors move on from it.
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

    await expect(page).toHaveURL(/\/onboarding\/theme$/)
    await expect(
      page.getByRole("heading", { level: 1, name: "Choose your theme" })
    ).toBeVisible()
  })

  test("Get Started works with only the keyboard", async ({ page }) => {
    await page.goto(welcomePath)

    await page.keyboard.press("Tab")
    await expect(page.getByRole("link", { name: "Get Started" })).toBeFocused()
    await page.keyboard.press("Enter")

    await expect(page).toHaveURL(/\/onboarding\/theme$/)
  })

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
})
