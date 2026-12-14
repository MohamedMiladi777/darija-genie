import { expect, test } from "@playwright/test"

// The onboarding screens used to be numbered. Their old addresses must keep
// working, so bookmarks and shared links still land on the right screen
// (the redirects live in next.config.ts).
const renamed = [
  { old: "step-2", now: "welcome" },
  { old: "step-3", now: "theme" },
  { old: "step-4", now: "font-size" },
  { old: "step-5", now: "script" },
  { old: "step-6", now: "interaction" },
  { old: "step-7", now: "ready" },
] as const

test.describe("old onboarding addresses", () => {
  for (const { old, now } of renamed) {
    test(`/onboarding/${old} moves permanently to /onboarding/${now}`, async ({
      request,
    }) => {
      // `request` sends a plain HTTP request without a browser, and
      // `maxRedirects: 0` stops it from following the redirect, so the test
      // sees the redirect itself: its status and where it points.
      const response = await request.get(`/onboarding/${old}`, {
        maxRedirects: 0,
      })

      // 308 = moved for good; browsers and search engines remember the new
      // address.
      expect(response.status()).toBe(308)
      expect(response.headers()["location"]).toBe(`/onboarding/${now}`)
    })
  }

  test("a visitor opening an old address sees the screen", async ({ page }) => {
    await page.goto("/onboarding/step-3")

    await expect(page).toHaveURL(/\/onboarding\/theme$/)
    await expect(
      page.getByRole("heading", { level: 1, name: "Choose your theme" })
    ).toBeVisible()
  })
})
