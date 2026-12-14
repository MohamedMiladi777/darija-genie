import { expect, test } from "@playwright/test"

import {
  autoGreeting,
  fakeAutoGreeting,
} from "../../helpers/darija-genie-auto-greeting"
import { palette } from "../../helpers/palette"
import {
  cssColourAsHex,
  findUnreadableText,
  waitForAnimations,
} from "../../helpers/readable-text"
import { saveTheme, themes } from "../../helpers/theme"

// Every screen in both palettes at every size: the background is the
// palette's, and no text falls below the contrast minimum.

/** Every screen a visitor can open without signing in. */
const screens = [
  "/onboarding/welcome",
  "/onboarding/theme",
  "/onboarding/font-size",
  "/onboarding/script",
  "/onboarding/interaction",
  "/onboarding/ready",
  "/learning",
  "/learning/scenarios",
  "/learning/scenarios/restaurant-1",
  "/learning/scenarios/restaurant-1/geniechat",
  "/learning/scenarios/restaurant-1/preview",
  "/learning/scenarios/restaurant-1/quiz",
  "/learning/scenarios/restaurant-1/review",
  "/settings",
  "/settings/theme",
  "/settings/font-size",
  "/settings/script",
  "/settings/interaction",
  "/testing",
]

/** The same sizes the welcome screen tests use: phones, tablets, laptops, desktops. */
const sizes = [
  { width: 320, height: 568 },
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 844, height: 390 },
  { width: 1024, height: 500 },
  { width: 1024, height: 768 },
  { width: 1280, height: 800 },
  { width: 1366, height: 625 },
  { width: 1920, height: 1080 },
]

const cityOf = { light: "Marrakech", dark: "Chefchaouen" } as const

for (const theme of themes) {
  test.describe(`${theme} mode (${cityOf[theme]})`, () => {
    test.beforeEach(async ({ page }) => {
      await saveTheme(page, theme)
    })

    // One test per screen and size. Each gets a fresh browser, its own time
    // limit and its own line in the report, and Playwright runs them in
    // parallel. Nothing carries over from one size to the next.
    for (const screen of screens) {
      for (const size of sizes) {
        test(`${screen} at ${size.width}×${size.height} uses the palette and keeps all text readable`, async ({
          page,
        }) => {
          // Answer GenieChat with a fixed greeting, so no screen reaches the
          // real AI. Only the chat screen asks, but setting it up for every
          // screen means a screen that starts asking later is covered too.
          const chat = await fakeAutoGreeting(page)

          // Size the window first, then load the screen, like opening the app
          // on that device.
          await page.setViewportSize(size)
          await page.goto(screen)

          const background = await page.evaluate(
            () => getComputedStyle(document.body).backgroundColor
          )
          expect(await cssColourAsHex(page, background)).toBe(
            palette[theme].background
          )

          if (screen.endsWith("/geniechat")) {
            // Measure the greeting bubble, not the "Genie is thinking" state.
            await expect(page.getByText(autoGreeting.assistant)).toBeVisible()
            expect(
              chat.calls,
              "the fake answered the chat screen"
            ).toBeGreaterThan(0)
          }

          await waitForAnimations(page)

          const { failures, checked } = await findUnreadableText(page)
          expect(
            checked,
            "the screen shows some text to check"
          ).toBeGreaterThan(0)
          expect(failures, "text below the contrast minimum").toEqual([])
        })
      }
    }
  })
}
