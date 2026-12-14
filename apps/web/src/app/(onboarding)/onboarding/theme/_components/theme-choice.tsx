"use client"

import * as React from "react"
import { flushSync } from "react-dom"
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

// How the new theme is revealed: a circle growing from where the visitor
// pressed. 700ms reads as deliberate without making anyone wait; the curve
// starts and ends gently.
const revealDuration = 700
const revealEasing = "ease-in-out"

/**
 * Where the visitor pressed. `event.detail` counts the clicks; it is 0 when
 * the "click" came from the keyboard (Space or Enter), which has no pointer
 * position, so the middle of the pressed card stands in for it.
 */
function pressPoint(event: React.MouseEvent<HTMLButtonElement>): {
  x: number
  y: number
} {
  if (event.detail > 0) {
    return { x: event.clientX, y: event.clientY }
  }
  const box = event.currentTarget.getBoundingClientRect()
  return { x: box.left + box.width / 2, y: box.top + box.height / 2 }
}

/**
 * Where the circle starts: the screen corner nearest the press. Starting in
 * a corner, the new theme sweeps across the whole screen in one direction,
 * instead of bursting out of the middle of a card.
 */
function revealOrigin(event: React.MouseEvent<HTMLButtonElement>): {
  x: number
  y: number
} {
  const press = pressPoint(event)
  return {
    x: press.x < window.innerWidth / 2 ? 0 : window.innerWidth,
    y: press.y < window.innerHeight / 2 ? 0 : window.innerHeight,
  }
}

// The reveal that is running now. If a second one starts before the first
// ends (a quick key press), only the newest may remove the page marker.
let currentReveal: ViewTransition | null = null

/**
 * Applies a theme, revealing it in a circle from the screen corner nearest
 * to where the visitor pressed:
 * 1. The browser snapshots the page in the old theme.
 * 2. Our callback switches the theme.
 * 3. It snapshots the new page, and shows the new snapshot on top of the
 *    old one as ::view-transition-new(root).
 * 4. We animate that top snapshot's clip-path from a dot in that corner to
 *    a circle reaching the opposite corner, so the new theme sweeps across.
 * The live page sits underneath, already in the new theme, and shows once
 * the snapshots are removed at the end.
 *
 * It lives outside the component, and gets `setTheme` passed in, because it
 * has side effects (it writes to <html> and to `currentReveal`). React's lint
 * rules assume code inside a component may run while rendering, which must
 * have none; out here it is plainly an event handler.
 */
function revealTheme(
  value: string,
  event: React.MouseEvent<HTMLButtonElement>,
  setTheme: (theme: string) => void
): void {
  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches
  // Feature check: browsers without the View Transitions API, and visitors
  // who ask for less motion, get the new theme at once instead.
  if (typeof document.startViewTransition !== "function" || reduceMotion) {
    setTheme(value)
    return
  }

  const { x, y } = revealOrigin(event)
  // Distance to the farthest screen corner, so the final circle covers the
  // whole screen wherever it started.
  const radius = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y)
  )

  const root = document.documentElement
  // Switches off the browser's default cross-fade (see globals.css).
  root.dataset.themeReveal = ""

  const transition = document.startViewTransition(() => {
    // next-themes puts the new class on <html> in a React effect, after
    // rendering. flushSync makes React render, commit and run that effect
    // before returning, so the class is in place when the browser takes
    // its "after" snapshot.
    flushSync(() => setTheme(value))
  })
  currentReveal = transition

  transition.ready
    .then(() => {
      root.animate(
        {
          clipPath: [
            `circle(0px at ${x}px ${y}px)`,
            `circle(${radius}px at ${x}px ${y}px)`,
          ],
        },
        {
          duration: revealDuration,
          easing: revealEasing,
          // Animates the snapshot of the new page, not the page itself.
          pseudoElement: "::view-transition-new(root)",
        }
      )
    })
    // `ready` rejects if a newer reveal replaces this one before it starts;
    // the newer one then does the animating.
    .catch(() => undefined)

  // `finished` settles when the snapshots are gone, whether the reveal ran
  // to the end or was replaced.
  const cleanUp = (): void => {
    if (currentReveal === transition) {
      delete root.dataset.themeReveal
      currentReveal = null
    }
  }
  transition.finished.then(cleanUp, cleanUp)
}

/** Never changes; only lets `useSyncExternalStore` tell server from browser. */
function subscribeToNothing(): () => void {
  return () => undefined
}

/**
 * The theme screen's choices: picking one applies it to the whole app at once,
 * so visitors see it before moving on. Continue then opens the font size
 * screen, as the font size, script and interaction screens do.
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
              onClick={(event) => {
                // Choosing the theme already in use changes nothing.
                if (value !== theme) {
                  revealTheme(value, event, setTheme)
                }
              }}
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
        onClick={() => router.push("/onboarding/font-size")}
        className="h-auto min-h-12 w-full rounded-full"
      >
        Continue <ArrowRightIcon aria-hidden="true" className="size-4" />
      </Button>
    </>
  )
}
