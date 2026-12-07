"use client"

import { useState } from "react"

import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import { ArrowRightIcon, CheckIcon, RefreshIcon } from "@/components/icons"
import type { ListeningQuestionContent } from "@/lib/quiz-content.server"

function normalizeAnswer(value: string): string {
  return value
    .normalize("NFC")
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, "")
    .replace(/[’']/g, "")
    .replace(/\s+/g, " ")
    .trim()
}

export default function ImportedListeningQuiz({
  scenario,
  questions,
}: {
  scenario: string
  questions: ListeningQuestionContent[]
}): React.JSX.Element {
  const [questionIndex, setQuestionIndex] = useState(0)
  const [answer, setAnswer] = useState("")
  const [checked, setChecked] = useState<boolean | null>(null)
  const [correctCount, setCorrectCount] = useState(0)
  const [complete, setComplete] = useState(false)
  const question = questions[questionIndex]

  function checkAnswer() {
    if (!question || !answer.trim() || checked !== null) return
    const accepted = [question.correctAnswer, ...question.acceptedAnswers].map(
      normalizeAnswer
    )
    const correct = accepted.includes(normalizeAnswer(answer))
    setChecked(correct)
    if (correct) setCorrectCount((count) => count + 1)
  }

  function continueQuiz() {
    if (questionIndex >= questions.length - 1) {
      setComplete(true)
      return
    }
    setQuestionIndex((index) => index + 1)
    setAnswer("")
    setChecked(null)
  }

  function restartQuiz() {
    setQuestionIndex(0)
    setAnswer("")
    setChecked(null)
    setCorrectCount(0)
    setComplete(false)
  }

  if (complete) {
    return (
      <main className="min-h-dvh bg-background px-4 py-8 text-foreground sm:px-6">
        <section className="mx-auto grid w-full max-w-2xl gap-5">
          <Card>
            <CardHeader>
              <CardTitle>Practice complete</CardTitle>
              <p className="text-sm text-muted-foreground">
                {scenario} · {correctCount} of {questions.length} correct
              </p>
            </CardHeader>
            <CardContent>
              <Button type="button" onClick={restartQuiz} className="min-h-11">
                <RefreshIcon aria-hidden="true" className="size-4" />
                Try again
              </Button>
            </CardContent>
          </Card>
        </section>
      </main>
    )
  }

  if (!question) {
    return (
      <main className="min-h-dvh bg-background px-4 py-8 text-foreground sm:px-6">
        <p
          role="status"
          className="mx-auto max-w-2xl text-sm text-muted-foreground"
        >
          No published listening questions are available yet.
        </p>
      </main>
    )
  }

  return (
    <main className="min-h-dvh bg-background px-4 py-8 text-foreground sm:px-6">
      <section
        aria-labelledby="listening-quiz-title"
        className="mx-auto grid w-full max-w-2xl gap-5"
      >
        <header className="grid gap-2">
          <p className="text-sm text-muted-foreground">
            {scenario} · Listening practice
          </p>
          <h1
            id="listening-quiz-title"
            className="text-2xl font-bold tracking-tight"
          >
            Listen and write
          </h1>
          <div className="flex items-center justify-between gap-3 text-sm text-muted-foreground">
            <span>
              Question {questionIndex + 1} of {questions.length}
            </span>
            <span>{correctCount} correct</span>
          </div>
          <div
            role="progressbar"
            aria-label="Quiz progress"
            aria-valuemin={0}
            aria-valuemax={questions.length}
            aria-valuenow={questionIndex + (checked === null ? 0 : 1)}
            className="h-1.5 overflow-hidden rounded-full bg-muted"
          >
            <div
              className="h-full rounded-full bg-sidebar-primary transition-[width] motion-reduce:transition-none"
              style={{
                width: `${((questionIndex + (checked === null ? 0 : 1)) / questions.length) * 100}%`,
              }}
            />
          </div>
        </header>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">{question.prompt}</CardTitle>
            <p className="text-sm text-muted-foreground">
              Play the recording, then type what you hear.
            </p>
          </CardHeader>
          <CardContent className="grid gap-5">
            <audio
              controls
              preload="none"
              src={question.audioUrl}
              className="w-full"
            >
              Your browser cannot play this audio recording.
            </audio>

            <div className="grid gap-2">
              <label htmlFor="listening-answer" className="text-sm font-medium">
                Your answer
              </label>
              <textarea
                id="listening-answer"
                value={answer}
                onChange={(event) => setAnswer(event.target.value)}
                disabled={checked !== null}
                dir="auto"
                autoComplete="off"
                maxLength={500}
                placeholder="Type the Darija you hear…"
                className="min-h-28 w-full resize-y rounded-md border border-input bg-background px-3 py-2 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-70"
              />
            </div>

            {checked !== null ? (
              <p
                role="status"
                className={
                  checked
                    ? "rounded-md border border-green-700/20 bg-green-700/5 p-3 text-sm text-green-800 dark:text-green-300"
                    : "rounded-md border border-destructive/20 bg-destructive/5 p-3 text-sm text-destructive"
                }
              >
                {checked ? (
                  "Correct — nice work!"
                ) : (
                  <>
                    Not quite. The answer is{" "}
                    <span
                      className="font-[family-name:var(--font-simplified-arabic)] font-semibold"
                      dir="auto"
                    >
                      {question.correctAnswer}
                    </span>
                  </>
                )}
              </p>
            ) : null}

            {checked === null ? (
              <Button
                type="button"
                onClick={checkAnswer}
                disabled={!answer.trim()}
                className="min-h-11 w-full bg-sidebar-primary text-sidebar-primary-foreground hover:bg-sidebar-primary/90"
              >
                <CheckIcon aria-hidden="true" className="size-4" />
                Check answer
              </Button>
            ) : (
              <Button
                type="button"
                onClick={continueQuiz}
                className="min-h-11 w-full bg-sidebar-primary text-sidebar-primary-foreground hover:bg-sidebar-primary/90"
              >
                {questionIndex === questions.length - 1
                  ? "Finish quiz"
                  : "Next question"}
                <ArrowRightIcon
                  data-icon="inline-end"
                  aria-hidden="true"
                  className="size-4"
                />
              </Button>
            )}
          </CardContent>
        </Card>
      </section>
    </main>
  )
}
