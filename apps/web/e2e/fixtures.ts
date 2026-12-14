import { test as base } from "@playwright/test"

import { saveTheme, type Theme } from "./helpers/theme"

/**
 * The `test` every spec imports instead of Playwright's own. It adds one
 * option, `savedTheme`, so a group of tests can declare the theme a returning
 * visitor has saved, next to the screen size, before any test runs:
 *
 *   test.use({ savedTheme: "dark", viewport: { width: 390, height: 844 } })
 *
 * How it works:
 * - Playwright builds each test's `page` from fixtures. `test.extend` lets us
 *   add our own and override built-in ones.
 * - `savedTheme` is an *option* fixture (`{ option: true }`): a value with a
 *   default (`undefined` = nothing saved) that `test.use` can change for a
 *   file or a `describe` block, like the built-in `viewport` and
 *   `colorScheme` options.
 * - We override `page`: before handing the page to the test, it saves the
 *   theme with an init script, which runs before the app's own code on every
 *   load in that tab. The page still comes from Playwright's per-test browser
 *   context, so every test stays isolated from every other.
 *
 * `viewport` is a built-in context option: with `test.use({ viewport })`,
 * Playwright creates the browser context at that size, so the page is the
 * right size from its very first paint, as on a real device. That replaces
 * calling `page.setViewportSize()` inside each test.
 */
export const test = base.extend<{ savedTheme: Theme | undefined }>({
  savedTheme: [undefined, { option: true }],

  page: async ({ page, savedTheme }, use) => {
    if (savedTheme) await saveTheme(page, savedTheme)
    await use(page)
  },
})

export { expect } from "@playwright/test"
