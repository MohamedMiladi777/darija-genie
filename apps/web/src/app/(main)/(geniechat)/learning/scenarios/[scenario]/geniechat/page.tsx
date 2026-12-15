import Link from "next/link"
import { notFound } from "next/navigation"

import GenieChatSidebar from "@/app/(main)/(geniechat)/_components/genie-chat-section"
import GenieChatDialogue from "@/app/(main)/(geniechat)/_components/genie-chat-dialogue"
import { SparklesIcon } from "@/components/icons"
import { BackLink } from "@/components/scenario-page-chrome"
import { buttonVariants } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"

import { isScenarioId, scenarioIds } from "@/lib/scenarios"

export function generateStaticParams(): Array<{ scenario: string }> {
  return scenarioIds.map((scenario) => ({ scenario }))
}

function DialogueHeader({ scenario }: { scenario: string }): React.JSX.Element {
  return (
    <>
      <header className="flex h-[76px] shrink-0 items-center border-b border-border bg-background px-4 md:h-[95px] md:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <BackLink
            href={`/learning/scenarios/${scenario}`}
            label="Back to scenario home"
          />
          <div className="min-w-0">
            <h1 className="truncate font-[family-name:var(--font-sans)] text-xl leading-7 font-bold text-foreground md:text-2xl md:leading-8">
              Darija Genie
            </h1>
            <p className="truncate pt-0.5 font-[family-name:var(--font-lato)] text-xs leading-4 text-muted-foreground md:text-sm md:leading-5">
              {scenario.startsWith("shopping")
                ? "Shopping scenario · Lesson 1"
                : "Restaurant scenario · Lesson 1"}
            </p>
          </div>
        </div>
      </header>
      <div className="flex h-[53px] shrink-0 items-center justify-between border-b border-border bg-card px-4">
        <div className="flex items-center gap-2">
          <span className="flex size-7 items-center justify-center rounded-full bg-sidebar text-sidebar-foreground">
            <SparklesIcon aria-hidden="true" className="size-3" />
          </span>
          <span className="font-[family-name:var(--font-inter)] text-base leading-6 font-medium text-foreground">
            Dialogue
          </span>
        </div>
        <Link
          href={`/learning/scenarios/${scenario}`}
          className={cn(
            buttonVariants({ variant: "ghost", size: "sm" }),
            "h-7 rounded-lg bg-danger font-[family-name:var(--font-inter)] text-xs text-danger-foreground hover:bg-danger/70 hover:text-danger-foreground dark:hover:bg-danger/70"
          )}
        >
          End Dialogue
        </Link>
      </div>
    </>
  )
}

export default async function GenieChatPage({
  params,
}: {
  params: Promise<{ scenario: string }>
}): Promise<React.JSX.Element> {
  const { scenario } = await params
  if (!isScenarioId(scenario)) notFound()

  return (
    <main className="flex h-dvh w-full overflow-hidden bg-card text-foreground">
      <GenieChatSidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <DialogueHeader scenario={scenario} />
        <GenieChatDialogue scenario={scenario} />
      </div>
    </main>
  )
}
