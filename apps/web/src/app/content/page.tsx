import Link from "next/link"
import { connection } from "next/server"
import { redirect } from "next/navigation"

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import ContentStudio from "@/components/content-studio"
import { getContentEditorAccess } from "@/lib/content-editor-auth"
import { listQuizContentBatches } from "@/lib/quiz-content.server"

export default async function ContentPage(): Promise<React.JSX.Element> {
  await connection()
  const access = await getContentEditorAccess()

  if (!access.ok && access.status === 401) redirect("/content/sign-in")
  if (!access.ok) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-background px-4 py-8 text-foreground">
        <Card className="w-full max-w-lg">
          <CardHeader>
            <CardTitle>Content Studio setup needed</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 text-sm text-muted-foreground">
            <p>{access.message}</p>
            <p>
              The site owner needs to enable Neon Auth, set the editor email,
              configure production email delivery, and run the content database
              migration once.
            </p>
            <Link
              href="/"
              className="font-medium text-sidebar-primary underline-offset-4 hover:underline"
            >
              Return to Darija Genie
            </Link>
          </CardContent>
        </Card>
      </main>
    )
  }

  let batches: Awaited<ReturnType<typeof listQuizContentBatches>> | null = null
  try {
    batches = await listQuizContentBatches()
  } catch {
    batches = null
  }
  if (batches === null) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-background px-4 py-8 text-foreground">
        <Card className="w-full max-w-lg">
          <CardHeader>
            <CardTitle>Content database setup needed</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 text-sm text-muted-foreground">
            <p>
              The content tables are not ready yet. The site owner needs to
              apply the latest database migration before imports can be used.
            </p>
            <Link
              href="/"
              className="font-medium text-sidebar-primary underline-offset-4 hover:underline"
            >
              Return to Darija Genie
            </Link>
          </CardContent>
        </Card>
      </main>
    )
  }

  return <ContentStudio editorEmail={access.email} initialBatches={batches} />
}
