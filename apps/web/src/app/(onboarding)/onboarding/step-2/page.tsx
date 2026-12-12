import type { Metadata } from "next"
import Link from "next/link"
import { ViewTransition } from "react"

import { OnboardingShell } from "@/app/(onboarding)/_components/onboarding-shell"
import LogoMark from "@/components/assets/logo"
import { buttonVariants } from "@workspace/ui/components/button"

export const metadata: Metadata = { title: "Welcome" }

/**
 * The first onboarding screen: the logo beside a short introduction and a
 * button to start. The shell stacks the two blocks on narrow screens and puts
 * them side by side on wide screens and on sideways phones, where stacking
 * would push the button off the screen. Light and dark mode only change
 * colours.
 *
 * The painted street version of this screen is kept on the
 * `backup/welcome-street-scene` branch.
 */
export default function WelcomeScreen(): React.JSX.Element {
  return (
    <OnboardingShell className="landscape:flex-row landscape:gap-12">
      <div className="flex flex-col items-center justify-center px-8 py-3">
        {/* Shares its name with the splash screen's logo, so the logo glides
            from there into this place instead of popping in. */}
        <ViewTransition name="darija-genie-logo" share="logo-morph">
          <LogoMark
            className="h-[clamp(8rem,26dvh,16rem)] w-auto max-w-full"
            priority
          />
        </ViewTransition>
      </div>

      <div className="flex w-full max-w-96 flex-col gap-6 lg:items-start landscape:items-start">
        <h1 className="w-full text-center text-3xl leading-10 font-bold tracking-tight text-balance text-foreground lg:text-left landscape:text-left">
          Learn Moroccan Darija with DarijaGenie
        </h1>
        <p className="text-center text-lg leading-7 text-pretty text-muted-foreground lg:text-left landscape:text-left">
          A friendly way to build your Darija listening and reading skills.
        </p>
        <div className="flex flex-col items-center lg:items-start landscape:items-start">
          {/* At least 48px tall, so it is easy to tap. */}
          <Link
            href="/onboarding/step-3"
            className={buttonVariants({
              size: "lg",
              className: "h-auto min-h-12 px-7 py-3",
            })}
          >
            Get Started
          </Link>
        </div>
      </div>
    </OnboardingShell>
  )
}
