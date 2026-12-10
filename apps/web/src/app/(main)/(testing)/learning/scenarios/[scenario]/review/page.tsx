import { notFound } from "next/navigation"

import { ScenarioReview } from "@/app/(main)/(testing)/_components/testing-studio"
import { isScenarioId, scenarioIds } from "@/lib/scenarios"

export function generateStaticParams(): Array<{ scenario: string }> {
  return scenarioIds.map((scenario) => ({ scenario }))
}

export default async function ScenarioReviewPage({
  params,
}: {
  params: Promise<{ scenario: string }>
}): Promise<React.JSX.Element> {
  const { scenario } = await params
  if (!isScenarioId(scenario)) {
    notFound()
  }

  return <ScenarioReview scenario={scenario} />
}
