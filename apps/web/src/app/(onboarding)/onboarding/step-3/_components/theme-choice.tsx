"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { useTheme } from "next-themes"

import { Button } from "@workspace/ui/components/button"

import {
  ArrowRightIcon,
  CheckIcon,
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
  { value: "light", label: "Light", Icon: SunIcon },
  { value: "dark", label: "Dark", Icon: MoonIcon },
  // "system" follows the phone's or computer's setting, and keeps following
  // it when that setting changes.
  { value: "system", label: "Match my device", Icon: DeviceIcon },
] as const

/** Never changes; only lets `useSyncExternalStore` tell server from browser. */
function subscribeToNothing(): () => void {
  return () => undefined
}

/**
 * Step 3's choices: picking one applies it to the whole app at once, so
 * visitors see it before moving on. Continue then opens step 4, as on steps
 * 4 to 6.
 *
 * Layout: the choices stack on upright screens, and sit in a row of three on
 * landscape screens, where stacking them would push Continue off a sideways
 * phone.
 */
export default function ThemeChoice(): React.JSX.Element {
  const router = useRouter()
  const { theme, setTheme } = useTheme()

  // The saved choice lives in the browser's storage, which the server can't
  // read. Until the page is running in the browser, mark nothing as chosen,
  // so the server's page and the browser's first render agree.
  const inBrowser = React.useSyncExternalStore(
    subscribeToNothing,
    () => true,
    () => false
  )
  const chosen = inBrowser ? theme : undefined

  return (
    <>
      <div
        role="group"
        aria-label="Theme"
        className="grid w-full grid-cols-1 gap-2 landscape:grid-cols-3"
      >
        {themeChoices.map(({ value, label, Icon }) => {
          const selected = chosen === value

          return (
            <button
              key={value}
              type="button"
              // Screen readers announce this as "pressed" or "not pressed".
              aria-pressed={selected}
              onClick={() => setTheme(value)}
              // At least 48px tall, so it is easy to tap. The chosen one gets
              // a main-colour border, like the choices on steps 4 to 6.
              // In the landscape row the grid makes all three tiles equally
              // tall; justify-between then pins the icon to the top and the
              // tick to the bottom, so the ticks line up even though "Match
              // my device" wraps to two lines.
              className={`flex min-h-12 items-center gap-3 rounded-2xl border bg-card px-4 py-2 text-left shadow-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring landscape:flex-col landscape:justify-between landscape:gap-1.5 landscape:px-2 landscape:py-3 landscape:text-center ${
                selected
                  ? "border-primary ring-1 ring-primary"
                  : "border-border"
              }`}
            >
              <Icon
                aria-hidden="true"
                className="size-5 shrink-0 text-primary"
              />
              <span className="min-w-0 flex-1 text-sm font-medium text-foreground landscape:flex-none">
                {label}
              </span>
              {/* A tick in a circle repeats the mark for people who can't
                  tell the border colours apart. */}
              <span
                aria-hidden="true"
                className={`flex size-5 shrink-0 items-center justify-center rounded-full border ${
                  selected
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-input"
                }`}
              >
                {selected ? <CheckIcon className="size-3.5" /> : null}
              </span>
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
    </>
  )
}
