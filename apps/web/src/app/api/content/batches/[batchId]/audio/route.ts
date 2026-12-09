import { and, eq, isNull } from "drizzle-orm"

import { getDb } from "@/db"
import {
  audioAssets,
  quizContentBatches,
  quizListeningQuestions,
} from "@/db/schema"
import { requireContentEditor } from "@/lib/content-editor-auth"
import { deleteAudio, uploadAudio } from "@/lib/azure-blob"
import { MAX_AUDIO_BYTES } from "@/lib/quiz-workbook.server"
import { deleteUnreferencedAudioAssets } from "@/lib/quiz-audio-cleanup.server"

export const runtime = "nodejs"
export const maxDuration = 30

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

type DetectedAudio = { extension: string; contentType: string }

function detectAudio(buffer: Buffer, filename: string): DetectedAudio | null {
  const extension = filename.split(".").at(-1)?.toLowerCase()
  if (!extension) return null

  if (extension === "mp3") {
    const hasId3 =
      buffer.length >= 3 &&
      buffer[0] === 0x49 &&
      buffer[1] === 0x44 &&
      buffer[2] === 0x33
    const isMpegFrame =
      buffer.length >= 2 && buffer[0] === 0xff && (buffer[1]! & 0xe0) === 0xe0
    return hasId3 || isMpegFrame
      ? { extension, contentType: "audio/mpeg" }
      : null
  }

  if (extension === "wav") {
    return buffer.toString("ascii", 0, 4) === "RIFF" &&
      buffer.toString("ascii", 8, 12) === "WAVE"
      ? { extension, contentType: "audio/wav" }
      : null
  }

  if (extension === "m4a") {
    return buffer.toString("ascii", 4, 8) === "ftyp"
      ? { extension, contentType: "audio/mp4" }
      : null
  }

  if (extension === "webm") {
    return buffer.length >= 4 &&
      buffer[0] === 0x1a &&
      buffer[1] === 0x45 &&
      buffer[2] === 0xdf &&
      buffer[3] === 0xa3
      ? { extension, contentType: "audio/webm" }
      : null
  }

  if (extension === "ogg") {
    return buffer.toString("ascii", 0, 4) === "OggS"
      ? { extension, contentType: "audio/ogg" }
      : null
  }

  return null
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ batchId: string }> }
): Promise<Response> {
  const editor = await requireContentEditor()
  if (!editor.ok) return editor.response

  const { batchId } = await params
  if (!UUID_PATTERN.test(batchId)) {
    return Response.json({ error: "Draft batch not found." }, { status: 404 })
  }

  const contentLength = Number(request.headers.get("content-length") ?? 0)
  if (contentLength > MAX_AUDIO_BYTES + 64 * 1024) {
    return Response.json(
      { error: "Each audio file must be 4 MB or smaller." },
      { status: 413 }
    )
  }

  let formData: FormData
  try {
    formData = await request.formData()
  } catch {
    return Response.json({ error: "Upload one audio file." }, { status: 400 })
  }
  const file = formData.get("audio")
  const replaceExisting = formData.get("replace") === "true"
  if (!(file instanceof File) || file.size === 0) {
    return Response.json({ error: "Choose an audio file." }, { status: 400 })
  }
  if (
    file.size > MAX_AUDIO_BYTES ||
    file.name.includes("/") ||
    file.name.includes("\\")
  ) {
    return Response.json(
      {
        error: "Audio files must be 4 MB or smaller and use a plain filename.",
      },
      { status: 400 }
    )
  }

  const db = getDb()
  const [batch] = await db
    .select()
    .from(quizContentBatches)
    .where(eq(quizContentBatches.id, batchId))
    .limit(1)
  if (!batch || batch.createdByEmail.toLowerCase() !== editor.email) {
    return Response.json({ error: "Draft batch not found." }, { status: 404 })
  }
  if (batch.status === "published") {
    return Response.json(
      { error: "Unpublish this batch before replacing its audio." },
      { status: 409 }
    )
  }
  if (batch.status === "replaced") {
    return Response.json(
      { error: "This older version has been replaced. Edit the latest batch." },
      { status: 409 }
    )
  }

  const batchQuestions = await db
    .select({
      audioFilename: quizListeningQuestions.audioFilename,
      audioAssetId: quizListeningQuestions.audioAssetId,
      correctAnswer: quizListeningQuestions.correctAnswer,
    })
    .from(quizListeningQuestions)
    .where(eq(quizListeningQuestions.batchId, batchId))
  const matchingQuestions = batchQuestions.filter(
    (question) =>
      question.audioFilename.toLowerCase() === file.name.toLowerCase()
  )
  if (matchingQuestions.length === 0) {
    return Response.json(
      { error: `No question in this batch references "${file.name}".` },
      { status: 404 }
    )
  }
  if (
    !replaceExisting &&
    matchingQuestions.some((question) => question.audioAssetId)
  ) {
    return Response.json(
      { error: `Audio for "${file.name}" has already been uploaded.` },
      { status: 409 }
    )
  }

  const buffer = Buffer.from(await file.arrayBuffer())
  const detected = detectAudio(buffer, file.name)
  if (!detected) {
    return Response.json(
      { error: "The file extension and audio contents do not match." },
      { status: 415 }
    )
  }

  const storageKey = `quiz/${batchId}/${crypto.randomUUID()}.${detected.extension}`
  const previousAudioAssetIds = [
    ...new Set(
      matchingQuestions
        .map((question) => question.audioAssetId)
        .filter((audioAssetId): audioAssetId is string => audioAssetId !== null)
    ),
  ]
  let uploaded: Awaited<ReturnType<typeof uploadAudio>> | null = null
  try {
    uploaded = await uploadAudio(buffer, {
      storageKey,
      contentType: detected.contentType,
    })

    const audioAssetId = crypto.randomUUID()
    await db.transaction(async (transaction) => {
      const [currentBatch] = await transaction
        .select({
          id: quizContentBatches.id,
          status: quizContentBatches.status,
        })
        .from(quizContentBatches)
        .where(
          and(
            eq(quizContentBatches.id, batchId),
            eq(quizContentBatches.createdByEmail, editor.email)
          )
        )
        .for("update")
      if (
        !currentBatch ||
        currentBatch.status === "published" ||
        currentBatch.status === "replaced"
      ) {
        throw new Error("The batch can no longer accept audio changes.")
      }

      await transaction.insert(audioAssets).values({
        id: audioAssetId,
        kind: "dialogue",
        container: uploaded!.container,
        storageKey: uploaded!.storageKey,
        contentType: detected.contentType,
        transcript: matchingQuestions[0]!.correctAnswer,
      })
      const expectedFilenames = [
        ...new Set(matchingQuestions.map((question) => question.audioFilename)),
      ]
      for (const expectedFilename of expectedFilenames) {
        await transaction
          .update(quizListeningQuestions)
          .set({ audioAssetId })
          .where(
            and(
              eq(quizListeningQuestions.batchId, batchId),
              eq(quizListeningQuestions.audioFilename, expectedFilename),
              ...(replaceExisting
                ? []
                : [isNull(quizListeningQuestions.audioAssetId)])
            )
          )
      }
    })

    if (replaceExisting) {
      await deleteUnreferencedAudioAssets(previousAudioAssetIds).catch(() => {})
    }

    return Response.json({
      audioFilename: file.name,
      attachedQuestions: matchingQuestions.length,
    })
  } catch {
    if (uploaded) {
      await deleteAudio(uploaded.storageKey, uploaded.container).catch(() => {})
    }
    return Response.json(
      { error: "The audio could not be stored. Please try again." },
      { status: 500 }
    )
  }
}
