import AtayMark from "@/app/(onboarding)/_components/atay"
import { buttonVariants } from "@workspace/ui/components/button"
import Link from "next/link"

import { ArrowRightIcon } from "@/components/icons"
import { OnboardingShell } from "@/app/(onboarding)/_components/onboarding-shell"

export default function OnboardingCompletePage(): React.JSX.Element {
  return (
    <OnboardingShell>
      <AtayMark />
      <div className="flex max-w-96 flex-col gap-5 md:flex-row">
        <div className="space-y-3">
          <h1 className="text-center text-2xl font-medium tracking-wide text-foreground md:text-left">
            All set!
          </h1>
          <p className="max-w-sm text-center text-sm leading-6 text-muted-foreground md:text-left">
            You can always change these preferences in the settings menu.
          </p>
        </div>
        <div className="flex items-center justify-center">
          <Link
            href="/learning"
            aria-label="Start learning"
            className={buttonVariants({
              variant: null,
              size: "icon-lg",
              className:
                "flex items-center justify-center rounded-full bg-primary px-6 py-3 text-primary-foreground shadow-md hover:bg-primary/90",
            })}
          >
            <ArrowRightIcon aria-hidden="true" />
          </Link>
        </div>
      </div>
    </OnboardingShell>
  )
}
