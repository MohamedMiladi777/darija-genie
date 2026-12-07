import { connection } from "next/server"
import { notFound, redirect } from "next/navigation"

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import ContentBatchReview from "@/components/content-batch-review"
import { getContentEditorAccess } from "@/lib/content-editor-auth"
import { getQuizContentBatch } from "@/lib/quiz-content.server"

export default async function ContentBatchPage({
  params,
}: {
  params: Promise<{ batchId: string }>
}): Promise<React.JSX.Element> {
  await connection()
  const access = await getContentEditorAccess()

  if (!access.ok && access.status === 401) redirect("/content/sign-in")
  if (!access.ok) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-background px-4 py-8 text-foreground">
        <Card className="w-full max-w-lg">
          <CardHeader>
            <CardTitle>Content Studio is not ready</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            {access.message}
          </CardContent>
        </Card>
      </main>
    )
  }

  const { batchId } = await params
  let batch: Awaited<ReturnType<typeof getQuizContentBatch>> = null
  try {
    batch = await getQuizContentBatch(batchId)
  } catch {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-background px-4 py-8 text-foreground">
        <Card className="w-full max-w-lg">
          <CardHeader>
            <CardTitle>Content database setup needed</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            The content migration must be applied before batches can be
            reviewed.
          </CardContent>
        </Card>
      </main>
    )
  }

  if (!batch || batch.createdByEmail.toLowerCase() !== access.email) {
    notFound()
  }
  return <ContentBatchReview initialBatch={batch} editorEmail={access.email} />
}
