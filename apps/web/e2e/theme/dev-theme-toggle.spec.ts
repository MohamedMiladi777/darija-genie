import { expect, test } from "@playwright/test"

// These tests run against `next dev`, the only place the button exists. The
// "development" group in playwright.config.ts sends them there.
test.describe("development theme button", () => {
  // One onboarding screen and one main screen, which use different layouts.
  for (const path of ["/onboarding/welcome", "/learning"]) {
    test(`switches ${path} to dark and back`, async ({ page }) => {
      await page.goto(path)
      const html = page.locator("html")
      const toggle = page.getByRole("button", {
        name: "Switch between light and dark mode",
      })

      await toggle.click()
      await expect(html).toContainClass("dark")

      // The choice is saved, so it must survive a reload.
      await page.reload()
      await expect(html).toContainClass("dark")

      await toggle.click()
      await expect(html).toContainClass("light")
    })
  }
})
