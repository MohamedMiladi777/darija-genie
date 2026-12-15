import type { Page } from "@playwright/test"

import { expect, test } from "../../fixtures"
import { screenSizes } from "../../helpers/screen-sizes"

// Settings → Font size and Interaction: picking an option marks it
// and keeps it. Phones and laptops draw the list differently, so both are
// checked.

function option(page: Page, name: string) {
  return page
    .getByRole("group")
    .getByRole("button", { name: new RegExp(`^(\\S+ )?${name}\\b`) })
}

const sizes = screenSizes.filter(({ width }) => [390, 1280].includes(width))

for (const viewport of sizes) {
  test.describe(`settings choices at ${viewport.width}x${viewport.height}`, () => {
    test.use({ viewport })

    test("one font size at a time, kept after a reload", async ({ page }) => {
      await page.goto("/settings/font-size")
      const medium = option(page, "Medium")
      const large = option(page, "Large")
      await expect(medium).toHaveAttribute("aria-pressed", "true")

      await large.click()
      await expect(large).toHaveAttribute("aria-pressed", "true")
      await expect(medium).toHaveAttribute("aria-pressed", "false")
      // Pressing the chosen one again keeps it: there is always one size.
      await large.click()
      await expect(large).toHaveAttribute("aria-pressed", "true")

      await page.reload()
      await expect(large).toHaveAttribute("aria-pressed", "true")
    })

    test("both interaction modes, but never none", async ({ page }) => {
      await page.goto("/settings/interaction")
      const audio = option(page, "Audio")
      const text = option(page, "Text")
      await expect(text).toHaveAttribute("aria-pressed", "true")

      await audio.click()
      await expect(audio).toHaveAttribute("aria-pressed", "true")
      await expect(text).toHaveAttribute("aria-pressed", "true")

      await text.click()
      await expect(text).toHaveAttribute("aria-pressed", "false")
      await audio.click()
      await expect(audio).toHaveAttribute("aria-pressed", "true")
    })
  })
}
