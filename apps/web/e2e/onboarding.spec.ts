import { expect, test } from "@playwright/test"

test("Get Started takes the learner from the welcome screen to theme selection", async ({
  page,
}) => {
  await page.goto("/onboarding/step-2")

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
