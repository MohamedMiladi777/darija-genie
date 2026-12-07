"use client"

import { useState, type FormEvent } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"

import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import { signOutContentEditor } from "@/lib/auth-client"

type BatchDetail = {
  id: string
  workbookName: string
  createdByEmail: string
  status: "draft" | "published" | "unpublished"
  createdAt: string
  publishedAt: string | null
  questionCount: number
  missingAudioFilenames: string[]
  scenarios: string[]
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

export default function ContentBatchReview({
  initialBatch,
  editorEmail,
}: {
  initialBatch: BatchDetail
  editorEmail: string
}): React.JSX.Element {
  const router = useRouter()
  const [batch, setBatch] = useState(initialBatch)
  const [audioFiles, setAudioFiles] = useState<File[]>([])
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")

  async function refreshBatch() {
    const response = await fetch(`/api/content/batches/${batch.id}`, {
      cache: "no-store",
    })
    const payload = (await response.json()) as {
      batch?: BatchDetail
      error?: string
    }
    if (!response.ok || !payload.batch) {
      throw new Error(payload.error ?? "Could not refresh this batch.")
    }
    setBatch(payload.batch)
  }

  async function uploadMissingAudio(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPending(true)
    setError("")
    setMessage("")

    const missing = new Set(
      batch.missingAudioFilenames.map((filename) => filename.toLowerCase())
    )
    const matchingFiles = audioFiles.filter((file) =>
      missing.has(file.name.toLowerCase())
    )
    const unmatchedFiles = audioFiles
      .filter((file) => !missing.has(file.name.toLowerCase()))
      .map((file) => file.name)

    if (matchingFiles.length === 0) {
      setError(
        batch.missingAudioFilenames.length
          ? `Choose files with these exact names: ${batch.missingAudioFilenames.join(", ")}`
          : "This batch has no missing recordings."
      )
      setPending(false)
      return
    }

    try {
      for (const [index, file] of matchingFiles.entries()) {
        setMessage(
          `Uploading recording ${index + 1} of ${matchingFiles.length}…`
        )
        const formData = new FormData()
        formData.set("audio", file, file.name)
        const response = await fetch(`/api/content/batches/${batch.id}/audio`, {
          method: "POST",
          body: formData,
        })
        const result = (await response.json()) as { error?: string }
        if (!response.ok) {
          throw new Error(result.error ?? `Could not upload ${file.name}.`)
        }
      }

      await refreshBatch()
      setAudioFiles([])
      setMessage(
        unmatchedFiles.length
          ? `Recordings attached. These files were not used: ${unmatchedFiles.join(", ")}`
          : "Recordings attached. Play them below to check the batch."
      )
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Upload failed.")
    } finally {
      setPending(false)
    }
  }

  async function updateBatch(action: "publish" | "unpublish") {
    setPending(true)
    setError("")
    setMessage("")
    try {
      const response = await fetch(`/api/content/batches/${batch.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      })
      const result = (await response.json()) as { error?: string }
      if (!response.ok) {
        throw new Error(result.error ?? "The batch could not be updated.")
      }
      await refreshBatch()
      setMessage(
        action === "publish"
          ? "Published. The questions are now available to learners."
          : "Unpublished. Learners can no longer see these questions."
      )
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "The batch could not be updated."
      )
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
      <div className="mx-auto grid w-full max-w-3xl gap-6">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <Link
              href="/content"
              className="text-sm font-medium text-sidebar-primary underline-offset-4 hover:underline"
            >
              ← Content Studio
            </Link>
            <h1 className="mt-3 text-2xl font-bold tracking-tight">
              Review listening batch
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {batch.workbookName} · {batch.questionCount} questions ·{" "}
              {batch.scenarios.join(", ")}
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            disabled={pending}
            onClick={signOut}
          >
            Sign out
          </Button>
        </header>

        <Card>
          <CardHeader>
            <CardTitle>Recordings</CardTitle>
            <CardDescription>
              {batch.missingAudioFilenames.length === 0
                ? "Every question has audio attached."
                : `${batch.missingAudioFilenames.length} recording(s) still needed.`}
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4">
            {batch.missingAudioFilenames.length > 0 ? (
              <form className="grid gap-3" onSubmit={uploadMissingAudio}>
                <label htmlFor="batch-audio" className="text-sm font-medium">
                  Choose the missing files
                </label>
                <p className="text-xs text-muted-foreground">
                  Required names: {batch.missingAudioFilenames.join(", ")}
                </p>
                <input
                  id="batch-audio"
                  name="audio"
                  type="file"
                  accept="audio/mpeg,audio/wav,audio/mp4,audio/webm,audio/ogg,.mp3,.wav,.m4a,.webm,.ogg"
                  multiple
                  onChange={(event) =>
                    setAudioFiles(Array.from(event.currentTarget.files ?? []))
                  }
                  className="min-h-11 w-full rounded-md border border-input bg-background px-3 py-2 text-sm file:mr-3 file:rounded-md file:border-0 file:bg-muted file:px-3 file:py-1.5 file:text-sm file:font-medium"
                />
                <Button
                  type="submit"
                  disabled={pending}
                  className="min-h-11 w-fit"
                >
                  {pending ? message || "Uploading…" : "Attach recordings"}
                </Button>
              </form>
            ) : null}

            <ul className="grid gap-3">
              {batch.questions.map((question) => (
                <li
                  key={question.id}
                  className="grid min-w-0 gap-2 rounded-lg border border-border p-3 sm:grid-cols-[minmax(0,1fr)_minmax(220px,0.8fr)] sm:items-center"
                >
                  <div className="min-w-0">
                    <p className="text-xs text-muted-foreground">
                      {question.scenarioSlug} · {question.questionKey}
                    </p>
                    <p className="mt-1 font-medium">{question.prompt}</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Answer: {question.correctAnswer}
                      {question.acceptedAnswers.length > 0
                        ? ` · Also accept: ${question.acceptedAnswers.join(" / ")}`
                        : ""}
                    </p>
                    <p className="mt-1 text-xs break-all text-muted-foreground">
                      {question.audioFilename}
                      {question.audioAssetId ? " · attached" : " · missing"}
                    </p>
                  </div>
                  {question.audioUrl ? (
                    <audio
                      controls
                      preload="none"
                      src={question.audioUrl}
                      className="w-full"
                    >
                      Your browser cannot play this audio file.
                    </audio>
                  ) : null}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <section className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground">
            Status:{" "}
            <span className="font-medium text-foreground">{batch.status}</span>
            {" · "}Signed in as {editorEmail}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={pending}
              onClick={() => void updateBatch("unpublish")}
            >
              Unpublish
            </Button>
            <Button
              type="button"
              disabled={pending || batch.missingAudioFilenames.length > 0}
              onClick={() => void updateBatch("publish")}
              className="bg-sidebar-primary text-sidebar-primary-foreground hover:bg-sidebar-primary/90"
            >
              {pending ? "Saving…" : "Publish batch"}
            </Button>
          </div>
        </section>

        {message ? (
          <p role="status" className="text-sm text-muted-foreground">
            {message}
          </p>
        ) : null}
        {error ? (
          <p
            role="alert"
            className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
          >
            {error}
          </p>
        ) : null}
      </div>
    </main>
  )
}
