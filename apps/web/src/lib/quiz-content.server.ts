import "server-only"

import { and, asc, desc, eq, isNotNull } from "drizzle-orm"

import { getDb } from "@/db"
import {
  audioAssets,
  quizContentBatches,
  quizListeningQuestions,
} from "@/db/schema"
import type { ScenarioId } from "@/app/(main)/learning/scenarios/scenario-data"

export type ListeningQuestionContent = {
  id: string
  questionKey: string
  scenarioSlug: string
  prompt: string
  correctAnswer: string
  acceptedAnswers: string[]
  audioUrl: string
  sortOrder: number
}

export type QuizContentBatchSummary = {
  id: string
  workbookName: string
  createdByEmail: string
  replacesBatchId: string | null
  draftRevisionId: string | null
  status: "draft" | "published" | "unpublished" | "replaced"
  createdAt: string
  publishedAt: string | null
  questionCount: number
  missingAudioFilenames: string[]
  scenarios: string[]
}

export type QuizContentBatchDetail = QuizContentBatchSummary & {
  questions: Array<{
    id: string
    questionKey: string
    scenarioSlug: string
    prompt: string
    correctAnswer: string
    acceptedAnswers: string[]
    audioFilename: string
    audioAssetId: string | null
    audioUrl: string | null
    sortOrder: number
  }>
}

export async function listQuizContentBatches(): Promise<
  QuizContentBatchSummary[]
> {
  const db = getDb()
  const batches = await db
    .select()
    .from(quizContentBatches)
    .orderBy(desc(quizContentBatches.createdAt))
    .limit(30)

  return Promise.all(
    batches.map(async (batch) => {
      const questions = await db
        .select({
          scenarioSlug: quizListeningQuestions.scenarioSlug,
          audioFilename: quizListeningQuestions.audioFilename,
          audioAssetId: quizListeningQuestions.audioAssetId,
        })
        .from(quizListeningQuestions)
        .where(eq(quizListeningQuestions.batchId, batch.id))

      return {
        id: batch.id,
        workbookName: batch.workbookName,
        createdByEmail: batch.createdByEmail,
        replacesBatchId: batch.replacesBatchId,
        draftRevisionId:
          (
            await db
              .select({ id: quizContentBatches.id })
              .from(quizContentBatches)
              .where(
                and(
                  eq(quizContentBatches.replacesBatchId, batch.id),
                  eq(quizContentBatches.status, "draft")
                )
              )
              .limit(1)
          )[0]?.id ?? null,
        status: batch.status,
        createdAt: batch.createdAt.toISOString(),
        publishedAt: batch.publishedAt?.toISOString() ?? null,
        questionCount: questions.length,
        missingAudioFilenames: [
          ...new Set(
            questions
              .filter((question) => !question.audioAssetId)
              .map((question) => question.audioFilename)
          ),
        ],
        scenarios: [
          ...new Set(questions.map((question) => question.scenarioSlug)),
        ],
      }
    })
  )
}

export async function getQuizContentBatch(
  batchId: string
): Promise<QuizContentBatchDetail | null> {
  const db = getDb()
  const [batch] = await db
    .select()
    .from(quizContentBatches)
    .where(eq(quizContentBatches.id, batchId))
    .limit(1)
  if (!batch) return null

  const rows = await db
    .select({
      question: quizListeningQuestions,
      audioAssetId: audioAssets.id,
    })
    .from(quizListeningQuestions)
    .leftJoin(
      audioAssets,
      eq(quizListeningQuestions.audioAssetId, audioAssets.id)
    )
    .where(eq(quizListeningQuestions.batchId, batchId))
    .orderBy(asc(quizListeningQuestions.sortOrder))

  const questions = rows.map(({ question, audioAssetId }) => ({
    id: question.id,
    questionKey: question.questionKey,
    scenarioSlug: question.scenarioSlug,
    prompt: question.prompt,
    correctAnswer: question.correctAnswer,
    acceptedAnswers: question.acceptedAnswers,
    audioFilename: question.audioFilename,
    audioAssetId,
    audioUrl: audioAssetId ? `/api/content/audio/${audioAssetId}` : null,
    sortOrder: question.sortOrder,
  }))
  const [draftRevision] = await db
    .select({ id: quizContentBatches.id })
    .from(quizContentBatches)
    .where(
      and(
        eq(quizContentBatches.replacesBatchId, batch.id),
        eq(quizContentBatches.status, "draft")
      )
    )
    .limit(1)

  return {
    id: batch.id,
    workbookName: batch.workbookName,
    createdByEmail: batch.createdByEmail,
    replacesBatchId: batch.replacesBatchId,
    draftRevisionId: draftRevision?.id ?? null,
    status: batch.status,
    createdAt: batch.createdAt.toISOString(),
    publishedAt: batch.publishedAt?.toISOString() ?? null,
    questionCount: questions.length,
    missingAudioFilenames: [
      ...new Set(
        questions
          .filter((question) => !question.audioAssetId)
          .map((question) => question.audioFilename)
      ),
    ],
    scenarios: [...new Set(questions.map((question) => question.scenarioSlug))],
    questions,
  }
}

export async function loadPublishedListeningQuestions(
  scenarioSlug: ScenarioId
): Promise<ListeningQuestionContent[]> {
  const db = getDb()
  const rows = await db
    .select({
      id: quizListeningQuestions.id,
      questionKey: quizListeningQuestions.questionKey,
      scenarioSlug: quizListeningQuestions.scenarioSlug,
      prompt: quizListeningQuestions.prompt,
      correctAnswer: quizListeningQuestions.correctAnswer,
      acceptedAnswers: quizListeningQuestions.acceptedAnswers,
      audioAssetId: audioAssets.id,
      sortOrder: quizListeningQuestions.sortOrder,
    })
    .from(quizListeningQuestions)
    .innerJoin(
      quizContentBatches,
      eq(quizListeningQuestions.batchId, quizContentBatches.id)
    )
    .innerJoin(
      audioAssets,
      eq(quizListeningQuestions.audioAssetId, audioAssets.id)
    )
    .where(
      and(
        eq(quizListeningQuestions.scenarioSlug, scenarioSlug),
        eq(quizContentBatches.status, "published"),
        isNotNull(quizListeningQuestions.audioAssetId)
      )
    )
    .orderBy(asc(quizListeningQuestions.sortOrder))

  return rows.map((question) => ({
    id: question.id,
    questionKey: question.questionKey,
    scenarioSlug: question.scenarioSlug,
    prompt: question.prompt,
    correctAnswer: question.correctAnswer,
    acceptedAnswers: question.acceptedAnswers,
    audioUrl: `/api/content/audio/${question.audioAssetId}`,
    sortOrder: question.sortOrder,
  }))
}
