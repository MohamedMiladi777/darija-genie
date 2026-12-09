import type { Locator } from "@playwright/test"

/** WCAG contrast ratio between an element's fill and the surface behind it. */
export async function fillContrastWithSurface(
  locator: Locator
): Promise<number> {
  return locator.evaluate((element) => {
    // Drawing to a canvas converts any CSS colour format (oklch, hex) to RGB.
    const context = document.createElement("canvas").getContext("2d")!
    const luminance = (color: string): number => {
      context.clearRect(0, 0, 1, 1)
      context.fillStyle = color
      context.fillRect(0, 0, 1, 1)
      const [r, g, b] = [...context.getImageData(0, 0, 1, 1).data].map(
        (channel) => {
          const value = channel / 255
          return value <= 0.04045
            ? value / 12.92
            : ((value + 0.055) / 1.055) ** 2.4
        }
      )
      return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
    }

    const backgroundOf = (target: Element): string =>
      getComputedStyle(target).backgroundColor

    let surface = element.parentElement!
    while (
      surface.parentElement &&
      backgroundOf(surface) === "rgba(0, 0, 0, 0)"
    ) {
      surface = surface.parentElement
    }

    const fill = luminance(backgroundOf(element))
    const behind = luminance(backgroundOf(surface))
    return (Math.max(fill, behind) + 0.05) / (Math.min(fill, behind) + 0.05)
  })
}
