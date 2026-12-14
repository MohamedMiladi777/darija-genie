import type { Metadata } from "next"

import LampMark from "@/app/(onboarding)/_components/lamp"
import { OnboardingShell } from "@/app/(onboarding)/_components/onboarding-shell"

import ThemeChoice from "./_components/theme-choice"

// The root layout's template turns this into "Choose your theme | Darija
// Genie". Next.js's route announcer reads the title aloud after a client-side
// navigation, so screen readers hear that a new screen opened.
export const metadata: Metadata = { title: "Choose your theme" }

/**
 * The theme screen: choose light mode, dark mode, or the device's setting.
 *
 * This page stays a server component, so it can export `metadata` and ship
 * no JavaScript of its own. Only the choices (`ThemeChoice`) run in the
 * browser, because they read and change the saved theme.
 *
 * Layout: the lamp sits above the text on upright screens, and beside it on
 * wide screens and sideways phones (`landscape:`), where stacking would push
 * Continue off the screen.
 */
export default function ThemeScreen(): React.JSX.Element {
  return (
    <OnboardingShell className="lg:gap-16 landscape:flex-row landscape:gap-12">
      <LampMark />

      <div className="flex w-full max-w-96 flex-col gap-5">
        <div className="space-y-2">
          {/* Centred on phones like steps 4 to 7, left-aligned beside the
              lamp on wide screens. */}
          <h1 className="text-center text-2xl font-medium tracking-wide text-foreground lg:text-left landscape:text-left">
            Choose your theme
          </h1>
          <p className="text-center text-sm leading-6 text-muted-foreground lg:text-left landscape:text-left">
            Select your preferred theme. You can always change this later in
            settings.
          </p>
        </div>

        <ThemeChoice />
      </div>
    </OnboardingShell>
  )
}
