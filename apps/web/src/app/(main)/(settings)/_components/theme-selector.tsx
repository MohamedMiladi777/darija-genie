"use client"

import Image from "next/image"
import * as React from "react"
import { useTheme } from "next-themes"

import { CheckIcon } from "@/components/icons"

type ThemeChoice = "light" | "dark" | "system"

const themeChoices = [
  {
    value: "light",
    label: "Light",
    icon: "/assets/settings/sun.svg",
  },
  {
    value: "dark",
    label: "Dark",
    icon: "/assets/settings/moon.svg",
  },
  {
    value: "system",
    label: "System",
    icon: "/assets/settings/monitor.svg",
  },
] as const

function subscribeToHydration(): () => void {
  return () => undefined
}

/**
 * A tiny drawing of the app in one theme. The `light` or `dark` class on the
 * outer box switches every palette colour inside it to that theme, so the
 * "Dark" preview stays dark even while the rest of the page is light, and the
 * other way round.
 */
function MiniatureContent({
  dark = false,
}: {
  dark?: boolean
}): React.JSX.Element {
  return (
    <div
      className={`${dark ? "dark" : "light"} flex h-full w-full overflow-hidden rounded-[9px] bg-background`}
    >
      {/* Side menu with the logo and three menu items, the first one active. */}
      <div className="w-[31%] shrink-0 bg-sidebar px-2 py-3">
        <div className="mb-3 h-2 w-5 rounded-full bg-sidebar-foreground/85" />
        <div className="space-y-1.5">
          <div className="h-1.5 rounded-full bg-sidebar-primary" />
          <div className="h-1.5 rounded-full bg-sidebar-foreground/20" />
          <div className="h-1.5 rounded-full bg-sidebar-foreground/20" />
        </div>
      </div>
      {/* Page: a header bar, a title line, two cards and a notice. */}
      <div className="min-w-0 flex-1">
        <div className="flex h-7 items-center border-b border-border bg-card px-2">
          <div className="h-1.5 w-9 rounded-full bg-primary/60" />
        </div>
        <div className="space-y-2 p-2">
          <div className="h-2 w-1/2 rounded-full bg-foreground/40" />
          <div className="grid grid-cols-2 gap-1.5">
            <div className="h-8 rounded bg-card shadow-sm" />
            <div className="h-8 rounded bg-card shadow-sm" />
          </div>
          <div className="h-4 rounded bg-info" />
        </div>
      </div>
    </div>
  )
}

function ThemePreview({ theme }: { theme: ThemeChoice }): React.JSX.Element {
  if (theme === "system") {
    return (
      <div className="relative h-full overflow-hidden rounded-[9px]">
        <MiniatureContent />
        <div className="absolute inset-y-0 right-0 w-1/2 overflow-hidden">
          <div className="h-full w-[200%] -translate-x-1/2">
            <MiniatureContent dark />
          </div>
        </div>
        <div className="absolute inset-y-0 left-1/2 w-px bg-border" />
      </div>
    )
  }

  return <MiniatureContent dark={theme === "dark"} />
}

export default function ThemeSelector(): React.JSX.Element {
  const { theme, setTheme } = useTheme()
  const hydrated = React.useSyncExternalStore(
    subscribeToHydration,
    () => true,
    () => false
  )
  const selectedTheme: ThemeChoice =
    hydrated && (theme === "dark" || theme === "system" || theme === "light")
      ? theme
      : "light"

  return (
    <>
      <div>
        <h2 className="font-[family-name:var(--font-lato)] text-xl leading-7 font-bold text-foreground">
          Choose a theme
        </h2>
        <p className="mt-0.5 font-[family-name:var(--font-lato)] text-sm leading-5 text-muted-foreground">
          Select how Darija Genie looks to you.
        </p>
      </div>

      <div className="mt-6 grid grid-cols-3 gap-5">
        {themeChoices.map((choice) => {
          const isSelected = choice.value === selectedTheme

          return (
            <button
              key={choice.value}
              type="button"
              aria-pressed={isSelected}
              onClick={() => setTheme(choice.value)}
              className="min-w-0 text-left outline-none focus-visible:rounded-2xl focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              <span
                className={`block h-[148px] rounded-2xl p-[11px] transition-colors ${
                  isSelected
                    ? "border-[3px] border-primary bg-muted"
                    : "border border-border bg-muted"
                }`}
              >
                <ThemePreview theme={choice.value} />
              </span>

              <span className="mt-3 flex h-5 items-center gap-2 px-0.5">
                <Image
                  src={choice.icon}
                  alt=""
                  width={15}
                  height={15}
                  className="size-[15px] shrink-0 dark:brightness-0 dark:invert"
                />
                <span
                  className={`min-w-0 flex-1 font-[family-name:var(--font-inter)] text-sm leading-5 ${
                    isSelected
                      ? "font-medium text-foreground"
                      : "font-normal text-muted-foreground"
                  }`}
                >
                  {choice.label}
                </span>
                {isSelected ? (
                  <span className="flex size-[18px] shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                    {/* Drawn in the text colour, so the tick stays clear on
                        both the terracotta and the pale-blue main colour. */}
                    <CheckIcon className="size-[11px]" strokeWidth={2.4} />
                  </span>
                ) : (
                  <span className="size-4 shrink-0 rounded-full border border-input" />
                )}
              </span>
            </button>
          )
        })}
      </div>

      <div className="mt-6 flex min-h-11 items-center gap-3 rounded-xl bg-info px-4 py-2">
        <Image
          src="/assets/settings/system-info.svg"
          alt=""
          width={16}
          height={16}
          className="size-4 shrink-0"
        />
        <p className="font-[family-name:var(--font-inter)] text-xs leading-4 text-info-foreground">
          <strong className="font-semibold">System</strong> automatically
          switches between light and dark based on your device settings.
        </p>
      </div>
    </>
  )
}
