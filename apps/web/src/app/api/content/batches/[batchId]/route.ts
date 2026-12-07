import { and, eq } from "drizzle-orm"

import { getDb } from "@/db"
import { quizContentBatches, quizListeningQuestions } from "@/db/schema"
import { requireContentEditor } from "@/lib/content-editor-auth"
import { getQuizContentBatch } from "@/lib/quiz-content.server"

export const runtime = "nodejs"

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

type RouteContext = { params: Promise<{ batchId: string }> }

export async function GET(
  _request: Request,
  { params }: RouteContext
): Promise<Response> {
  const editor = await requireContentEditor()
  if (!editor.ok) return editor.response
  const { batchId } = await params
  if (!UUID_PATTERN.test(batchId)) {
    return Response.json({ error: "Batch not found." }, { status: 404 })
  }

  try {
    const batch = await getQuizContentBatch(batchId)
    if (!batch || batch.createdByEmail.toLowerCase() !== editor.email) {
      return Response.json({ error: "Batch not found." }, { status: 404 })
    }
    return Response.json({ batch })
  } catch {
    return Response.json(
      { error: "The batch could not be loaded." },
      { status: 503 }
    )
  }
}

export async function PATCH(
  request: Request,
  { params }: RouteContext
): Promise<Response> {
  const editor = await requireContentEditor()
  if (!editor.ok) return editor.response
  const { batchId } = await params
  if (!UUID_PATTERN.test(batchId)) {
    return Response.json({ error: "Batch not found." }, { status: 404 })
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return Response.json(
      { error: "Request body must be valid JSON." },
      { status: 400 }
    )
  }
  if (!body || typeof body !== "object" || !("action" in body)) {
    return Response.json(
      { error: "Choose publish or unpublish." },
      { status: 400 }
    )
  }
  const action = body.action
  if (action !== "publish" && action !== "unpublish") {
    return Response.json(
      { error: "Choose publish or unpublish." },
      { status: 400 }
    )
  }

  const db = getDb()
  const [batch] = await db
    .select()
    .from(quizContentBatches)
    .where(
      and(
        eq(quizContentBatches.id, batchId),
        eq(quizContentBatches.createdByEmail, editor.email)
      )
    )
    .limit(1)
  if (!batch)
    return Response.json({ error: "Batch not found." }, { status: 404 })

  if (action === "publish") {
    const questions = await db
      .select({
        id: quizListeningQuestions.id,
        audioAssetId: quizListeningQuestions.audioAssetId,
      })
      .from(quizListeningQuestions)
      .where(eq(quizListeningQuestions.batchId, batchId))
    if (questions.length === 0) {
      return Response.json(
        { error: "This batch has no questions." },
        { status: 409 }
      )
    }
    const missingAudio = questions.filter((question) => !question.audioAssetId)
    if (missingAudio.length > 0) {
      return Response.json(
        {
          error: `Attach audio to all questions before publishing (${missingAudio.length} remaining).`,
        },
        { status: 409 }
      )
    }
    await db
      .update(quizContentBatches)
      .set({ status: "published", publishedAt: new Date() })
      .where(eq(quizContentBatches.id, batchId))
    return Response.json({ status: "published" })
  }

  await db
    .update(quizContentBatches)
    .set({ status: "unpublished" })
    .where(eq(quizContentBatches.id, batchId))
  return Response.json({ status: "unpublished" })
}
