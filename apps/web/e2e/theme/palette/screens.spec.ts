import { expect, test } from "../../fixtures"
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
import { screenSizes } from "../../helpers/screen-sizes"
import { themes } from "../../helpers/theme"
import { scenarioIds } from "../../../src/lib/scenarios"

// Every screen in both palettes at every size: the background is the
// palette's, and no text falls below the contrast minimum.

/**
 * The scenario the scenario screens are opened with: the first one the app
 * lists, read from the app's own list (src/lib/scenarios.ts) rather than
 * typed here, so renaming a scenario can't leave these tests pointing at one
 * that no longer exists.
 */
const scenario = scenarioIds[0]

/**
 * Every screen a visitor can open without signing in.
 *
 * `needsRecord` marks screens that only exist when a scenario record exists.
 * Their tests carry the `@hardcoded` tag, so they can be left out when
 * testing against an environment without that record:
 *
 *   pnpm --filter web test:e2e:no-hardcoded
 */
const screens = [
  { path: "/onboarding/welcome" },
  { path: "/onboarding/theme" },
  { path: "/onboarding/font-size" },
  { path: "/onboarding/script" },
  { path: "/onboarding/interaction" },
  { path: "/onboarding/ready" },
  { path: "/learning" },
  { path: "/learning/scenarios" },
  { path: `/learning/scenarios/${scenario}`, needsRecord: true },
  { path: `/learning/scenarios/${scenario}/geniechat`, needsRecord: true },
  { path: `/learning/scenarios/${scenario}/preview`, needsRecord: true },
  { path: `/learning/scenarios/${scenario}/quiz`, needsRecord: true },
  { path: `/learning/scenarios/${scenario}/review`, needsRecord: true },
  { path: "/settings" },
  { path: "/settings/theme" },
  { path: "/settings/font-size" },
  { path: "/settings/script" },
  { path: "/settings/interaction" },
  { path: "/testing" },
] as const satisfies readonly { path: string; needsRecord?: boolean }[]

const cityOf = { light: "Marrakech", dark: "Chefchaouen" } as const

for (const theme of themes) {
  test.describe(`${theme} mode (${cityOf[theme]})`, () => {
    // Every test in this group starts with this theme saved.
    test.use({ savedTheme: theme })

    // One test per screen and size. Each gets a fresh browser context, its
    // own time limit and its own line in the report, and Playwright runs them
    // in parallel. Nothing carries over from one size to the next.
    for (const screen of screens) {
      for (const size of screenSizes) {
        test.describe(`at ${size.width}×${size.height}`, () => {
          // The browser context is created at this size, like opening the
          // app on that device.
          test.use({ viewport: size })

          test(
            `${screen.path} uses the palette and keeps all text readable`,
            // Tags are listed in the report and can be filtered with --grep
            // and --grep-invert.
            { tag: "needsRecord" in screen ? ["@hardcoded"] : [] },
            async ({ page }) => {
              // Answer GenieChat with a fixed greeting, so no screen reaches
              // the real AI. Only the chat screen asks, but setting it up for
              // every screen means a screen that starts asking later is
              // covered too.
              const chat = await fakeAutoGreeting(page)

              await page.goto(screen.path)

              // Re-read until it matches or times out, rather than judging
              // one reading taken while the theme may still be applying.
              await expect
                .poll(async () =>
                  cssColourAsHex(
                    page,
                    await page.evaluate(
                      () => getComputedStyle(document.body).backgroundColor
                    )
                  )
                )
                .toBe(palette[theme].background)

              if (screen.path.endsWith("/geniechat")) {
                // Measure the greeting bubble, not the "Genie is thinking"
                // state.
                await expect(
                  page.getByText(autoGreeting.assistant)
                ).toBeVisible()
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
            }
          )
        })
      }
    }
  })
}
