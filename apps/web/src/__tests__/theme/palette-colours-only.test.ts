import { readdirSync, readFileSync } from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"

/**
 * Screens must take their colours from the palette (classes such as
 * `bg-background`, `text-primary`), so that light and dark mode both follow
 * Figma. A colour written directly into a screen, such as `bg-[#162456]` or
 * `text-blue-950`, stays the same in both modes and drifts from the palette.
 *
 * This test reads the source files instead of rendering them, so it runs in
 * milliseconds and points at the exact line to change.
 */

// This file lives in src/__tests__/theme/, so `src` is two folders up.
const sourceFolder = path.resolve(__dirname, "../..")

// Every component file, leaving out tests themselves.
const componentFiles = readdirSync(sourceFolder, { recursive: true })
  .map(String)
  .filter((file) => file.endsWith(".tsx") && !file.includes("__tests__"))

// A hex colour inside a class (`bg-[#162456]`) or a string (`"#162456"`).
const hexColour = /(?:\[|["'`\s(])#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})\b/i
// A raw rgb()/rgba() colour, for example inside a custom shadow.
const rgbColour = /\brgba?\(\s*\d/
// One of Tailwind's built-in colours, such as `text-blue-950` or `bg-white/10`.
const tailwindColour =
  /\b(?:text|bg|border(?:-[trblxy])?|from|via|to|fill|stroke|ring|ring-offset|outline|decoration|divide|caret|accent|shadow)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|white|black)(?:-\d{2,3})?\b/

type FixedColour = { where: string; code: string }

function findFixedColours(): FixedColour[] {
  const found: FixedColour[] = []
  for (const file of componentFiles) {
    const lines = readFileSync(path.join(sourceFolder, file), "utf8").split(
      "\n"
    )
    lines.forEach((line, index) => {
      if (/^\s*(\/\/|\*|\/\*)/.test(line)) return // comments may mention colours
      if (
        hexColour.test(line) ||
        rgbColour.test(line) ||
        tailwindColour.test(line)
      ) {
        found.push({
          where: `src/${file}:${index + 1}`,
          code: line.trim().slice(0, 120),
        })
      }
    })
  }
  return found
}

describe("screen colours", () => {
  it("finds component files to check", () => {
    expect(componentFiles.length).toBeGreaterThan(20)
  })

  it("come only from the palette, never written directly", () => {
    expect(findFixedColours()).toEqual([])
  })
})
