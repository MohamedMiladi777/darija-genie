import type { Page } from "@playwright/test"

/** What the recorder saw: view transitions started, and pseudo-element animations. */
export type ThemeRevealRecord = {
  transitions: number
  animations: {
    keyframes: { clipPath?: string[] }
    duration: number
    easing: string
    pseudoElement: string
  }[]
}

declare global {
  interface Window {
    __themeReveal?: ThemeRevealRecord
  }
}

/**
 * Records the theme reveal, so tests can check it without timing-sensitive
 * screenshots. Runs before the page's own code (addInitScript) and wraps two
 * browser functions the reveal must call:
 * - `document.startViewTransition`: counted, then passed through unchanged.
 * - `Element.prototype.animate`: calls that target a pseudo-element, such as
 *   `::view-transition-new(root)`, have their keyframes and timing copied
 *   into `window.__themeReveal`, then run as normal.
 * The page behaves exactly as without the recorder.
 */
export async function recordThemeReveal(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const record: ThemeRevealRecord = { transitions: 0, animations: [] }
    window.__themeReveal = record

    const start = document.startViewTransition?.bind(document)
    if (start) {
      document.startViewTransition = ((
        update?: Parameters<typeof start>[0]
      ) => {
        record.transitions += 1
        return start(update)
      }) as typeof document.startViewTransition
    }

    const animate = Element.prototype.animate
    Element.prototype.animate = function (keyframes, options) {
      if (typeof options === "object" && options.pseudoElement) {
        record.animations.push({
          keyframes: keyframes as { clipPath?: string[] },
          duration: Number(options.duration),
          easing: String(options.easing),
          pseudoElement: options.pseudoElement,
        })
      }
      return animate.call(this, keyframes, options)
    }
  })
}

/** Reads what the recorder has seen so far. */
export async function readThemeReveal(page: Page): Promise<ThemeRevealRecord> {
  return page.evaluate(() => window.__themeReveal!)
}

/** Pretends the browser has no View Transitions API, like older browsers. */
export async function removeViewTransitions(page: Page): Promise<void> {
  await page.addInitScript(() => {
    // Deleting it from the prototype makes `"startViewTransition" in
    // document` false, the same as a browser that never had it.
    delete (Document.prototype as Partial<Document>).startViewTransition
  })
}

/**
 * Splits a clip-path such as "circle(0px at 120px 340px)" into its radius
 * and centre, in pixels.
 */
export function parseCircle(clipPath: string): {
  radius: number
  x: number
  y: number
} {
  const match = clipPath.match(
    /^circle\(([\d.]+)px at ([\d.]+)px ([\d.]+)px\)$/
  )
  if (!match) throw new Error(`Not a circle clip-path: ${clipPath}`)
  return { radius: Number(match[1]), x: Number(match[2]), y: Number(match[3]) }
}

/**
 * The one reveal animation the recorder saw, with its circle's start and
 * end. Throws (failing the test with a clear message) if there was none.
 */
export function onlyReveal(record: ThemeRevealRecord) {
  const reveal = record.animations[0]
  const [start, end] = reveal?.keyframes.clipPath ?? []
  if (!reveal || !start || !end) {
    throw new Error("No circle reveal was animated")
  }
  return { ...reveal, from: parseCircle(start), to: parseCircle(end) }
}
