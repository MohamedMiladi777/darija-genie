import { and, eq } from "drizzle-orm"

import { getDb } from "@/db"
import { quizContentBatches, quizListeningQuestions } from "@/db/schema"
import { requireContentEditor } from "@/lib/content-editor-auth"

export const runtime = "nodejs"

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ batchId: string }> }
): Promise<Response> {
  const editor = await requireContentEditor()
  if (!editor.ok) return editor.response

  const { batchId } = await params
  if (!UUID_PATTERN.test(batchId)) {
    return Response.json({ error: "Batch not found." }, { status: 404 })
  }

  const db = getDb()
  try {
    const revisionBatchId = crypto.randomUUID()
    const result = await db.transaction(async (transaction) => {
      const [source] = await transaction
        .select()
        .from(quizContentBatches)
        .where(
          and(
            eq(quizContentBatches.id, batchId),
            eq(quizContentBatches.createdByEmail, editor.email)
          )
        )
        .for("update")
      if (!source) return { error: "not-found" as const }
      if (source.status !== "published") {
        return { error: "not-published" as const }
      }

      const [existingRevision] = await transaction
        .select({ id: quizContentBatches.id })
        .from(quizContentBatches)
        .where(
          and(
            eq(quizContentBatches.replacesBatchId, source.id),
            eq(quizContentBatches.status, "draft")
          )
        )
        .limit(1)
      if (existingRevision) {
        return { batchId: existingRevision.id, resumed: true }
      }

      const questions = await transaction
        .select()
        .from(quizListeningQuestions)
        .where(eq(quizListeningQuestions.batchId, source.id))
      if (questions.length === 0) {
        return { error: "empty" as const }
      }

      await transaction.insert(quizContentBatches).values({
        id: revisionBatchId,
        workbookName: `Correction - ${source.workbookName}`.slice(0, 180),
        createdByEmail: editor.email,
        replacesBatchId: source.id,
        status: "draft",
      })
      await transaction.insert(quizListeningQuestions).values(
        questions.map((question) => ({
          batchId: revisionBatchId,
          scenarioSlug: question.scenarioSlug,
          questionKey: question.questionKey,
          prompt: question.prompt,
          correctAnswer: question.correctAnswer,
          acceptedAnswers: question.acceptedAnswers,
          audioFilename: question.audioFilename,
          audioAssetId: question.audioAssetId,
          sortOrder: question.sortOrder,
        }))
      )

      return { batchId: revisionBatchId, resumed: false }
    })

    if ("error" in result) {
      if (result.error === "not-found") {
        return Response.json({ error: "Batch not found." }, { status: 404 })
      }
      if (result.error === "not-published") {
        return Response.json(
          { error: "Only a published batch can be edited as a draft." },
          { status: 409 }
        )
      }
      return Response.json(
        { error: "This batch has no questions to revise." },
        { status: 409 }
      )
    }

    return Response.json(result, { status: result.resumed ? 200 : 201 })
  } catch {
    const [existingRevision] = await db
      .select({ id: quizContentBatches.id })
      .from(quizContentBatches)
      .where(
        and(
          eq(quizContentBatches.replacesBatchId, batchId),
          eq(quizContentBatches.status, "draft"),
          eq(quizContentBatches.createdByEmail, editor.email)
        )
      )
      .limit(1)
    if (existingRevision) {
      return Response.json(
        { batchId: existingRevision.id, resumed: true },
        { status: 200 }
      )
    }
    return Response.json(
      { error: "A draft revision could not be created." },
      { status: 500 }
    )
  }
}
