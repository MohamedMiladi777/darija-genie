import { describe, it, expect, vi, beforeEach, type Mock } from "vitest"

vi.mock("server-only", () => ({}))

vi.mock("@/lib/content-editor-auth", () => ({
  requireContentEditor: vi.fn(),
}))
vi.mock("@/lib/quiz-content.server", () => ({
  listQuizContentBatches: vi.fn(),
}))

import { GET } from "@/app/api/content/batches/route"
import { requireContentEditor } from "@/lib/content-editor-auth"
import { listQuizContentBatches } from "@/lib/quiz-content.server"

const mockRequireContentEditor = requireContentEditor as Mock
const mockListQuizContentBatches = listQuizContentBatches as Mock

describe("GET /api/content/batches", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("returns 401 when not authenticated", async () => {
    mockRequireContentEditor.mockResolvedValue({
      ok: false,
      response: Response.json(
        { error: "Sign in with your editor email to continue." },
        { status: 401 }
      ),
    })

    const response = await GET()
    const json = await response.json()

    expect(response.status).toBe(401)
    expect(json.error).toBe("Sign in with your editor email to continue.")
    expect(mockListQuizContentBatches).not.toHaveBeenCalled()
  })

  it("returns 403 when email not in allowlist", async () => {
    mockRequireContentEditor.mockResolvedValue({
      ok: false,
      response: Response.json(
        {
          error:
            "This email does not have Content Studio access. Contact the site owner.",
        },
        { status: 403 }
      ),
    })

    const response = await GET()
    const json = await response.json()

    expect(response.status).toBe(403)
    expect(json.error).toContain("does not have Content Studio access")
    expect(mockListQuizContentBatches).not.toHaveBeenCalled()
  })

  it("returns 200 with batches array when authenticated", async () => {
    const fakeBatches = [
      {
        id: "batch-1",
        workbookName: "Basics",
        createdByEmail: "editor@test.com",
        status: "published",
        createdAt: "2026-01-01T00:00:00Z",
        questionCount: 5,
      },
    ]
    mockRequireContentEditor.mockResolvedValue({
      ok: true,
      email: "editor@test.com",
    })
    mockListQuizContentBatches.mockResolvedValue(fakeBatches)

    const response = await GET()
    const json = await response.json()

    expect(response.status).toBe(200)
    expect(json.batches).toEqual(fakeBatches)
    expect(mockListQuizContentBatches).toHaveBeenCalledOnce()
  })

  it("returns 503 when listQuizContentBatches throws", async () => {
    mockRequireContentEditor.mockResolvedValue({
      ok: true,
      email: "editor@test.com",
    })
    mockListQuizContentBatches.mockRejectedValue(
      new Error("Connection refused")
    )

    const response = await GET()
    const json = await response.json()

    expect(response.status).toBe(503)
    expect(json.error).toContain("Content storage is not ready")
  })
})
