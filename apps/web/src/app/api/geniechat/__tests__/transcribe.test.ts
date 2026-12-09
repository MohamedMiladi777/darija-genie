import { describe, it, expect, vi, beforeEach } from "vitest"

vi.stubEnv("VOCHAI_API_KEY", "test-vochai-key")
vi.stubEnv("VOCHAI_BASE_URL", "https://vochai.test/api/v1")

const { POST } = await import("@/app/api/geniechat/transcribe/route")

describe("POST /api/geniechat/transcribe", () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it("returns 400 for non-multipart request body", async () => {
    const request = new Request("http://localhost/api/geniechat/transcribe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bad: true }),
    })
    const response = await POST(request)
    const json = await response.json()

    expect(response.status).toBe(400)
    expect(json.error).toContain("multipart form data")
  })

  it("returns 400 for request with no body", async () => {
    const request = new Request("http://localhost/api/geniechat/transcribe", {
      method: "POST",
      headers: { "Content-Type": "text/plain" },
    })
    const response = await POST(request)
    const json = await response.json()

    expect(response.status).toBe(400)
    expect(json.error).toContain("multipart form data")
  })

  it("returns transcript when Vochai upload and transcribe succeed", async () => {
    const mockFetch = vi
      .fn<typeof globalThis.fetch>()
      .mockResolvedValueOnce(
        Response.json({ audio_uri: "vochai://test-audio-uri" })
      )
      .mockResolvedValueOnce(
        Response.json({
          transcript: "سلام عليكم",
          duration_seconds: 2.5,
          processing_time: 0.8,
        })
      )
    vi.stubGlobal("fetch", mockFetch)

    const formData = new FormData()
    formData.append(
      "file",
      new Blob(["fake-audio-data"], { type: "audio/webm" }),
      "recording.webm"
    )

    const request = new Request("http://localhost/api/geniechat/transcribe", {
      method: "POST",
      body: formData,
    })

    const response = await POST(request)
    const json = await response.json()

    expect(response.status).toBe(200)
    expect(json.audioUri).toBe("vochai://test-audio-uri")
    expect(json.transcript).toBe("سلام عليكم")
    expect(json.durationSeconds).toBe(2.5)
    expect(json.processingTime).toBe(0.8)

    expect(mockFetch).toHaveBeenCalledTimes(2)
    const [uploadUrl, uploadInit] = mockFetch.mock.calls[0]!
    expect(uploadUrl).toBe("https://vochai.test/api/v1/upload")
    expect(uploadInit?.headers).toHaveProperty(
      "Authorization",
      "Bearer test-vochai-key"
    )
    const [transcribeUrl] = mockFetch.mock.calls[1]!
    expect(transcribeUrl).toBe("https://vochai.test/api/v1/transcribe")
  })

  it("returns 502 when Vochai upload fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn<typeof globalThis.fetch>().mockResolvedValue(
        Response.json(
          { message: "File too large" },
          { status: 413 }
        )
      )
    )

    const formData = new FormData()
    formData.append(
      "file",
      new Blob(["fake-audio"], { type: "audio/webm" }),
      "recording.webm"
    )

    const request = new Request("http://localhost/api/geniechat/transcribe", {
      method: "POST",
      body: formData,
    })

    const response = await POST(request)
    const json = await response.json()

    expect(response.status).toBe(502)
    expect(json.error).toBe("File too large")
  })

  it("returns 504 when Vochai times out", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn<typeof globalThis.fetch>().mockRejectedValue(
        Object.assign(new Error("The operation was aborted"), {
          name: "TimeoutError",
        })
      )
    )

    const formData = new FormData()
    formData.append(
      "file",
      new Blob(["fake-audio"], { type: "audio/webm" }),
      "recording.webm"
    )

    const request = new Request("http://localhost/api/geniechat/transcribe", {
      method: "POST",
      body: formData,
    })

    const response = await POST(request)
    const json = await response.json()

    expect(response.status).toBe(504)
    expect(json.error).toBe("Vochai took too long to respond.")
  })
})
