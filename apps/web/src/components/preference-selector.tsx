"use client"

import * as React from "react"

import { Alert, AlertDescription } from "@workspace/ui/components/alert"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@workspace/ui/components/toggle-group"

import {
  CheckIcon,
  MessageIcon,
  MicIcon,
  type AppIcon,
} from "@/components/icons"
import {
  loadProfileSnapshot,
  saveProfileSnapshotFromLocalPreferences,
} from "@/lib/local-retention"

type PreferenceKind = "script" | "interaction" | "fontSize"

interface PreferenceOption {
  value: string
  title: string
  description: string
  icon?: AppIcon
  monogram?: string
}

const preferenceConfigs: Record<
  PreferenceKind,
  {
    heading: string
    subtitle: string
    storageKey: string
    defaultValues: readonly string[]
    multiple: boolean
    options: readonly PreferenceOption[]
  }
> = {
  script: {
    heading: "Text script",
    subtitle: "Choose how Darija text is displayed",
    storageKey: "darija-genie:text-script",
    defaultValues: ["latin"],
    multiple: false,
    options: [
      {
        value: "arabic",
        title: "Arabic",
        description: "Display Text in Arabic script",
        monogram: "ع",
      },
      {
        value: "latin",
        title: "Latin",
        description: "Display Text in Latin script",
        monogram: "Aa",
      },
    ],
  },
  interaction: {
    heading: "Interaction mode",
    subtitle: "Choose how you interact with the Darija chatbot",
    storageKey: "darija-genie:interaction-modes",
    defaultValues: ["text"],
    multiple: true,
    options: [
      {
        value: "audio",
        title: "Audio",
        description: "Interact with the chatbot in Audio",
        icon: MicIcon,
      },
      {
        value: "text",
        title: "Text",
        description: "Interact with the chatbot in Text",
        icon: MessageIcon,
      },
    ],
  },
  fontSize: {
    heading: "Font size",
    subtitle: "Choose a comfortable size for dialogue text",
    storageKey: "darija-genie:font-size",
    defaultValues: ["medium"],
    multiple: false,
    options: [
      {
        value: "small",
        title: "Small",
        description: "Compact dialogue text",
        monogram: "A",
      },
      {
        value: "medium",
        title: "Medium",
        description: "Comfortable dialogue text",
        monogram: "A",
      },
      {
        value: "large",
        title: "Large",
        description: "Extra readable dialogue text",
        monogram: "A",
      },
    ],
  },
}

const preferenceChangeEvent = "darija-genie:preference-change"

function subscribe(listener: () => void): () => void {
  window.addEventListener("storage", listener)
  window.addEventListener(preferenceChangeEvent, listener)

  return () => {
    window.removeEventListener("storage", listener)
    window.removeEventListener(preferenceChangeEvent, listener)
  }
}

function readStoredValue(key: string, fallback: string): string {
  return window.localStorage.getItem(key) ?? fallback
}

export function useStoredPreference(key: string, fallback: string): string {
  return React.useSyncExternalStore(
    subscribe,
    () => readStoredValue(key, fallback),
    () => fallback
  )
}

export function setStoredPreference(key: string, value: string): void {
  window.localStorage.setItem(key, value)
  saveProfileSnapshotFromLocalPreferences()
  window.dispatchEvent(new Event(preferenceChangeEvent))
}

