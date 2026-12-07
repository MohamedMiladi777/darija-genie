import { requireContentEditor } from "@/lib/content-editor-auth"
import { listQuizContentBatches } from "@/lib/quiz-content.server"

export const runtime = "nodejs"

export async function GET(): Promise<Response> {
  const editor = await requireContentEditor()
  if (!editor.ok) return editor.response

  try {
    return Response.json({ batches: await listQuizContentBatches() })
  } catch {
    return Response.json(
      {
        error:
          "Content storage is not ready. Ask the site owner to finish setup.",
      },
      { status: 503 }
    )
  }
}
