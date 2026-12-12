import type { Page } from "@playwright/test"

/** One piece of text that is too faint against what is behind it. */
export type UnreadableText = {
  text: string
  element: string
  colour: string
  behind: string
  ratio: number
  needed: number
}

/**
 * Waits until entrance animations (fades, slides) have finished, so colours are
 * measured as people see them once the screen settles. Animations that loop
 * forever are left running, because they never finish.
 */
export async function waitForAnimations(page: Page): Promise<void> {
  await page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        .filter(
          (animation) => animation.effect?.getTiming().iterations !== Infinity
        )
        .map((animation) => animation.finished.catch(() => undefined))
    )
  )
}

/**
 * Finds every visible piece of text on the page whose contrast with its
 * background is below the WCAG AA minimum: 4.5:1 for normal text, 3:1 for
 * large text (24px, or 18.66px bold).
 *
 * What it leaves out, and why:
 * - Text inside `aria-hidden="true"`: decoration, which WCAG exempts.
 * - Disabled controls: WCAG exempts inactive components.
 * - Text over an image or gradient: its background cannot be read as one
 *   colour, so those spots are counted in `skippedOverImages` for a person to
 *   check by eye instead.
 */
export async function findUnreadableText(
  page: Page
): Promise<{
  failures: UnreadableText[]
  checked: number
  skippedOverImages: number
}> {
  return page.evaluate(() => {
    // Drawing a colour onto a 1×1 canvas turns any CSS colour format (oklch,
    // hex, named) into plain red, green, blue and alpha numbers.
    const context = document
      .createElement("canvas")
      .getContext("2d", { willReadFrequently: true })!
    type Rgba = [number, number, number, number]
    const toRgba = (colour: string): Rgba => {
      context.clearRect(0, 0, 1, 1)
      context.fillStyle = "#000"
      context.fillStyle = colour
      context.fillRect(0, 0, 1, 1)
      const [r, g, b, a] = context.getImageData(0, 0, 1, 1).data
      return [r!, g!, b!, a! / 255]
    }
    // Lays a see-through colour over an opaque one, as the screen does.
    const over = (top: Rgba, bottom: Rgba): Rgba => [
      top[0] * top[3] + bottom[0] * (1 - top[3]),
      top[1] * top[3] + bottom[1] * (1 - top[3]),
      top[2] * top[3] + bottom[2] * (1 - top[3]),
      1,
    ]
    // WCAG relative luminance and contrast ratio.
    const luminance = ([r, g, b]: Rgba): number => {
      const [lr, lg, lb] = [r, g, b].map((channel) => {
        const value = channel / 255
        return value <= 0.04045
          ? value / 12.92
          : ((value + 0.055) / 1.055) ** 2.4
      })
      return 0.2126 * lr! + 0.7152 * lg! + 0.0722 * lb!
    }
    const contrast = (a: Rgba, b: Rgba): number => {
      const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x)
      return (light! + 0.05) / (dark! + 0.05)
    }
    const hex = (colour: Rgba): string =>
      "#" +
      colour
        .slice(0, 3)
        .map((channel) => Math.round(channel).toString(16).padStart(2, "0"))
        .join("")

    // The browser's own page colour, which shows wherever nothing is painted.
    const probe = document.createElement("div")
    probe.style.backgroundColor = "Canvas"
    document.documentElement.append(probe)
    const canvasColour = toRgba(getComputedStyle(probe).backgroundColor)
    probe.remove()

    // Works out the solid colour behind an element by stacking the
    // backgrounds of its ancestors from the page downwards. Returns null when
    // an image or gradient is in the stack.
    const backgroundBehind = (element: Element): Rgba | null => {
      const chain: Element[] = []
      for (
        let node: Element | null = element;
        node;
        node = node.parentElement
      ) {
        chain.unshift(node)
      }
      let colour = canvasColour
      for (const node of chain) {
        const style = getComputedStyle(node)
        if (style.backgroundImage !== "none") return null
        colour = over(toRgba(style.backgroundColor), colour)
      }
      return colour
    }

    // How see-through an element is once its ancestors' opacity is included.
    const opacityOf = (element: Element): number => {
      let opacity = 1
      for (
        let node: Element | null = element;
        node;
        node = node.parentElement
      ) {
        opacity *= Number(getComputedStyle(node).opacity)
      }
      return opacity
    }

    // Each element that directly holds visible text, measured once.
    const elements = new Set<Element>()
    const walker = document.createTreeWalker(
      document.body,
      NodeFilter.SHOW_TEXT
    )
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (node.textContent?.trim() && node.parentElement) {
        elements.add(node.parentElement)
      }
    }

    const failures: UnreadableText[] = []
    let checked = 0
    let skippedOverImages = 0
    for (const element of elements) {
      if (element.closest('[aria-hidden="true"], script, style, noscript'))
        continue
      if (element.closest(':disabled, [aria-disabled="true"]')) continue
      if (
        !element.checkVisibility({
          opacityProperty: true,
          visibilityProperty: true,
        })
      ) {
        continue
      }
      // Screen-reader-only text is clipped to 1px and never seen.
      const box = element.getBoundingClientRect()
      if (box.width <= 1 || box.height <= 1) continue

      const behind = backgroundBehind(element)
      if (!behind) {
        skippedOverImages += 1
        continue
      }
      const style = getComputedStyle(element)
      const textColour = toRgba(style.color)
      textColour[3] *= opacityOf(element)
      const seen = over(textColour, behind)

      const size = parseFloat(style.fontSize)
      const large =
        size >= 24 || (size >= 18.66 && Number(style.fontWeight) >= 700)
      const needed = large ? 3 : 4.5
      const ratio = contrast(seen, behind)
      checked += 1
      if (ratio < needed) {
        const classes = [...element.classList].slice(0, 4).join(".")
        failures.push({
          text: element.textContent!.trim().replace(/\s+/g, " ").slice(0, 50),
          element:
            element.tagName.toLowerCase() + (classes ? `.${classes}` : ""),
          colour: hex(seen),
          behind: hex(behind),
          ratio: Math.round(ratio * 100) / 100,
          needed,
        })
      }
    }
    return { failures, checked, skippedOverImages }
  })
}

/** Turns any CSS colour the page computes into lowercase `#rrggbb`. */
export async function cssColourAsHex(
  page: Page,
  colour: string
): Promise<string> {
  return page.evaluate((value) => {
    const context = document.createElement("canvas").getContext("2d")!
    context.fillStyle = "#000"
    context.fillStyle = value
    context.fillRect(0, 0, 1, 1)
    const [r, g, b] = context.getImageData(0, 0, 1, 1).data
    return "#" + [r, g, b].map((c) => c!.toString(16).padStart(2, "0")).join("")
  }, colour)
}
