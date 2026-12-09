import { describe, it, expect } from "vitest"

import {
  getScenarioFamily,
  getScenarioTitle,
  getPreviewProgressKey,
} from "@/lib/scenario-learning-content"

describe("getScenarioFamily", () => {
  it('returns "restaurant" for restaurant scenarios', () => {
    expect(getScenarioFamily("restaurant-1")).toBe("restaurant")
    expect(getScenarioFamily("restaurant-2")).toBe("restaurant")
  })

  it('returns "shopping" for shopping scenarios', () => {
    expect(getScenarioFamily("shopping-1")).toBe("shopping")
    expect(getScenarioFamily("shopping-2")).toBe("shopping")
  })

  it('defaults to "restaurant" for unknown prefixes', () => {
    expect(getScenarioFamily("unknown-1")).toBe("restaurant")
  })
})

describe("getScenarioTitle", () => {
  it('returns "Restaurant" for restaurant scenarios', () => {
    expect(getScenarioTitle("restaurant-1")).toBe("Restaurant")
    expect(getScenarioTitle("restaurant-2")).toBe("Restaurant")
  })

  it('returns "Shopping" for shopping scenarios', () => {
    expect(getScenarioTitle("shopping-1")).toBe("Shopping")
    expect(getScenarioTitle("shopping-2")).toBe("Shopping")
  })
})

describe("getPreviewProgressKey", () => {
  it("returns a localStorage key containing the scenario ID", () => {
    expect(getPreviewProgressKey("restaurant-1")).toBe(
      "darija-genie:preview-complete:restaurant-1"
    )
    expect(getPreviewProgressKey("shopping-2")).toBe(
      "darija-genie:preview-complete:shopping-2"
    )
  })
})
