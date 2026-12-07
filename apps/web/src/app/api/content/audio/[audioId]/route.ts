import { eq } from "drizzle-orm"

import { getDb } from "@/db"
import {
  audioAssets,
  quizContentBatches,
  quizListeningQuestions,
} from "@/db/schema"
import { requireContentEditor } from "@/lib/content-editor-auth"
import { downloadAudio } from "@/lib/azure-blob"

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ audioId: string }> }
): Promise<Response> {
  const { audioId } = await params
  if (!UUID_PATTERN.test(audioId)) {
    return Response.json({ error: "Audio not found." }, { status: 404 })
  }

  const db = getDb()
  const rows = await db
    .select({
      container: audioAssets.container,
      storageKey: audioAssets.storageKey,
      contentType: audioAssets.contentType,
      batchStatus: quizContentBatches.status,
    })
    .from(audioAssets)
    .innerJoin(
      quizListeningQuestions,
      eq(quizListeningQuestions.audioAssetId, audioAssets.id)
    )
    .innerJoin(
      quizContentBatches,
      eq(quizListeningQuestions.batchId, quizContentBatches.id)
    )
    .where(eq(audioAssets.id, audioId))

  if (rows.length === 0) {
    return Response.json({ error: "Audio not found." }, { status: 404 })
  }

  const isPublished = rows.some((row) => row.batchStatus === "published")
  if (!isPublished) {
    const editor = await requireContentEditor()
    if (!editor.ok) return editor.response
  }

  try {
    const audio = await downloadAudio(rows[0]!.storageKey, rows[0]!.container)
    return new Response(new Uint8Array(audio), {
      headers: {
        "Cache-Control": "private, no-store",
        "Content-Type": rows[0]!.contentType ?? "application/octet-stream",
        "X-Content-Type-Options": "nosniff",
      },
    })
  } catch {
    return Response.json(
      { error: "The audio file could not be loaded." },
      { status: 502 }
    )
  }
}
