"use client"

import { useRouter } from "next/navigation"

import {
  setStoredPreference,
  useStoredPreference,
} from "@/components/preference-selector"
import { Button } from "@workspace/ui/components/button"

import { fontSizeArtwork } from "@/app/(onboarding)/_components/font-size-artwork"
import { OnboardingArtwork } from "@/app/(onboarding)/_components/onboarding-artwork"
import { scriptArtwork } from "@/app/(onboarding)/_components/script-artwork"

import {
  ArrowRightIcon,
  CheckIcon,
  MessageIcon,
} from "@/components/icons"

type PreferenceKind = "fontSize" | "script" | "interaction"

const configs = {
  fontSize: {
    heading: "Choose your font size",
    description:
      "Pick the dialogue text size that is most comfortable to read.",
    storageKey: "darija-genie:font-size",
    fallback: "medium",
    multiple: false,
    // A picture instead of the round icon (Figma: Font size screen, B).
    artwork: fontSizeArtwork,
    options: [
      {
        value: "small",
        label: "Small",
        detail: "Compact",
        preview: "text-base",
      },
      {
        value: "medium",
        label: "Medium",
        detail: "Comfortable",
        preview: "text-xl",
      },
      {
        value: "large",
        label: "Large",
        detail: "Extra readable",
        preview: "text-2xl",
      },
    ],
  },
  script: {
    heading: "Choose your script",
    description:
      "Choose the script you'd like to use for learning Darija. You can change it later.",
    storageKey: "darija-genie:text-script",
    fallback: "latin",
    multiple: false,
    // A picture instead of the round icon (Figma: Script screen, B).
    artwork: scriptArtwork,
    options: [
      {
        value: "latin",
        label: "Latin",
        detail: "Darija in Latin letters",
        preview: "text-xl",
      },
      {
        value: "arabic",
        label: "Arabic",
        detail: "الدارجة بالحروف العربية",
        preview: "text-2xl",
      },
    ],
  },
  interaction: {
    heading: "Choose your interaction mode",
    description:
      "Choose how you want to interact with Darija Genie. You can enable both.",
    storageKey: "darija-genie:interaction-modes",
    fallback: "text",
    multiple: true,
    options: [
      {
        value: "text",
        label: "Text",
        detail: "Type and read messages",
        preview: "text-xl",
      },
      {
        value: "audio",
        label: "Audio",
        detail: "Speak and listen",
        preview: "text-xl",
      },
    ],
  },
} as const

export default function PreferenceScreen({
  kind,
  nextHref,
}: {
  kind: PreferenceKind
  nextHref: string
}): React.JSX.Element {
  const router = useRouter()
  const config = configs[kind]
  const storedValue = useStoredPreference(config.storageKey, config.fallback)
  const selectedValues = storedValue.split(",").filter(Boolean)

  function select(value: string): void {
    if (!config.multiple) {
      setStoredPreference(config.storageKey, value)
      return
    }

    const selected = selectedValues.includes(value)
    const nextValues = selected
      ? selectedValues.filter((item) => item !== value)
      : [...selectedValues, value]

    if (nextValues.length > 0) {
      setStoredPreference(config.storageKey, nextValues.join(","))
    }
  }

  return (
    <main className="flex min-h-svh items-center justify-center bg-background px-6 py-10 text-foreground">
      <div className="flex w-full max-w-4xl flex-col items-center gap-10 lg:flex-row lg:justify-center lg:gap-16">
        {"artwork" in config ? (
          // The height follows the screen, like the theme screen's lamp:
          // clamp(min, preferred, max), where dvh is the visible height.
          // - Stacked (phones, tablets): 30% of the height, 128–300px, so
          //   the choices below still fit.
          // - Beside the choices (lg, 1024px and up): 70%, up to 560px.
          // The width follows from the picture's shape.
          <OnboardingArtwork
            artwork={config.artwork}
            className="h-[clamp(8rem,30dvh,18.75rem)] w-auto lg:h-[clamp(16rem,70dvh,35rem)]"
          />
        ) : (
          // The interaction screen has no picture yet, so it keeps its icon.
          <div className="flex size-44 shrink-0 items-center justify-center rounded-full bg-info text-primary shadow-sm md:size-52">
            <MessageIcon
              aria-hidden="true"
              className="size-20 md:size-24"
              strokeWidth={1.4}
            />
          </div>
        )}

        <section className="w-full max-w-md">
          <h1 className="text-center text-2xl font-medium tracking-wide text-foreground md:text-left">
            {config.heading}
          </h1>
          <p className="mt-3 text-center text-sm leading-6 text-muted-foreground md:text-left">
            {config.description}
          </p>

          <div
            className="mt-7 flex flex-col gap-3"
            role="group"
            aria-label={config.heading}
          >
            {config.options.map((option) => {
              const selected = selectedValues.includes(option.value)

              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => select(option.value)}
                  className={`flex min-h-16 items-center gap-4 rounded-2xl border bg-card px-4 py-3 text-left shadow-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
                    selected
                      ? "border-primary ring-1 ring-primary"
                      : "border-border"
                  }`}
                >
                  <span
                    className={`flex size-11 shrink-0 items-center justify-center rounded-xl bg-info font-[family-name:var(--font-simplified-arabic)] font-semibold text-primary ${option.preview}`}
                  >
                    {kind === "script" && option.value === "arabic"
                      ? "ع"
                      : kind === "interaction"
                        ? option.value === "audio"
                          ? "♫"
                          : "Aa"
                        : "A"}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium text-foreground">
                      {option.label}
                    </span>
                    <span
                      className="mt-0.5 block text-xs text-muted-foreground"
                      dir={
                        kind === "script" && option.value === "arabic"
                          ? "rtl"
                          : undefined
                      }
                    >
                      {option.detail}
                    </span>
                  </span>
                  <span
                    className={`flex size-5 shrink-0 items-center justify-center rounded-full border ${
                      selected
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-input"
                    }`}
                    aria-hidden="true"
                  >
                    {selected ? (
                      <CheckIcon aria-hidden="true" className="size-3.5" />
                    ) : null}
                  </span>
                </button>
              )
            })}
          </div>

          <Button
            type="button"
            onClick={() => router.push(nextHref)}
            className="mt-7 h-auto min-h-12 w-full rounded-full"
          >
            Continue <ArrowRightIcon aria-hidden="true" className="size-4" />
          </Button>
        </section>
      </div>
    </main>
  )
}
