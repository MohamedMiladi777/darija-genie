// Checks the SVG files in public/assets/images/ as text, without a browser, so
// a broken colour name or a leftover background fails here in milliseconds.

import { readdirSync, readFileSync, statSync } from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"

import { fontSizeArtwork } from "@/app/(onboarding)/_components/font-size-artwork"
import { interactionArtwork } from "@/app/(onboarding)/_components/interaction-artwork"
import { readyArtwork } from "@/app/(onboarding)/_components/ready-artwork"
import { scriptArtwork } from "@/app/(onboarding)/_components/script-artwork"

// Add each new picture to one of these. The first test fails if one is
// forgotten.
// Drawn in the palette's colours, so each theme recolours them.
const recolouredArtworks = [fontSizeArtwork, scriptArtwork]
// Full-colour paintings, which keep their own colours in both themes.
const paintings = [interactionArtwork, readyArtwork]
const artworks = [...recolouredArtworks, ...paintings]

// This file lives in src/app/(onboarding)/_components/__tests__/, so the app
// is five folders up.
const appFolder = path.resolve(__dirname, "../../../../..")
const css = readFileSync(
  path.join(appFolder, "../../packages/ui/src/styles/globals.css"),
  "utf8"
)

/** An artwork's file, as text. */
function readArtwork(src: string): string {
  return readFileSync(path.join(appFolder, "public", src), "utf8")
}

/** Every `<path …>` tag in a file. */
function pathsIn(svg: string): string[] {
  return [...svg.matchAll(/<path\b[^>]*>/g)].map(([tag]) => tag)
}

/** An artwork file's size in kilobytes. */
function kilobytes(src: string): number {
  return statSync(path.join(appFolder, "public", src)).size / 1024
}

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

it("checks every artwork file in the images folder", () => {
  const files = readdirSync(path.join(appFolder, "public/assets/images"))
    .filter((file) => file.endsWith("-artwork.svg"))
    .map((file) => `/assets/images/${file}`)

  expect(artworks.map((artwork) => artwork.src).sort()).toEqual(files.sort())
})

// describe.each runs the same checks once per artwork, named after it.
describe.each(artworks)("$name artwork file", (artwork) => {
  const svg = readArtwork(artwork.src)

  it("has a group with id=artwork for <use> to draw", () => {
    expect(svg).toMatch(/<g id="artwork">/)
  })

  it("matches the viewBox the component is given", () => {
    expect(svg).toContain(`viewBox="${artwork.viewBox}"`)
  })

  it("leaves its size to the page (no width or height)", () => {
    const root = /<svg\b[^>]*>/.exec(svg)![0]
    expect(root).not.toMatch(/\s(width|height)=/)
  })

  it("draws no background, so the page shows through", () => {
    // A rectangle, or the tracer's full-canvas path ("M0 0h…v…H0z").
    expect(svg).not.toMatch(/<rect\b/)
    expect(svg).not.toMatch(/d="M0 0h\d+v\d+H0z"/)
  })

  it("draws something", () => {
    expect(pathsIn(svg).length).toBeGreaterThan(0)
  })
})

describe.each(recolouredArtworks)("$name recoloured artwork", (artwork) => {
  // Every path's colour, as written: style="fill:var(--name,#fallback)".
  const paths = pathsIn(readArtwork(artwork.src))
  const fills = paths.map((tag) => {
    const match = /style="fill:var\(--([\w-]+),(#[0-9a-f]{6})\)"/i.exec(tag)
    return match ? { name: match[1]!, fallback: match[2]!.toLowerCase() } : null
  })

  it("colours every path with a custom property", () => {
    expect(fills.every(Boolean)).toBe(true)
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
    expect(kilobytes(artwork.src)).toBeLessThan(150)
  })
})

describe.each(paintings)("$name painting", (painting) => {
  const paths = pathsIn(readArtwork(painting.src))

  it("paints every path in a solid colour of its own", () => {
    for (const tag of paths) {
      expect.soft(tag).toMatch(/ fill="#(?:[0-9a-f]{3}|[0-9a-f]{6})"/)
    }
  })

  it("has no see-through paint, which the dark page would show through", () => {
    expect(paths.filter((tag) => /opacity/.test(tag))).toEqual([])
  })

  it("stays under 800 KB", () => {
    // Paintings need far more shapes than flat artwork. Browsers download
    // them compressed, at about a third of this.
    expect(kilobytes(painting.src)).toBeLessThan(800)
  })
})
