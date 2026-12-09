import { and, eq } from "drizzle-orm"

import { getDb } from "@/db"
import { quizContentBatches, quizListeningQuestions } from "@/db/schema"
import { requireContentEditor } from "@/lib/content-editor-auth"
import { getQuizContentBatch } from "@/lib/quiz-content.server"
import { deleteUnreferencedAudioAssets } from "@/lib/quiz-audio-cleanup.server"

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

  if (action === "unpublish" && batch.status === "replaced") {
    return Response.json(
      { error: "This version has already been replaced." },
      { status: 409 }
    )
  }

  if (action === "publish") {
    const publishResult = await db.transaction(async (transaction) => {
      const [currentBatch] = await transaction
        .select()
        .from(quizContentBatches)
        .where(
          and(
            eq(quizContentBatches.id, batchId),
            eq(quizContentBatches.createdByEmail, editor.email)
          )
        )
        .for("update")
      if (!currentBatch) return "not-found" as const
      if (currentBatch.status === "published")
        return "already-published" as const
      if (currentBatch.status === "replaced") return "superseded" as const

      const questions = await transaction
        .select({
          id: quizListeningQuestions.id,
          audioAssetId: quizListeningQuestions.audioAssetId,
        })
        .from(quizListeningQuestions)
        .where(eq(quizListeningQuestions.batchId, batchId))
      if (questions.length === 0) return "empty" as const
      const missingAudio = questions.filter(
        (question) => !question.audioAssetId
      )
      if (missingAudio.length > 0) {
        return { missingAudio: missingAudio.length } as const
      }

      if (currentBatch.replacesBatchId) {
        const [replacedBatch] = await transaction
          .select()
          .from(quizContentBatches)
          .where(
            and(
              eq(quizContentBatches.id, currentBatch.replacesBatchId),
              eq(quizContentBatches.createdByEmail, editor.email)
            )
          )
          .for("update")
        if (!replacedBatch || replacedBatch.status === "draft") {
          return "revision-source-missing" as const
        }
        await transaction
          .update(quizContentBatches)
          .set({ status: "replaced" })
          .where(eq(quizContentBatches.id, replacedBatch.id))
      }

      await transaction
        .update(quizContentBatches)
        .set({ status: "published", publishedAt: new Date() })
        .where(eq(quizContentBatches.id, batchId))
      return "published" as const
    })
    if (publishResult === "not-found") {
      return Response.json({ error: "Batch not found." }, { status: 404 })
    }
    if (publishResult === "already-published") {
      return Response.json(
        { error: "This batch is already published." },
        { status: 409 }
      )
    }
    if (publishResult === "empty") {
      return Response.json(
        { error: "This batch has no questions." },
        { status: 409 }
      )
    }
    if (typeof publishResult === "object") {
      return Response.json(
        {
          error: `Attach audio to all questions before publishing (${publishResult.missingAudio} remaining).`,
        },
        { status: 409 }
      )
    }
    if (publishResult === "superseded") {
      return Response.json(
        {
          error:
            "This version has been replaced. Use the latest batch instead.",
        },
        { status: 409 }
      )
    }
    if (publishResult === "revision-source-missing") {
      return Response.json(
        {
          error:
            "The published version this draft was based on is no longer available.",
        },
        { status: 409 }
      )
    }
    return Response.json({ status: "published" })
  }

  const unpublishResult = await db.transaction(async (transaction) => {
    const [currentBatch] = await transaction
      .select({ id: quizContentBatches.id, status: quizContentBatches.status })
      .from(quizContentBatches)
      .where(
        and(
          eq(quizContentBatches.id, batchId),
          eq(quizContentBatches.createdByEmail, editor.email)
        )
      )
      .for("update")
    if (!currentBatch) return "not-found" as const
    if (currentBatch.status === "replaced") return "replaced" as const
    await transaction
      .update(quizContentBatches)
      .set({ status: "unpublished" })
      .where(eq(quizContentBatches.id, batchId))
    return "unpublished" as const
  })
  if (unpublishResult === "not-found") {
    return Response.json({ error: "Batch not found." }, { status: 404 })
  }
  if (unpublishResult === "replaced") {
    return Response.json(
      { error: "This version has already been replaced." },
      { status: 409 }
    )
  }
  return Response.json({ status: "unpublished" })
}

export async function DELETE(
  _request: Request,
  { params }: RouteContext
): Promise<Response> {
  const editor = await requireContentEditor()
  if (!editor.ok) return editor.response
  const { batchId } = await params
  if (!UUID_PATTERN.test(batchId)) {
    return Response.json({ error: "Batch not found." }, { status: 404 })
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
    if (!batch) return { error: "not-found" as const }
    if (batch.status === "published") return { error: "published" as const }

    const questions = await transaction
      .select({ audioAssetId: quizListeningQuestions.audioAssetId })
      .from(quizListeningQuestions)
      .where(eq(quizListeningQuestions.batchId, batchId))
    await transaction
      .delete(quizContentBatches)
      .where(eq(quizContentBatches.id, batchId))
    return {
      audioAssetIds: questions.flatMap((question) =>
        question.audioAssetId ? [question.audioAssetId] : []
      ),
    }
  })

  if ("error" in result) {
    if (result.error === "published") {
      return Response.json(
        { error: "Unpublish this batch before deleting it." },
        { status: 409 }
      )
    }
    return Response.json({ error: "Batch not found." }, { status: 404 })
  }

  await deleteUnreferencedAudioAssets(result.audioAssetIds)
  return Response.json({ deleted: true })
}
