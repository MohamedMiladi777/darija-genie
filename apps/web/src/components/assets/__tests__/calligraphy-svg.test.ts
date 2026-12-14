import { readFileSync, statSync } from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"

import { calligraphy } from "@/components/assets/artworks"

/**
 * The calligraphy artwork file itself (public/assets/images/calligraphy.svg).
 * Its paths take their colours from CSS custom properties, so one file serves
 * light and dark mode. These checks read the file and the stylesheet as text,
 * so a broken colour name or a forgotten background fails here, in
 * milliseconds, rather than as a wrong-looking screen.
 */

// This file lives in src/components/assets/__tests__/, so the app is four
// folders up.
const appFolder = path.resolve(__dirname, "../../../..")
const svgPath = path.join(appFolder, "public", calligraphy.src)
const svg = readFileSync(svgPath, "utf8")
const css = readFileSync(
  path.join(appFolder, "../../packages/ui/src/styles/globals.css"),
  "utf8"
)

/** The custom properties a CSS rule block declares, by name. */
function declaredIn(selector: string): Map<string, string> {
  const start = css.indexOf(`${selector} {`)
  const block = css.slice(start, css.indexOf("\n}", start))
  return new Map(
    [...block.matchAll(/--([\w-]+):\s*([^;]+);/g)].map(([, name, value]) => [
      name!,
      value!.trim().toLowerCase(),
    ])
  )
}
const lightValues = declaredIn(":root,\n.light")
const darkValues = declaredIn(".dark")

// Every path's colour, as written: style="fill:var(--name,#fallback)".
const paths = [...svg.matchAll(/<path\b[^>]*>/g)].map(([tag]) => tag)
const fills = paths.map((tag) => {
  const match = /style="fill:var\(--([\w-]+),(#[0-9a-f]{6})\)"/i.exec(tag)
  return match ? { name: match[1]!, fallback: match[2]!.toLowerCase() } : null
})

describe("calligraphy.svg", () => {
  it("has a group with id=artwork for <use> to draw", () => {
    expect(svg).toMatch(/<g id="artwork">/)
  })

  it("matches the viewBox the component is given", () => {
    expect(svg).toContain(`viewBox="${calligraphy.viewBox}"`)
  })

  it("leaves its size to the page (no width or height)", () => {
    const root = /<svg\b[^>]*>/.exec(svg)![0]
    expect(root).not.toMatch(/\s(width|height)=/)
  })

  it("draws no background, so the page shows through", () => {
    // The traced canvas colour, and any full-size rectangle.
    expect(svg.toLowerCase()).not.toContain("d6cdc4")
    expect(svg).not.toMatch(/<rect\b/)
  })

  it("colours every path with an art custom property", () => {
    expect(paths.length).toBeGreaterThan(0)
    expect(fills.every((fill) => fill?.name.startsWith("art-"))).toBe(true)
    // No colour written as a plain attribute, which can't follow the theme.
    expect(paths.some((tag) => /\sfill="/.test(tag))).toBe(false)
  })

  it("only uses colours the stylesheet sets in both themes", () => {
    for (const fill of fills) {
      expect
        .soft(lightValues.has(fill!.name), `light --${fill!.name}`)
        .toBe(true)
      expect.soft(darkValues.has(fill!.name), `dark --${fill!.name}`).toBe(true)
    }
  })

  it("falls back to the light colours when opened on its own", () => {
    // Outside the app (a file browser, Figma) there are no custom
    // properties, so each path shows its fallback: the light palette.
    for (const fill of fills) {
      expect.soft(fill!.fallback, fill!.name).toBe(lightValues.get(fill!.name))
    }
  })

  it("stays under 150 KB", () => {
    expect(statSync(svgPath).size).toBeLessThan(150 * 1024)
  })
})
