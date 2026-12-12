import type { Page } from "@playwright/test"

/** A fixed starting time, so every run sees the same clock. */
const startTime = new Date("2026-01-01T09:00:00Z")

/**
 * Stops the page's clock before it loads, so timers set by the page
 * (`setTimeout`, `setInterval`) never fire on their own.
 *
 * The splash screen moves on to the welcome screen after 1.4 seconds. Without
 * this, a test that checks the splash has to finish before that timer runs out,
 * and a slow machine or a cold dev server could make it fail at random. With
 * the clock stopped, the splash stays put until the test calls
 * `page.clock.runFor(ms)` to move time forward on purpose.
 *
 * Call it before `page.goto`.
 */
export async function stopPageClock(page: Page): Promise<void> {
  // Replace the page's timers with ones Playwright controls.
  await page.clock.install({ time: startTime })
  // Jump a minute ahead and pause there. The page hasn't loaded yet, so no
  // timer exists to be fired by the jump, and none fire after it.
  await page.clock.pauseAt(new Date(startTime.getTime() + 60_000))
}
