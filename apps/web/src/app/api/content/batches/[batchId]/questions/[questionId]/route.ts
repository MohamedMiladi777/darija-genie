import { and, eq } from "drizzle-orm"

import { getDb } from "@/db"
import { quizContentBatches, quizListeningQuestions } from "@/db/schema"
import { requireContentEditor } from "@/lib/content-editor-auth"
import { deleteUnreferencedAudioAssets } from "@/lib/quiz-audio-cleanup.server"

export const runtime = "nodejs"

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

type RouteContext = {
  params: Promise<{ batchId: string; questionId: string }>
}

export async function PATCH(
  request: Request,
  { params }: RouteContext
): Promise<Response> {
  const editor = await requireContentEditor()
  if (!editor.ok) return editor.response

  const { batchId, questionId } = await params
  if (!UUID_PATTERN.test(batchId) || !UUID_PATTERN.test(questionId)) {
    return Response.json({ error: "Question not found." }, { status: 404 })
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return Response.json(
      { error: "The edit request must be valid JSON." },
      { status: 400 }
    )
  }
  if (!body || typeof body !== "object") {
    return Response.json(
      { error: "Enter the question changes." },
      { status: 400 }
    )
  }

  const values = body as Record<string, unknown>
  const prompt = typeof values.prompt === "string" ? values.prompt.trim() : ""
  const correctAnswer =
    typeof values.correctAnswer === "string" ? values.correctAnswer.trim() : ""
  const acceptedAnswers = values.acceptedAnswers
  if (!prompt || prompt.length > 500) {
    return Response.json(
      { error: "The prompt must be between 1 and 500 characters." },
      { status: 422 }
    )
  }
  if (!correctAnswer || correctAnswer.length > 500) {
    return Response.json(
      { error: "The correct answer must be between 1 and 500 characters." },
      { status: 422 }
    )
  }
  if (
    !Array.isArray(acceptedAnswers) ||
    acceptedAnswers.some(
      (answer) => typeof answer !== "string" || answer.trim().length > 500
    )
  ) {
    return Response.json(
      {
        error:
          "Accepted answers must be plain text, up to 500 characters each.",
      },
      { status: 422 }
    )
  }

  const db = getDb()
  const [batch] = await db
    .select({ id: quizContentBatches.id, status: quizContentBatches.status })
    .from(quizContentBatches)
    .where(
      and(
        eq(quizContentBatches.id, batchId),
        eq(quizContentBatches.createdByEmail, editor.email)
      )
    )
    .limit(1)
  if (!batch) {
    return Response.json({ error: "Question not found." }, { status: 404 })
  }
  if (batch.status === "published") {
    return Response.json(
      { error: "Create a draft revision before editing a published batch." },
      { status: 409 }
    )
  }
  if (batch.status === "replaced") {
    return Response.json(
      { error: "This older version has been replaced. Edit the latest batch." },
      { status: 409 }
    )
  }

  const normalizedAnswers = [
    ...new Set(
      acceptedAnswers.map((answer: string) => answer.trim()).filter(Boolean)
    ),
  ]
  const updateResult = await db.transaction(async (transaction) => {
    const [batch] = await transaction
      .select({ id: quizContentBatches.id, status: quizContentBatches.status })
      .from(quizContentBatches)
      .where(
        and(
          eq(quizContentBatches.id, batchId),
          eq(quizContentBatches.createdByEmail, editor.email)
        )
      )
      .for("update")
    if (!batch) return "not-found" as const
    if (batch.status === "published") return "published" as const
    if (batch.status === "replaced") return "replaced" as const

    const [updatedQuestion] = await transaction
      .update(quizListeningQuestions)
      .set({ prompt, correctAnswer, acceptedAnswers: normalizedAnswers })
      .where(
        and(
          eq(quizListeningQuestions.id, questionId),
          eq(quizListeningQuestions.batchId, batchId)
        )
      )
      .returning({ id: quizListeningQuestions.id })
    return updatedQuestion ? "updated" : "not-found"
  })
  if (updateResult === "published") {
    return Response.json(
      { error: "Create a draft revision before editing a published batch." },
      { status: 409 }
    )
  }
  if (updateResult === "replaced") {
    return Response.json(
      { error: "This older version has been replaced. Edit the latest batch." },
      { status: 409 }
    )
  }
  if (updateResult !== "updated") {
    return Response.json({ error: "Question not found." }, { status: 404 })
  }

  return Response.json({ updated: true })
}

export async function DELETE(
  _request: Request,
  { params }: RouteContext
): Promise<Response> {
  const editor = await requireContentEditor()
  if (!editor.ok) return editor.response

  const { batchId, questionId } = await params
  if (!UUID_PATTERN.test(batchId) || !UUID_PATTERN.test(questionId)) {
    return Response.json({ error: "Question not found." }, { status: 404 })
  }

  const db = getDb()
  const result = await db.transaction(async (transaction) => {
    const [batch] = await transaction
      .select({ id: quizContentBatches.id, status: quizContentBatches.status })
      .from(quizContentBatches)
      .where(
        and(
          eq(quizContentBatches.id, batchId),
          eq(quizContentBatches.createdByEmail, editor.email)
        )
      )
      .for("update")
      .limit(1)
    if (!batch) return { error: "not-found" as const }
    if (batch.status === "published") return { error: "published" as const }
    if (batch.status === "replaced") return { error: "replaced" as const }

    const [question] = await transaction
      .select({
        id: quizListeningQuestions.id,
        audioAssetId: quizListeningQuestions.audioAssetId,
      })
      .from(quizListeningQuestions)
      .where(
        and(
          eq(quizListeningQuestions.id, questionId),
          eq(quizListeningQuestions.batchId, batchId)
        )
      )
      .limit(1)
    if (!question) return { error: "not-found" as const }

    await transaction
      .delete(quizListeningQuestions)
      .where(eq(quizListeningQuestions.id, questionId))
    return {
      audioAssetIds: question.audioAssetId ? [question.audioAssetId] : [],
    }
  })

  if ("error" in result) {
    if (result.error === "published") {
      return Response.json(
        {
          error:
            "Create a draft revision before deleting a published question.",
        },
        { status: 409 }
      )
    }
    if (result.error === "replaced") {
      return Response.json(
        {
          error:
            "This older version has been replaced. Delete the batch instead.",
        },
        { status: 409 }
      )
    }
    return Response.json({ error: "Question not found." }, { status: 404 })
  }

  await deleteUnreferencedAudioAssets(result.audioAssetIds)
  return Response.json({ deleted: true })
}
