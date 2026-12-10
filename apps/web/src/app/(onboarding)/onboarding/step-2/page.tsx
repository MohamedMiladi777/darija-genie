import type { Metadata } from "next"
import Link from "next/link"
import { ViewTransition } from "react"

import {
  ChefchaouenScene,
  PaintedLettering,
  PaintEdge,
} from "@/app/(onboarding)/_components/chefchaouen"
import LogoMark from "@/components/assets/logo"
import { OnboardingShell } from "@/app/(onboarding)/_components/onboarding-shell"
import { buttonVariants } from "@workspace/ui/components/button"

export const metadata: Metadata = { title: "Welcome" }

/**
 * Light mode centres the logo and copy on a plain page. Dark mode turns the
 * same two blocks into a painted wall: the logo sits on the Chefchaouen scene
 * and the copy on the brighter coat of paint, stacked in portrait and side by
 * side in landscape.
 */
export default function WelcomeScreen(): React.JSX.Element {
  return (
    <OnboardingShell className="theme-chefchaouen dark:items-stretch dark:gap-0 dark:self-stretch dark:bg-background dark:p-0 dark:portrait:flex-col dark:landscape:flex-row">
      {/* Logo block. `isolate` keeps the scene behind the logo, not the page. */}
      <div className="relative isolate flex flex-col items-center justify-center px-8 py-3 dark:flex-1 dark:items-start dark:justify-start dark:p-6 dark:lg:landscape:p-12">
        <ChefchaouenScene className="-z-10 hidden dark:block" />
        <ViewTransition name="darija-genie-logo" share="logo-morph">
          <LogoMark
            className="h-[clamp(8rem,26dvh,16rem)] w-auto max-w-full dark:h-[clamp(4.5rem,20dvh-2.5rem,10rem)]"
            priority
          />
        </ViewTransition>
      </div>
      {/* Copy block. It is a container so the lettering can scale to its width. */}
      <div className="relative flex w-full max-w-96 flex-col gap-6 lg:items-start dark:@container dark:max-w-none dark:items-stretch dark:gap-4 dark:bg-(--wall-paint) dark:px-6 dark:pt-4 dark:pb-8 dark:landscape:flex-1 dark:landscape:justify-center dark:lg:landscape:px-16">
        {/* Only portrait needs the wavy edge, where paint meets the stairs. */}
        <PaintEdge className="hidden text-(--wall-paint) dark:portrait:block" />
        <PaintedLettering className="hidden dark:block" />
        <h1 className="w-full text-center font-sans text-3xl leading-10 font-bold tracking-tight text-balance text-foreground lg:text-left dark:text-left dark:text-[clamp(1.5rem,0.75rem+4vw,2rem)] dark:leading-tight">
          Learn Moroccan Darija with DarijaGenie
        </h1>
        <p className="text-center font-sans text-lg leading-7 font-normal text-pretty text-muted-foreground lg:text-left dark:text-left">
          A friendly way to build your Darija listening and reading skills.
        </p>
        <div className="flex flex-col items-center lg:items-start dark:items-stretch dark:sm:items-start">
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
