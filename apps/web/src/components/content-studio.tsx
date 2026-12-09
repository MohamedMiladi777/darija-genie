"use client"

import { useState, type FormEvent } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"

import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import { signOutContentEditor } from "@/lib/auth-client"

type BatchSummary = {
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

type BatchListResponse = { batches?: BatchSummary[]; error?: string }
type ImportResponse = {
  batchId?: string
  questionCount?: number
  requiredAudioFilenames?: string[]
  issues?: Array<{ row?: number; field?: string; message: string }>
  duplicates?: string[]
  error?: string
}

export default function ContentStudio({
  editorEmail,
  initialBatches,
}: {
  editorEmail: string
  initialBatches: BatchSummary[]
}): React.JSX.Element {
  const router = useRouter()
  const [batches, setBatches] = useState(initialBatches)
  const [workbook, setWorkbook] = useState<File | null>(null)
  const [audioFiles, setAudioFiles] = useState<File[]>([])
  const [pending, setPending] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [status, setStatus] = useState("")
  const [error, setError] = useState("")
  const [recoverBatchId, setRecoverBatchId] = useState<string | null>(null)

  async function refreshBatches() {
    setRefreshing(true)
    try {
      const response = await fetch("/api/content/batches", {
        cache: "no-store",
      })
      const payload = (await response.json()) as BatchListResponse
      if (!response.ok || !Array.isArray(payload.batches)) {
        throw new Error(payload.error ?? "Could not load your batches.")
      }
      setBatches(payload.batches)
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Could not refresh batches."
      )
    } finally {
      setRefreshing(false)
    }
  }

  async function handleImport(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!workbook) {
      setError("Choose the completed Excel workbook.")
      return
    }

    setPending(true)
    setError("")
    setStatus("Checking workbook…")
    setRecoverBatchId(null)
    let createdBatchId: string | null = null

    try {
      const formData = new FormData()
      formData.set("workbook", workbook)
      const response = await fetch("/api/content/import", {
        method: "POST",
        body: formData,
      })
      const payload = (await response.json()) as ImportResponse

      if (!response.ok || !payload.batchId) {
        const rowIssues = payload.issues
          ?.map((issue) =>
            issue.row
              ? `Row ${issue.row}${issue.field ? ` (${issue.field})` : ""}: ${issue.message}`
              : issue.message
          )
          .join("\n")
        const duplicateIssues = payload.duplicates?.join(", ")
        throw new Error(
          rowIssues ||
            (duplicateIssues
              ? `Question IDs already in use: ${duplicateIssues}`
              : (payload.error ?? "The workbook could not be imported."))
        )
      }

      createdBatchId = payload.batchId
      const requiredAudio = payload.requiredAudioFilenames ?? []
      const filesByName = new Map(
        audioFiles.map((file) => [file.name.toLowerCase(), file])
      )
      const missingFiles = requiredAudio.filter(
        (filename) => !filesByName.has(filename.toLowerCase())
      )
      const matchedFiles = requiredAudio
        .map((filename) => filesByName.get(filename.toLowerCase()))
        .filter((file): file is File => file !== undefined)

      for (const [index, file] of matchedFiles.entries()) {
        setStatus(`Uploading recording ${index + 1} of ${matchedFiles.length}…`)
        const uploadData = new FormData()
        uploadData.set("audio", file, file.name)
        const uploadResponse = await fetch(
          `/api/content/batches/${payload.batchId}/audio`,
          { method: "POST", body: uploadData }
        )
        const uploadResult = (await uploadResponse.json()) as { error?: string }
        if (!uploadResponse.ok) {
          throw new Error(
            uploadResult.error ?? `Could not upload ${file.name}.`
          )
        }
      }

      setStatus(
        missingFiles.length
          ? "Draft created. Add the missing recordings to finish this batch."
          : "Draft created. Review the questions and publish when ready."
      )
      router.push(`/content/batches/${payload.batchId}`)
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "The workbook could not be imported."
      )
      if (createdBatchId) {
        setRecoverBatchId(createdBatchId)
        setStatus("Your draft is saved. Open it to finish the upload.")
        void refreshBatches()
      } else {
        setStatus("")
      }
    } finally {
      setPending(false)
    }
  }

  async function signOut() {
    setPending(true)
    try {
      await signOutContentEditor()
      router.replace("/content/sign-in")
      router.refresh()
    } finally {
      setPending(false)
    }
  }

  return (
    <main className="min-h-dvh bg-background px-4 py-8 text-foreground sm:px-6">
      <div className="mx-auto grid w-full max-w-3xl gap-8">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm text-muted-foreground">Darija Genie</p>
            <h1 className="mt-1 text-3xl font-bold tracking-tight">
              Content Studio
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Signed in as {editorEmail}
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={signOut}
            disabled={pending}
          >
            Sign out
          </Button>
        </header>

        <Card>
          <CardHeader>
            <CardTitle>Import listening questions</CardTitle>
            <p className="text-sm text-muted-foreground">
              Use one workbook per batch. Each question needs an audio file with
              the exact filename listed in the sheet.
            </p>
          </CardHeader>
          <CardContent className="grid gap-5">
            <a
              href="/api/content/template"
              className="text-sm font-medium text-blue-700 underline underline-offset-4 hover:text-blue-800 dark:text-blue-300 dark:hover:text-blue-200"
            >
              Download the Excel template
            </a>

            <form className="grid gap-5" onSubmit={handleImport}>
              <div className="grid gap-2">
                <label htmlFor="quiz-workbook" className="text-sm font-medium">
                  Excel workbook (.xlsx)
                </label>
                <input
                  id="quiz-workbook"
                  name="workbook"
                  type="file"
                  accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                  required
                  onChange={(event) =>
                    setWorkbook(event.currentTarget.files?.[0] ?? null)
                  }
                  className="min-h-11 w-full rounded-md border border-input bg-background px-3 py-2 text-sm file:mr-3 file:rounded-md file:border-0 file:bg-muted file:px-3 file:py-1.5 file:text-sm file:font-medium"
                />
                <p className="text-xs text-muted-foreground">
                  Maximum 1 MB. Use plain cell values; formulas are not
                  imported.
                </p>
              </div>

              <div className="grid gap-2">
                <label htmlFor="quiz-audio" className="text-sm font-medium">
                  Matching audio files
                </label>
                <input
                  id="quiz-audio"
                  name="audio"
                  type="file"
                  accept="audio/mpeg,audio/wav,audio/mp4,audio/webm,audio/ogg,.mp3,.wav,.m4a,.webm,.ogg"
                  multiple
                  onChange={(event) =>
                    setAudioFiles(Array.from(event.currentTarget.files ?? []))
                  }
                  className="min-h-11 w-full rounded-md border border-input bg-background px-3 py-2 text-sm file:mr-3 file:rounded-md file:border-0 file:bg-muted file:px-3 file:py-1.5 file:text-sm file:font-medium"
                />
                <p className="text-xs text-muted-foreground">
                  MP3, WAV, M4A, WebM, or OGG; each file must be 4 MB or
                  smaller. Missing recordings can be added from the draft review
                  page.
                </p>
              </div>

              <Button
                type="submit"
                disabled={pending}
                className="min-h-11 w-fit"
              >
                {pending ? status || "Importing…" : "Create draft batch"}
              </Button>
            </form>

            {status ? (
              <p role="status" className="text-sm text-muted-foreground">
                {status}
              </p>
            ) : null}
            {error ? (
              <pre
                role="alert"
                className="overflow-auto rounded-md border border-destructive/30 bg-destructive/5 p-3 font-sans text-sm whitespace-pre-wrap text-destructive"
              >
                {error}
              </pre>
            ) : null}
            {recoverBatchId ? (
              <Link
                href={`/content/batches/${recoverBatchId}`}
                className="text-sm font-medium text-sidebar-primary underline-offset-4 hover:underline"
              >
                Open this draft to continue
              </Link>
            ) : null}
          </CardContent>
        </Card>

        <section
          aria-labelledby="content-batches-heading"
          className="grid gap-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2
                id="content-batches-heading"
                className="text-xl font-semibold"
              >
                Your batches
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Drafts are private. Publishing makes their questions available
                to learners.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={refreshing}
              onClick={() => void refreshBatches()}
            >
              {refreshing ? "Refreshing…" : "Refresh"}
            </Button>
          </div>

          {batches.length === 0 ? (
            <Card>
              <CardContent className="py-6 text-sm text-muted-foreground">
                No batches yet. Download the template and import your first
                listening quiz.
              </CardContent>
            </Card>
          ) : (
            <ul className="grid gap-3">
              {batches.map((batch) => (
                <li key={batch.id}>
                  <Card>
                    <CardContent className="flex flex-wrap items-center justify-between gap-4 py-4">
                      <div className="min-w-0">
                        <p className="truncate font-medium">
                          {batch.workbookName}
                        </p>
                        <p className="mt-1 text-sm text-muted-foreground">
                          {batch.questionCount} questions ·{" "}
                          {batch.scenarios.join(", ") || "No scenarios"} ·{" "}
                          {batch.missingAudioFilenames.length} recordings
                          missing · {batch.status}
                        </p>
                      </div>
                      <Link
                        href={`/content/batches/${batch.id}`}
                        className="inline-flex min-h-11 items-center rounded-md px-3 text-sm font-medium text-sidebar-primary underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                      >
                        {batch.status === "published"
                          ? "Manage published batch"
                          : batch.status === "draft"
                            ? "Review draft"
                            : batch.status === "unpublished"
                              ? "Review unpublished batch"
                              : "View replaced version"}
                      </Link>
                    </CardContent>
                  </Card>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  )
}
