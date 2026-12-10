import { describe, it, expect, vi, beforeEach, type Mock } from "vitest"

vi.stubEnv("GENIECHAT_PROVIDER", "openai")
vi.stubEnv("OPENAI_API_KEY", "test-key-123")

vi.mock("@/app/api/geniechat/_lib/value-bank", () => ({
  loadValueBankPrompt: vi.fn().mockResolvedValue(null),
}))
vi.mock("@/app/api/geniechat/_lib/geniechat-system-prompt", () => ({
  GENIECHAT_SYSTEM_PROMPT: "Test system prompt",
}))

const { POST, GET } = await import("@/app/api/geniechat/route")

function makeRequest(body: unknown): Request {
  return new Request("http://localhost/api/geniechat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  })
}

describe("GET /api/geniechat", () => {
  it("returns 200 with provider config info", async () => {
    const response = GET()
    const json = await response.json()

    expect(response.status).toBe(200)
    expect(json).toMatchObject({
      ok: true,
      provider: "openai",
      configured: true,
      model: expect.any(String),
      message: "GenieChat API is configured.",
    })
  })
})

describe("POST /api/geniechat", () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it("returns 400 for missing body", async () => {
    const request = new Request("http://localhost/api/geniechat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "not json at all {{{",
    })
    const response = await POST(request)
    const json = await response.json()

    expect(response.status).toBe(400)
    expect(json.error).toBe("Request body must be valid JSON.")
  })

  it("returns 400 for invalid history format", async () => {
    const response = await POST(makeRequest({ history: "bad" }))
    const json = await response.json()

    expect(response.status).toBe(400)
    expect(json.error).toBe("Invalid conversation history.")
  })

  it("returns 400 for consecutive same-role history entries", async () => {
    const response = await POST(
      makeRequest({
        scenario: "restaurant",
        history: [
          { user: { utterance: "مرحبا" } },
          { user: { utterance: "كيف حالك" } },
        ],
      })
    )
    const json = await response.json()

    expect(response.status).toBe(400)
    expect(json.error).toBe("Invalid conversation history.")
  })

  it("returns 400 for history entries with wrong shape", async () => {
    const response = await POST(
      makeRequest({
        history: [{ badKey: "nope" }],
      })
    )
    const json = await response.json()

    expect(response.status).toBe(400)
    expect(json.error).toBe("Invalid conversation history.")
  })

  it("returns 400 for history exceeding MAX_HISTORY_ENTRIES", async () => {
    const history = Array.from({ length: 122 }, (_, i) =>
      i % 2 === 0
        ? { user: { utterance: "سلام" } }
        : { assistant: { utterance: "أهلاً", slots: {} } }
    )
    const response = await POST(makeRequest({ history }))
    const json = await response.json()

    expect(response.status).toBe(400)
    expect(json.error).toBe("Invalid conversation history.")
  })

  it("returns parsed reply for valid request with empty history", async () => {
    const mockFetch = vi.fn<typeof globalThis.fetch>().mockResolvedValue(
      Response.json({
        choices: [
          {
            message: {
              content: [
                'ASSISTANT: مرحبا بيك!',
                'ENGLISH_TRANSLATION: Welcome!',
                'SLOT_STATE_JSON: {"greeting":"مرحبا"}',
              ].join("\n"),
            },
          },
        ],
      })
    )
    vi.stubGlobal("fetch", mockFetch)

    const response = await POST(
      makeRequest({ scenario: "restaurant", history: [] })
    )
    const json = await response.json()

    expect(response.status).toBe(200)
    expect(json.assistant).toBe("مرحبا بيك!")
    expect(json.translation).toBe("Welcome!")
    expect(json.slots).toBeDefined()
    expect(json.slots.greeting).toBe("مرحبا")

    expect(mockFetch).toHaveBeenCalledOnce()
    const [url, init] = mockFetch.mock.calls[0]!
    expect(url).toContain("/chat/completions")
    expect(init?.headers).toHaveProperty("Authorization", "Bearer test-key-123")
  })

  it("returns 502 when provider returns an error", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn<typeof globalThis.fetch>().mockResolvedValue(
        Response.json(
          { error: { message: "Rate limited" } },
          { status: 429 }
        )
      )
    )

    const response = await POST(
      makeRequest({ scenario: "restaurant", history: [] })
    )
    const json = await response.json()

    expect(response.status).toBe(503)
    expect(json.error).toBe("Rate limited")
  })

  it("returns 504 when provider times out", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn<typeof globalThis.fetch>().mockRejectedValue(
        Object.assign(new Error("The operation was aborted"), {
          name: "TimeoutError",
        })
      )
    )

    const response = await POST(
      makeRequest({ scenario: "restaurant", history: [] })
    )
    const json = await response.json()

    expect(response.status).toBe(504)
    expect(json.error).toContain("too long")
  })
})
