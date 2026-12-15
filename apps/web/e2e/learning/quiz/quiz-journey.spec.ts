import type { Page } from "@playwright/test"

import { expect, test } from "../../fixtures"

// A visitor takes the shopping quiz from the first question to the review,
// answering every kind of exercise. One question is answered wrongly, so both
// kinds of feedback are covered.

const quizPath = "/learning/scenarios/shopping-1/quiz"

function button(page: Page, name: string) {
  return page.getByRole("main").getByRole("button", { name, exact: true })
}

/** Checks the answer, reads the feedback and moves on. */
async function checkAnswer(page: Page, feedback: string, next = "Continue") {
  await button(page, "Check answer").click()
  await expect(page.getByRole("status")).toContainText(feedback)
  await button(page, next).click()
}

test.describe("quiz", { tag: "@hardcoded" }, () => {
  test("goes from the first question to the review", async ({ page }) => {
    await page.goto(quizPath)
    const progress = page.getByRole("progressbar", { name: "Quiz progress" })
    await expect(progress).toHaveAttribute("aria-valuenow", "0")
    await expect(button(page, "Check answer")).toBeDisabled()

    // Build a sentence: used words can't be picked twice, and can be put back.
    await button(page, "hada").click()
    await button(page, "hada").first().click()
    for (const word of ["Bghit", "atay", "‘afak"]) {
      await button(page, word).click()
    }
    await checkAnswer(page, "That’s right!")
    await expect(progress).toHaveAttribute("aria-valuenow", "1")

    // Complete the sentence, changing our mind once.
    await button(page, "lma").click()
    await button(page, "atay").click()
    await expect(button(page, "lma")).toHaveAttribute("aria-pressed", "false")
    await expect(button(page, "atay")).toHaveAttribute("aria-pressed", "true")
    // Pressing the chosen word again keeps it chosen.
    await button(page, "atay").click()
    await expect(button(page, "atay")).toHaveAttribute("aria-pressed", "true")
    await checkAnswer(page, "That’s right!")

    // Match the pairs, starting from either column.
    await button(page, "atay").click()
    await button(page, "Tea").click()
    await button(page, "Water").click()
    await button(page, "lma").click()
    await expect(page.getByText("2 of 4 pairs matched")).toBeVisible()
    await expect(button(page, "Tea")).toBeDisabled()
    await button(page, "khobz").click()
    await button(page, "Bread").click()
    await button(page, "lḥsab").click()
    await button(page, "The bill").click()
    await checkAnswer(page, "That’s right!")

    // Listen and write, answered wrongly.
    await page.getByRole("textbox", { name: "Write what you hear" }).fill("lma")
    await checkAnswer(page, "Not quite this time")

    // Speak: nothing to check, only to continue.
    await button(page, "Continue").click()
    await expect(page.getByRole("status")).toContainText("That’s right!")
    await button(page, "Continue").click()

    // Select the picture.
    await button(page, "Tea").click()
    await expect(button(page, "Tea")).toHaveAttribute("aria-pressed", "true")
    await checkAnswer(page, "That’s right!", "See results")

    await expect(page.getByText("5 of 6")).toBeVisible()
    await page.getByRole("link", { name: "Review answers" }).click()
    await expect(page.getByText("5 of 6 correct")).toBeVisible()
    await expect(page.getByText("1 answer to revisit")).toBeVisible()
  })

  test("keeps your place when the page is reloaded", async ({ page }) => {
    await page.goto(quizPath)
    await button(page, "hada").click()
    await button(page, "Check answer").click()
    await button(page, "Continue").click()
    await expect(page.getByText("Question 2")).toBeVisible()

    // Progress is kept when the page is closed and opened again.
    await page.reload()
    await expect(page.getByText("Question 2")).toBeVisible()
  })
})
