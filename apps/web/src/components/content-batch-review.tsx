"use client"

import { useRef, useState, type FormEvent } from "react"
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
  replacesBatchId: string | null
  draftRevisionId: string | null
  status: "draft" | "published" | "unpublished" | "replaced"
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
  const [replacementAudio, setReplacementAudio] = useState<File | null>(null)
  const [editingQuestion, setEditingQuestion] = useState<
    BatchDetail["questions"][number] | null
  >(null)
  const [editPrompt, setEditPrompt] = useState("")
  const [editCorrectAnswer, setEditCorrectAnswer] = useState("")
  const [editAcceptedAnswers, setEditAcceptedAnswers] = useState("")
  const [editError, setEditError] = useState("")
  const [deleteError, setDeleteError] = useState("")
  const [deleteTarget, setDeleteTarget] = useState<
    | { kind: "question"; question: BatchDetail["questions"][number] }
    | { kind: "batch" }
    | null
  >(null)
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")
  const editDialogRef = useRef<HTMLDialogElement>(null)
  const deleteDialogRef = useRef<HTMLDialogElement>(null)
  const replacementAudioInputRef = useRef<HTMLInputElement>(null)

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

  function openEditDialog(question: BatchDetail["questions"][number]) {
    setEditError("")
    setError("")
    setMessage("")
    setEditingQuestion(question)
    setEditPrompt(question.prompt)
    setEditCorrectAnswer(question.correctAnswer)
    setEditAcceptedAnswers(question.acceptedAnswers.join(" | "))
    setReplacementAudio(null)
    if (replacementAudioInputRef.current) {
      replacementAudioInputRef.current.value = ""
    }
    editDialogRef.current?.showModal()
  }

  async function saveQuestion(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!editingQuestion) return

    if (
      replacementAudio &&
      replacementAudio.name.toLowerCase() !==
        editingQuestion.audioFilename.toLowerCase()
    ) {
      setEditError(
        `Use the existing filename "${editingQuestion.audioFilename}" when replacing this recording.`
      )
      return
    }

    setPending(true)
    setEditError("")
    setMessage("")
    try {
      const response = await fetch(
        `/api/content/batches/${batch.id}/questions/${editingQuestion.id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            prompt: editPrompt,
            correctAnswer: editCorrectAnswer,
            acceptedAnswers: editAcceptedAnswers
              .split("|")
              .map((answer) => answer.trim())
              .filter(Boolean),
          }),
        }
      )
      const result = (await response.json()) as { error?: string }
      if (!response.ok) {
        throw new Error(result.error ?? "The question could not be saved.")
      }

      if (replacementAudio) {
        const formData = new FormData()
        formData.set("audio", replacementAudio, replacementAudio.name)
        formData.set("replace", "true")
        const audioResponse = await fetch(
          `/api/content/batches/${batch.id}/audio`,
          { method: "POST", body: formData }
        )
        const audioResult = (await audioResponse.json()) as { error?: string }
        if (!audioResponse.ok) {
          throw new Error(
            audioResult.error ??
              "Text changes were saved, but the recording could not be replaced."
          )
        }
      }

      await refreshBatch()
      editDialogRef.current?.close()
      setMessage(
        replacementAudio
          ? "Question and recording saved to this draft."
          : "Question saved to this draft."
      )
    } catch (caught) {
      setEditError(
        caught instanceof Error
          ? caught.message
          : "The question could not be saved."
      )
    } finally {
      setPending(false)
    }
  }

  async function createOrContinueRevision() {
    setPending(true)
    setError("")
    setMessage("")
    try {
      const response = await fetch(
        `/api/content/batches/${batch.id}/revision`,
        { method: "POST" }
      )
      const result = (await response.json()) as {
        batchId?: string
        error?: string
      }
      if (!response.ok || !result.batchId) {
        throw new Error(
          result.error ?? "A draft revision could not be created."
        )
      }
      router.push(`/content/batches/${result.batchId}`)
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "A draft revision could not be created."
      )
    } finally {
      setPending(false)
    }
  }

  function requestQuestionDelete(question: BatchDetail["questions"][number]) {
    setDeleteError("")
    setError("")
    setMessage("")
    setDeleteTarget({ kind: "question", question })
    deleteDialogRef.current?.showModal()
  }

  function requestBatchDelete() {
    setDeleteError("")
    setError("")
    setMessage("")
    setDeleteTarget({ kind: "batch" })
    deleteDialogRef.current?.showModal()
  }

  async function confirmDelete(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!deleteTarget) return

    setPending(true)
    setDeleteError("")
    try {
      if (deleteTarget.kind === "question") {
        const response = await fetch(
          `/api/content/batches/${batch.id}/questions/${deleteTarget.question.id}`,
          { method: "DELETE" }
        )
        const result = (await response.json()) as { error?: string }
        if (!response.ok) {
          throw new Error(result.error ?? "The question could not be deleted.")
        }
        await refreshBatch()
        setMessage("Question deleted from this draft.")
      } else {
        const response = await fetch(`/api/content/batches/${batch.id}`, {
          method: "DELETE",
        })
        const result = (await response.json()) as { error?: string }
        if (!response.ok) {
          throw new Error(result.error ?? "The batch could not be deleted.")
        }
        router.replace("/content")
        router.refresh()
      }
      deleteDialogRef.current?.close()
    } catch (caught) {
      setDeleteError(
        caught instanceof Error
          ? caught.message
          : "The item could not be deleted."
      )
    } finally {
      setPending(false)
    }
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

  const canEditQuestions =
    batch.status === "draft" || batch.status === "unpublished"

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
            {batch.replacesBatchId && batch.status === "draft" ? (
              <p className="mt-2 max-w-xl rounded-md border border-blue-700/20 bg-blue-700/5 p-3 text-sm text-muted-foreground">
                This is a correction draft. Learners still see the published
                version until you publish this batch.
              </p>
            ) : null}
            {batch.status === "replaced" ? (
              <p className="mt-2 max-w-xl rounded-md border border-border bg-muted p-3 text-sm text-muted-foreground">
                This historical version has been replaced and is no longer
                available to learners.
              </p>
            ) : null}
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
            {batch.missingAudioFilenames.length > 0 &&
            batch.status !== "published" &&
            batch.status !== "replaced" ? (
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
                  {canEditQuestions ? (
                    <div className="flex flex-wrap gap-2 sm:col-span-2">
                      <Button
                        type="button"
                        variant="outline"
                        disabled={pending}
                        aria-label={`Edit question ${question.questionKey}`}
                        onClick={() => openEditDialog(question)}
                      >
                        Edit question
                      </Button>
                      <Button
                        type="button"
                        variant="destructive"
                        disabled={pending}
                        aria-label={`Delete question ${question.questionKey}`}
                        onClick={() => requestQuestionDelete(question)}
                      >
                        Delete
                      </Button>
                    </div>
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
            {batch.status === "published" ? (
              <>
                <Button
                  type="button"
                  variant="outline"
                  disabled={pending}
                  onClick={() => void updateBatch("unpublish")}
                >
                  Unpublish batch
                </Button>
                <Button
                  type="button"
                  disabled={pending}
                  onClick={() => {
                    if (batch.draftRevisionId) {
                      router.push(`/content/batches/${batch.draftRevisionId}`)
                    } else {
                      void createOrContinueRevision()
                    }
                  }}
                  className="bg-sidebar-primary text-sidebar-primary-foreground hover:bg-sidebar-primary/90"
                >
                  {pending
                    ? "Opening…"
                    : batch.draftRevisionId
                      ? "Continue draft edits"
                      : "Create draft to edit"}
                </Button>
              </>
            ) : null}
            {batch.status === "replaced" ? (
              <Button
                type="button"
                variant="destructive"
                disabled={pending}
                onClick={requestBatchDelete}
              >
                Delete old version
              </Button>
            ) : null}
            {batch.status === "draft" || batch.status === "unpublished" ? (
              <>
                <Button
                  type="button"
                  variant="destructive"
                  disabled={pending}
                  onClick={requestBatchDelete}
                >
                  {batch.status === "draft" ? "Discard draft" : "Delete batch"}
                </Button>
                <Button
                  type="button"
                  disabled={
                    pending ||
                    batch.questions.length === 0 ||
                    batch.missingAudioFilenames.length > 0
                  }
                  onClick={() => void updateBatch("publish")}
                  className="bg-sidebar-primary text-sidebar-primary-foreground hover:bg-sidebar-primary/90"
                >
                  {pending ? "Saving…" : "Publish batch"}
                </Button>
              </>
            ) : null}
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

      <dialog
        ref={editDialogRef}
        aria-labelledby="edit-question-title"
        className="m-auto max-h-[min(90dvh,48rem)] w-[calc(100%-2rem)] max-w-2xl overflow-y-auto rounded-xl border border-border bg-background p-6 text-foreground shadow-xl backdrop:bg-black/50"
        onClose={() => {
          setEditingQuestion(null)
          setReplacementAudio(null)
        }}
      >
        <form className="grid gap-4" onSubmit={saveQuestion}>
          <div>
            <h2
              id="edit-question-title"
              className="text-xl font-semibold tracking-tight"
            >
              Edit question
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Changes are saved to this draft. The live version stays unchanged
              until the batch is published.
            </p>
          </div>

          <div className="grid gap-2">
            <label
              htmlFor="edit-question-prompt"
              className="text-sm font-medium"
            >
              Prompt
            </label>
            <textarea
              id="edit-question-prompt"
              name="prompt"
              dir="auto"
              value={editPrompt}
              onChange={(event) => setEditPrompt(event.currentTarget.value)}
              maxLength={500}
              required
              autoFocus
              className="min-h-24 w-full rounded-md border border-input bg-background px-3 py-2 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          <div className="grid gap-2">
            <label
              htmlFor="edit-question-answer"
              className="text-sm font-medium"
            >
              Correct answer
            </label>
            <textarea
              id="edit-question-answer"
              name="correctAnswer"
              dir="auto"
              value={editCorrectAnswer}
              onChange={(event) =>
                setEditCorrectAnswer(event.currentTarget.value)
              }
              maxLength={500}
              required
              className="min-h-24 w-full rounded-md border border-input bg-background px-3 py-2 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          <div className="grid gap-2">
            <label
              htmlFor="edit-question-accepted"
              className="text-sm font-medium"
            >
              Accepted alternatives
            </label>
            <textarea
              id="edit-question-accepted"
              name="acceptedAnswers"
              dir="auto"
              value={editAcceptedAnswers}
              onChange={(event) =>
                setEditAcceptedAnswers(event.currentTarget.value)
              }
              aria-describedby="edit-question-accepted-help"
              maxLength={2000}
              className="min-h-20 w-full rounded-md border border-input bg-background px-3 py-2 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
            <p
              id="edit-question-accepted-help"
              className="text-xs text-muted-foreground"
            >
              Separate alternatives with a vertical bar (|). Leave blank if
              there are none.
            </p>
          </div>

          <div className="grid gap-2">
            <label
              htmlFor="edit-question-audio"
              className="text-sm font-medium"
            >
              Replace recording (optional)
            </label>
            <input
              ref={replacementAudioInputRef}
              id="edit-question-audio"
              name="audio"
              type="file"
              accept="audio/mpeg,audio/wav,audio/mp4,audio/webm,audio/ogg,.mp3,.wav,.m4a,.webm,.ogg"
              onChange={(event) =>
                setReplacementAudio(event.currentTarget.files?.[0] ?? null)
              }
              className="min-h-11 w-full rounded-md border border-input bg-background px-3 py-2 text-sm file:mr-3 file:rounded-md file:border-0 file:bg-muted file:px-3 file:py-1.5 file:text-sm file:font-medium"
            />
            <p className="text-xs text-muted-foreground">
              Use the same filename: {editingQuestion?.audioFilename}. Maximum 4
              MB. Other questions in this batch with the same filename will use
              the replacement too.
            </p>
          </div>

          {editError ? (
            <p
              role="alert"
              className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
            >
              {editError}
            </p>
          ) : null}

          <div className="flex flex-wrap justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={pending}
              onClick={() => editDialogRef.current?.close()}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Saving…" : "Save changes"}
            </Button>
          </div>
        </form>
      </dialog>

      <dialog
        ref={deleteDialogRef}
        aria-labelledby="delete-content-title"
        className="m-auto max-h-[min(90dvh,32rem)] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-xl border border-border bg-background p-6 text-foreground shadow-xl backdrop:bg-black/50"
        onClose={() => setDeleteTarget(null)}
      >
        <form className="grid gap-4" onSubmit={confirmDelete}>
          <div>
            <h2
              id="delete-content-title"
              className="text-xl font-semibold tracking-tight"
            >
              {deleteTarget?.kind === "question"
                ? "Delete this question?"
                : "Delete this batch?"}
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              {deleteTarget?.kind === "question"
                ? `“${deleteTarget.question.questionKey}” will be removed from this draft. The published version is unchanged until you publish the correction.`
                : `“${batch.workbookName}” and its questions will be permanently deleted. Audio is removed only when no other content uses it.`}
            </p>
          </div>
          {deleteError ? (
            <p
              role="alert"
              className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
            >
              {deleteError}
            </p>
          ) : null}
          <div className="flex flex-wrap justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={pending}
              autoFocus
              onClick={() => deleteDialogRef.current?.close()}
            >
              Cancel
            </Button>
            <Button type="submit" variant="destructive" disabled={pending}>
              {pending ? "Deleting…" : "Delete permanently"}
            </Button>
          </div>
        </form>
      </dialog>
    </main>
  )
}
