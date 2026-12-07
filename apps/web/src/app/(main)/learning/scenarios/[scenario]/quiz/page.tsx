import { notFound } from "next/navigation"
import { connection } from "next/server"

import { TestingStudio } from "@/components/testing-studio"
import ImportedListeningQuiz from "@/components/imported-listening-quiz"
import { loadPublishedListeningQuestions } from "@/lib/quiz-content.server"
import { isScenarioId, scenarioIds } from "../../scenario-data"

export function generateStaticParams(): Array<{ scenario: string }> {
  return scenarioIds.map((scenario) => ({ scenario }))
}

export default async function ScenarioQuizPage({
  params,
}: {
  params: Promise<{ scenario: string }>
}): Promise<React.JSX.Element> {
  const { scenario } = await params
  if (!isScenarioId(scenario)) {
    notFound()
  }

  await connection()
  let listeningQuestions: Awaited<
    ReturnType<typeof loadPublishedListeningQuestions>
  > = []
  try {
    listeningQuestions = await loadPublishedListeningQuestions(scenario)
  } catch (error) {
    console.warn(
      "[quiz-content] Could not load published listening questions",
      error
    )
  }

  if (listeningQuestions.length > 0) {
    return (
      <ImportedListeningQuiz
        key={scenario}
        scenario={scenario}
        questions={listeningQuestions}
      />
    )
  }

  return <TestingStudio key={scenario} scenario={scenario} />
}
