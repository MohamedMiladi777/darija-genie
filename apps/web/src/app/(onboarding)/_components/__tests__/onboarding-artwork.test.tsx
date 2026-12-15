import { render } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import {
  OnboardingArtwork,
  type Artwork,
} from "@/app/(onboarding)/_components/onboarding-artwork"

// A made-up artwork, so these tests cover the component rather than one file.
const example: Artwork = {
  name: "example",
  src: "/assets/images/example.svg",
  viewBox: "0 0 300 600",
}

function renderArtwork(className?: string) {
  const { container } = render(
    <OnboardingArtwork artwork={example} className={className} />
  )
  return container.querySelector("svg")!
}

describe("OnboardingArtwork", () => {
  it("draws the artwork file's #artwork group with <use>", () => {
    const use = renderArtwork().querySelector("use")

    expect(use).toHaveAttribute("href", "/assets/images/example.svg#artwork")
  })

  it("uses the file's own coordinate system", () => {
    expect(renderArtwork()).toHaveAttribute("viewBox", "0 0 300 600")
  })

  it("reserves the picture's shape before the file arrives", () => {
    // width / height from the viewBox, so the box is sized before loading.
    expect(renderArtwork().style.aspectRatio).toBe("300 / 600")
  })

  it("is hidden from screen readers and keyboard focus", () => {
    const svg = renderArtwork()

    expect(svg).toHaveAttribute("aria-hidden", "true")
    expect(svg).toHaveAttribute("focusable", "false")
  })

  it("names the artwork so tests and styles can find it", () => {
    expect(renderArtwork()).toHaveAttribute("data-artwork", "example")
  })

  it("passes sizing classes through", () => {
    expect(renderArtwork("h-40 w-auto")).toHaveClass("h-40", "w-auto")
  })
})
