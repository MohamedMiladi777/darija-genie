import { and, inArray } from "drizzle-orm"

import { getDb } from "@/db"
import { quizContentBatches, quizListeningQuestions } from "@/db/schema"
import { requireContentEditor } from "@/lib/content-editor-auth"
import {
  MAX_WORKBOOK_BYTES,
  parseListeningWorkbook,
} from "@/lib/quiz-workbook.server"

export const runtime = "nodejs"
export const maxDuration = 30

const MAX_REQUEST_BYTES = MAX_WORKBOOK_BYTES + 64 * 1024

export async function POST(request: Request): Promise<Response> {
  const editor = await requireContentEditor()
  if (!editor.ok) return editor.response

  const contentLength = Number(request.headers.get("content-length") ?? 0)
  if (contentLength > MAX_REQUEST_BYTES) {
    return Response.json(
      { error: "The workbook request must be 1 MB or smaller." },
      { status: 413 }
    )
  }

  let formData: FormData
  try {
    formData = await request.formData()
  } catch {
    return Response.json(
      { error: "Upload a valid .xlsx workbook." },
      { status: 400 }
    )
  }

  const workbook = formData.get("workbook")
  if (!(workbook instanceof File) || workbook.size === 0) {
    return Response.json(
      { error: "Choose the completed Excel template first." },
      { status: 400 }
    )
  }
  if (
    workbook.size > MAX_WORKBOOK_BYTES ||
    !workbook.name.toLowerCase().endsWith(".xlsx")
  ) {
    return Response.json(
      { error: "Upload an .xlsx workbook no larger than 1 MB." },
      { status: 400 }
    )
  }

  const parsed = await parseListeningWorkbook(
    new Uint8Array(await workbook.arrayBuffer())
  )
  if (!parsed.ok) {
    return Response.json({ issues: parsed.issues }, { status: 422 })
  }

  const db = getDb()
  const activeBatches = await db
    .select({ id: quizContentBatches.id })
    .from(quizContentBatches)
    .where(inArray(quizContentBatches.status, ["draft", "published"]))
  const activeBatchIds = activeBatches.map((batch) => batch.id)

  if (activeBatchIds.length > 0) {
    const existingQuestions = await db
      .select({
        scenarioSlug: quizListeningQuestions.scenarioSlug,
        questionKey: quizListeningQuestions.questionKey,
      })
      .from(quizListeningQuestions)
      .where(
        and(
          inArray(quizListeningQuestions.batchId, activeBatchIds),
          inArray(quizListeningQuestions.scenarioSlug, [
            ...new Set(
              parsed.questions.map((question) => question.scenarioSlug)
            ),
          ]),
          inArray(quizListeningQuestions.questionKey, [
            ...new Set(
              parsed.questions.map((question) => question.questionKey)
            ),
          ])
        )
      )
    const existingKeys = new Set(
      existingQuestions.map(
        (question) => `${question.scenarioSlug}:${question.questionKey}`
      )
    )
    const duplicates = parsed.questions
      .filter((question) =>
        existingKeys.has(`${question.scenarioSlug}:${question.questionKey}`)
      )
      .map((question) => `${question.scenarioSlug} / ${question.questionKey}`)

    if (duplicates.length > 0) {
      return Response.json(
        {
          error:
            "These question IDs already exist in a draft or published batch. Unpublish the old batch before importing corrected versions.",
          duplicates,
        },
        { status: 409 }
      )
    }
  }

  const batchId = crypto.randomUUID()
  const workbookName = workbook.name.replace(/[\\/]/g, "_").slice(0, 180)
  try {
    await db.transaction(async (transaction) => {
      await transaction.insert(quizContentBatches).values({
        id: batchId,
        workbookName,
        createdByEmail: editor.email,
        status: "draft",
      })
      await transaction.insert(quizListeningQuestions).values(
        parsed.questions.map((question) => ({
          batchId,
          ...question,
          audioAssetId: null,
        }))
      )
    })
  } catch {
    return Response.json(
      { error: "The batch could not be saved. Please retry the import." },
      { status: 500 }
    )
  }

  return Response.json(
    {
      batchId,
      questionCount: parsed.questions.length,
      requiredAudioFilenames: [
        ...new Set(parsed.questions.map((question) => question.audioFilename)),
      ],
      scenarios: [
        ...new Set(parsed.questions.map((question) => question.scenarioSlug)),
      ],
    },
    { status: 201 }
  )
}
