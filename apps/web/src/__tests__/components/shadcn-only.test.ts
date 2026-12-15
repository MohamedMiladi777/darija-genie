import { readdirSync, readFileSync } from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"

// Screens must build their controls from shadcn/ui (packages/ui) and take
// their icons from src/components/icons.tsx, so every button, field and icon
// looks and behaves the same. Like palette-colours-only.test.ts, this reads
// the source files, so it is fast and names the line to change.

// This file lives in src/__tests__/components/, so `src` is two folders up.
const sourceFolder = path.resolve(__dirname, "../..")
const iconsFile = path.join("components", "icons.tsx")

const componentFiles = readdirSync(sourceFolder, { recursive: true })
  .map(String)
  .filter((file) => file.endsWith(".tsx") && !file.includes("__tests__"))

/** Every line matching a pattern, as "src/file.tsx:line code". */
function linesMatching(pattern: RegExp, files = componentFiles): string[] {
  return files.flatMap((file) =>
    readFileSync(path.join(sourceFolder, file), "utf8")
      .split("\n")
      .flatMap((line, index) =>
        // Comments may mention an element by name.
        pattern.test(line) && !/^\s*(\/\/|\*|\/\*|\{\/\*)/.test(line)
          ? [`src/${file}:${index + 1} ${line.trim().slice(0, 100)}`]
          : []
      )
  )
}

describe("controls", () => {
  it("come from shadcn/ui, never written by hand", () => {
    expect(
      linesMatching(/<(button|input|textarea|select|label|dialog|table|hr)\b/)
    ).toEqual([])
  })

  it("use shadcn's progress bar, skeleton and alert", () => {
    expect(
      linesMatching(/role="(progressbar|alert)"|\banimate-pulse\b/)
    ).toEqual([])
  })
})

describe("icons", () => {
  it("are never loaded as image files, which can't follow the theme", () => {
    // SVG files that are pictures rather than icons.
    const pictures = /(lamp|logo-mark|[a-z-]+-artwork)\.svg/
    expect(
      linesMatching(/["'`][^"'`]*\.svg["'`]/).filter(
        (line) => !pictures.test(line)
      )
    ).toEqual([])
  })

  it("reach screens through icons.tsx, so they share one stroke and size", () => {
    expect(
      linesMatching(
        /from "(@hugeicons\/|lucide-react|react-icons)/,
        componentFiles.filter((file) => file !== iconsFile)
      )
    ).toEqual([])
  })
})