function SelectionBox({
  selected,
  desktop = false,
}: {
  selected: boolean
  desktop?: boolean
}): React.JSX.Element {
  const sizeClassName = desktop ? "size-5" : "size-4"

  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center rounded-[4px] border shadow-xs ${sizeClassName} ${
        selected
          ? "border-primary bg-primary text-primary-foreground"
          : "border-input bg-card"
      }`}
    >
      {/* Drawn in the text colour, so the tick stays clear on both the
          terracotta and the pale-blue main colour. */}
      {selected ? (
        <CheckIcon className="size-[11px]" strokeWidth={2.4} />
      ) : null}
    </span>
  )
}

export default function PreferenceSelector({
  kind,
}: {
  kind: PreferenceKind
}): React.JSX.Element {
  React.useEffect(() => {
    const snapshot = loadProfileSnapshot()
    if (!snapshot) return

    const entries = [
      ["darija-genie:text-script", snapshot.preferences.script],
      ["darija-genie:interaction-modes", snapshot.preferences.interactionModes],
      ["darija-genie:font-size", snapshot.preferences.fontSize],
    ] as const

    let updated = false
    for (const [key, value] of entries) {
      if (window.localStorage.getItem(key) !== value) {
        window.localStorage.setItem(key, value)
        updated = true
      }
    }

    if (updated) {
      window.dispatchEvent(new Event(preferenceChangeEvent))
    }
  }, [])

  const config = preferenceConfigs[kind]
  const fallbackValue = config.defaultValues.join(",")
  const storedValue = useStoredPreference(config.storageKey, fallbackValue)
  const selectedValues = storedValue.split(",").filter(Boolean)

  // Receives every option that would be chosen after the press. An empty list
  // means the last chosen one was pressed again: keep it, so there is always a
  // choice.
  function choose(nextValues: string[]): void {
    if (nextValues.length > 0) {
      setStoredPreference(config.storageKey, nextValues.join(","))
    }
  }

  return (
    <>
      <ToggleGroup
        aria-label={config.heading}
        orientation="vertical"
        multiple={config.multiple}
        value={selectedValues}
        onValueChange={choose}
        className="mx-auto mt-[27px] w-full max-w-[402px] gap-0 md:hidden"
      >
        {config.options.map((option) => {
          const selected = selectedValues.includes(option.value)

          return (
            <ToggleGroupItem
              key={option.value}
              value={option.value}
              className="h-[66px] w-full items-start justify-start gap-3 rounded-none border-x border-t border-border bg-muted p-3 text-left font-normal whitespace-normal last:border-b"
            >
              <span className="min-w-0 flex-1">
                <span className="block font-[family-name:var(--font-inter)] text-sm leading-5 text-foreground">
                  {option.title}
                </span>
                <span className="mt-1.5 block font-[family-name:var(--font-inter)] text-xs leading-4 text-muted-foreground">
                  {option.description}
                </span>
              </span>
              <span className="pt-0.5">
                <SelectionBox selected={selected} />
              </span>
            </ToggleGroupItem>
          )
        })}
      </ToggleGroup>

      <section className="mx-auto hidden w-full max-w-2xl px-5 pt-6 pb-10 md:block">
        <div>
          <h2 className="font-[family-name:var(--font-sans)] text-xl leading-7 font-bold text-foreground">
            {config.heading}
          </h2>
          <p className="mt-0.5 font-[family-name:var(--font-inter)] text-sm leading-5 text-muted-foreground">
            {config.subtitle}
          </p>
        </div>

        <ToggleGroup
          variant="card"
          size="card"
          aria-label={config.heading}
          orientation="vertical"
          multiple={config.multiple}
          value={selectedValues}
          onValueChange={choose}
          className="mt-6 w-full gap-3"
        >
          {config.options.map((option) => {
            const selected = selectedValues.includes(option.value)

            return (
              <ToggleGroupItem
                key={option.value}
                value={option.value}
                className="h-[90px] w-full p-4"
              >
                <span
                  className={`flex size-14 shrink-0 items-center justify-center rounded-xl ${
                    selected ? "bg-primary" : "bg-muted"
                  }`}
                >
                  {option.icon ? (
                    <option.icon
                      aria-hidden="true"
                      className={`size-6 ${selected ? "text-primary-foreground" : "text-muted-foreground"}`}
                    />
                  ) : (
                    <span
                      className={`font-[family-name:var(--font-inter)] font-semibold ${
                        kind === "fontSize" && option.value === "small"
                          ? "text-sm"
                          : kind === "fontSize" && option.value === "large"
                            ? "text-2xl"
                            : "text-lg"
                      } ${
                        selected
                          ? "text-primary-foreground"
                          : "text-muted-foreground"
                      }`}
                    >
                      {option.monogram}
                    </span>
                  )}
                </span>

                <span className="min-w-0 flex-1">
                  <span className="block font-[family-name:var(--font-inter)] text-base leading-6 font-medium text-foreground">
                    {option.title}
                  </span>
                  <span className="mt-0.5 block font-[family-name:var(--font-inter)] text-xs leading-4 text-muted-foreground">
                    {option.description}
                  </span>
                </span>

                <SelectionBox selected={selected} desktop />
              </ToggleGroupItem>
            )
          })}
        </ToggleGroup>

        {kind === "interaction" ? (
          <Alert
            // "note", because it is always there: nothing to interrupt with.
            role="note"
            variant="info"
            className="mt-6 rounded-xl"
          >
            <MicIcon aria-hidden="true" />
            <AlertDescription className="font-[family-name:var(--font-inter)] text-xs leading-[19.5px]">
              You can enable <strong className="font-bold">both</strong> modes
              at once. Audio mode requires microphone access.
            </AlertDescription>
          </Alert>
        ) : null}
      </section>
    </>
  )
}
