"use client"

import { useRouter } from "next/navigation"

import {
  setStoredPreference,
  useStoredPreference,
} from "@/components/preference-selector"
import { Button } from "@workspace/ui/components/button"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@workspace/ui/components/toggle-group"
import { cn } from "@workspace/ui/lib/utils"

import { fontSizeArtwork } from "@/app/(onboarding)/_components/font-size-artwork"
import { interactionArtwork } from "@/app/(onboarding)/_components/interaction-artwork"
import { OnboardingArtwork } from "@/app/(onboarding)/_components/onboarding-artwork"
import { scriptArtwork } from "@/app/(onboarding)/_components/script-artwork"

import {
  ArrowRightIcon,
  CheckIcon,
  MessageIcon,
  MicIcon,
} from "@/components/icons"

type PreferenceKind = "fontSize" | "script" | "interaction"

// The calligraphy pictures are tall and narrow, so they can be 560px high
// beside the choices.
const tallArtworkHeight = "lg:h-[clamp(16rem,70dvh,35rem)]"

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
    artworkHeight: tallArtworkHeight,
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
    artworkHeight: tallArtworkHeight,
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
    // A picture instead of the round icon (Figma: Interaction screen).
    artwork: interactionArtwork,
    // Nearly square, so it is wider than the others at the same height. 387px
    // high is 384px wide, which leaves the choices their full width.
    artworkHeight: "lg:h-[clamp(16rem,70dvh,24.1875rem)]",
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

  // Receives every option that would be chosen after the press. An empty list
  // means the last chosen one was pressed again: keep it, so there is always a
  // choice.
  function select(nextValues: string[]): void {
    if (nextValues.length > 0) {
      setStoredPreference(config.storageKey, nextValues.join(","))
    }
  }

  return (
    <main className="flex min-h-svh items-center justify-center bg-background px-6 py-10 text-foreground">
      <div className="flex w-full max-w-4xl flex-col items-center gap-10 lg:flex-row lg:justify-center lg:gap-16">
        {/* The height follows the screen, like the theme screen's lamp:
            clamp(min, preferred, max), where dvh is the visible height.
            - Stacked (phones, tablets): 30% of the height, 128–300px, so
              the choices below still fit.
            - Beside the choices (lg, 1024px and up): 70%, up to each
              picture's own limit (`artworkHeight`).
            The width follows from the picture's shape. */}
        <OnboardingArtwork
          artwork={config.artwork}
          className={cn(
            "h-[clamp(8rem,30dvh,18.75rem)] w-auto",
            config.artworkHeight
          )}
        />

        <section className="w-full max-w-md">
          <h1 className="text-center text-2xl font-medium tracking-wide text-foreground md:text-left">
            {config.heading}
          </h1>
          <p className="mt-3 text-center text-sm leading-6 text-muted-foreground md:text-left">
            {config.description}
          </p>

          <ToggleGroup
            aria-label={config.heading}
            orientation="vertical"
            variant="card"
            size="card"
            multiple={config.multiple}
            value={selectedValues}
            onValueChange={select}
            className="mt-7 w-full gap-3"
          >
            {config.options.map((option) => {
              const selected = selectedValues.includes(option.value)

              return (
                <ToggleGroupItem
                  key={option.value}
                  value={option.value}
                  className="min-h-16"
                >
                  <span
                    className={`flex size-11 shrink-0 items-center justify-center rounded-xl bg-info font-[family-name:var(--font-simplified-arabic)] font-semibold text-primary ${option.preview}`}
                  >
                    {kind === "interaction" ? (
                      // The same two icons as Settings → Interaction.
                      option.value === "audio" ? (
                        <MicIcon aria-hidden="true" className="size-5" />
                      ) : (
                        <MessageIcon aria-hidden="true" className="size-5" />
                      )
                    ) : kind === "script" && option.value === "arabic" ? (
                      "ع"
                    ) : (
                      "A"
                    )}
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
                </ToggleGroupItem>
              )
            })}
          </ToggleGroup>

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
