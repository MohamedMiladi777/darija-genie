import { describe, it, expect } from "vitest"

import { formatValueBankPrompt } from "@/app/api/geniechat/_lib/value-bank"

type Pool = {
  id: string
  scenarioSlug: string
  key: string
  slot: string
  label: string
  sortOrder: number
  createdAt: Date
}

type Item = {
  id: string
  poolId: string
  itemKey: string
  category: string | null
  kind: "vocab" | "instruction" | "intent"
  canonical: string
  forms: string[]
  english: string | null
  transliteration: string | null
  sortOrder: number
  createdAt: Date
}

function makePool(overrides: Partial<Pool> & Pick<Pool, "id" | "slot" | "label">): Pool {
  return {
    scenarioSlug: "restaurant-1",
    key: overrides.slot,
    sortOrder: 0,
    createdAt: new Date("2024-01-01"),
    ...overrides,
  }
}

function makeItem(
  overrides: Partial<Item> & Pick<Item, "id" | "poolId" | "canonical">
): Item {
  return {
    itemKey: overrides.canonical,
    category: null,
    kind: "vocab",
    forms: [overrides.canonical],
    english: null,
    transliteration: null,
    sortOrder: 0,
    createdAt: new Date("2024-01-01"),
    ...overrides,
  }
}

describe("formatValueBankPrompt", () => {
  it("returns empty string for empty pools/items", () => {
    expect(formatValueBankPrompt([], [])).toBe("")
  })

  it("returns empty string when pools have no items", () => {
    const pool = makePool({ id: "p1", slot: "dish", label: "Main Dishes" })
    expect(formatValueBankPrompt([pool], [])).toBe("")
  })

  it("formats a simple pool with label and slot name", () => {
    const pool = makePool({ id: "p1", slot: "dish", label: "Main Dishes" })
    const items = [
      makeItem({ id: "i1", poolId: "p1", canonical: "tajine" }),
    ]

    const result = formatValueBankPrompt([pool], items)
    expect(result).toContain("Main Dishes (dish)")
    expect(result).toContain("tajine")
  })

  it("shows all forms when pool has ≤5 items", () => {
    const pool = makePool({ id: "p1", slot: "dish", label: "Main Dishes" })
    const items = [
      makeItem({
        id: "i1",
        poolId: "p1",
        canonical: "tajine",
        forms: ["tajine", "ttajine", "طاجين"],
      }),
      makeItem({
        id: "i2",
        poolId: "p1",
        canonical: "couscous",
        forms: ["couscous", "كسكس"],
      }),
    ]

    const result = formatValueBankPrompt([pool], items)
    expect(result).toContain("tajine / ttajine / طاجين")
    expect(result).toContain("couscous / كسكس")
  })

  it("shows only canonical when pool has >5 items", () => {
    const pool = makePool({ id: "p1", slot: "dish", label: "Main Dishes" })
    const items = Array.from({ length: 6 }, (_, i) =>
      makeItem({
        id: `i${i}`,
        poolId: "p1",
        canonical: `dish-${i}`,
        forms: [`dish-${i}`, `variant-${i}`],
        sortOrder: i,
      })
    )

    const result = formatValueBankPrompt([pool], items)
    for (let i = 0; i < 6; i++) {
      expect(result).toContain(`dish-${i}`)
      expect(result).not.toContain(`variant-${i}`)
    }
  })

  it("uses special formatting for guest_question slot", () => {
    const pool = makePool({ id: "p1", slot: "guest_question", label: "Questions" })
    const items = [
      makeItem({ id: "i1", poolId: "p1", canonical: "wifi password?" }),
      makeItem({ id: "i2", poolId: "p1", canonical: "closing time?" }),
    ]

    const result = formatValueBankPrompt([pool], items)
    expect(result).toContain("GUEST QUESTIONS")
    expect(result).toContain(
      "Answer these from the facts below. Write the Darija yourself; never invent facts."
    )
    expect(result).toContain("- wifi password?")
    expect(result).toContain("- closing time?")
    expect(result).not.toContain("Questions (guest_question)")
  })

  it("uses special formatting for wait_time slot", () => {
    const pool = makePool({ id: "p1", slot: "wait_time", label: "Wait Times" })
    const items = [
      makeItem({ id: "i1", poolId: "p1", canonical: "15 minutes" }),
    ]

    const result = formatValueBankPrompt([pool], items)
    expect(result).toContain("WAIT TIMES")
    expect(result).toContain(
      "State these in Darija yourself; do not ask about them."
    )
    expect(result).toContain("- 15 minutes")
    expect(result).not.toContain("Wait Times (wait_time)")
  })

  it("includes VALUE BANK header with instructions", () => {
    const pool = makePool({ id: "p1", slot: "dish", label: "Dishes" })
    const items = [
      makeItem({ id: "i1", poolId: "p1", canonical: "tajine" }),
    ]

    const result = formatValueBankPrompt([pool], items)
    expect(result).toContain(
      "VALUE BANK (authoritative, loaded from the restaurant database)"
    )
    expect(result).toContain(
      "When you fill a slot, use ONLY the values below and copy the Darija exactly."
    )
    expect(result).toContain(
      "If the guest asks for something that is not listed, say you do not have it"
    )
  })

  it('normalizes known typos: "ب لاكارط" → "بالاكارط" and "ب ليسپيس" → "باليسپيس"', () => {
    const pool = makePool({ id: "p1", slot: "payment", label: "Payment" })
    const items = [
      makeItem({
        id: "i1",
        poolId: "p1",
        canonical: "ب لاكارط",
        forms: ["ب لاكارط"],
      }),
      makeItem({
        id: "i2",
        poolId: "p1",
        canonical: "ب ليسپيس",
        forms: ["ب ليسپيس"],
      }),
    ]

    const result = formatValueBankPrompt([pool], items)
    expect(result).toContain("بالاكارط")
    expect(result).toContain("باليسپيس")
    expect(result).not.toContain("ب لاكارط")
    expect(result).not.toContain("ب ليسپيس")
  })
})
