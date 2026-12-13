"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { useTheme } from "next-themes"

import { Button, buttonVariants } from "@workspace/ui/components/button"

import {
  ArrowRightIcon,
  DeviceIcon,
  MoonIcon,
  SunIcon,
} from "@/components/icons"

/**
 * The three choices, in the order Tab visits them. The values are the ones
 * next-themes saves, the same ones Settings → Theme reads, so a choice made
 * here shows up there.
 */
const themeChoices = [
  { value: "light", label: "Light Mode", Icon: SunIcon },
  { value: "dark", label: "Dark Mode", Icon: MoonIcon },
  // "system" follows the phone's or computer's setting, and keeps following
  // it when that setting changes.
  { value: "system", label: "Match my device", Icon: DeviceIcon },
] as const

// The original pill design of this screen, kept as it was: the chosen pill
// is filled in the main colour (as "Light Mode" always was), the others are
// outlined (as "Dark Mode" always was). `h-auto min-h-12` replaces the
// buttonVariants heights (36 and 40px) with at least 48px, easy to tap.
const pill =
  "flex h-auto min-h-12 items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-medium"
const chosenPill = `${pill} bg-primary text-primary-foreground shadow-md hover:bg-primary/90`
const otherPill = `${pill} border border-border bg-card text-card-foreground shadow-sm hover:bg-muted`

/** Never changes; only lets `useSyncExternalStore` tell server from browser. */
function subscribeToNothing(): () => void {
  return () => undefined
}

/**
 * Step 3's choices: picking one applies it to the whole app at once, so
 * visitors see it before moving on. Continue then opens step 4, as on steps
 * 4 to 6.
 */
export default function ThemeChoice(): React.JSX.Element {
  const router = useRouter()
  const { theme, setTheme } = useTheme()

  // The saved choice lives in the browser's storage, which the server can't
  // read. Until the page is running in the browser, mark nothing as chosen,
  // so the server's page and the browser's first render agree (otherwise
  // React reports a hydration mismatch).
  const inBrowser = React.useSyncExternalStore(
    subscribeToNothing,
    () => true,
    () => false
  )
  const chosen = inBrowser ? theme : undefined

  return (
    <div className="flex flex-col gap-3">
      <div role="group" aria-label="Theme" className="flex flex-col gap-3">
        {themeChoices.map(({ value, label, Icon }) => {
          const selected = chosen === value

          return (
            <button
              key={value}
              type="button"
              // Screen readers announce this as "pressed" or "not pressed".
              aria-pressed={selected}
              onClick={() => setTheme(value)}
              // variant: null keeps buttonVariants' shared focus ring and
              // disabled styles, without its colours.
              className={buttonVariants({
                variant: null,
                className: selected ? chosenPill : otherPill,
              })}
            >
              <Icon aria-hidden="true" />
              {label}
            </button>
          )
        })}
      </div>

      {/* Waits for Continue, so visitors can try each theme first. */}
      <Button
        type="button"
        onClick={() => router.push("/onboarding/step-4")}
        className="h-auto min-h-12 w-full rounded-full"
      >
        Continue <ArrowRightIcon aria-hidden="true" className="size-4" />
      </Button>
    </div>
  )
}
