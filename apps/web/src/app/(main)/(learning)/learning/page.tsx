import ContinueSessionSection from "@/app/(main)/(learning)/_components/continue-session-section"
import Header from "@/app/(main)/(learning)/_components/header"
import QuizSection from "@/app/(main)/(learning)/_components/quiz-section"
import ScenarioSection from "@/app/(main)/(learning)/_components/scenario-section"

export default function LearningPage(): React.JSX.Element {
  return (
    <main className="min-h-dvh w-full bg-background text-foreground">
      <div className="min-w-0 bg-background md:h-dvh md:overflow-y-auto">
        <Header />
        <div className="flex min-h-0 w-full flex-col gap-8 overflow-hidden px-4 py-6 pb-24 sm:px-6 sm:pb-28 md:px-8 md:pb-8">
          <ContinueSessionSection />
          <ScenarioSection />
          <QuizSection />
        </div>
      </div>
    </main>
  )
}
