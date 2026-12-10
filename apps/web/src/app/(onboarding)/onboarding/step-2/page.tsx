import type { Metadata } from "next"
import { Caveat_Brush } from "next/font/google"
import Link from "next/link"
import { ViewTransition } from "react"

import { OnboardingShell } from "@/app/(onboarding)/_components/onboarding-shell"
import LogoMark from "@/components/assets/logo"
import { buttonVariants } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"

export const metadata: Metadata = { title: "Welcome" }

// Hand-painted lettering for "T3allim Darija".
const brush = Caveat_Brush({ subsets: ["latin"], weight: "400" })

// One file holds every piece of the drawing and is coloured by CSS, so light
// and dark mode can never differ in shape. Edit artwork/welcome-scene.svg,
// then run `pnpm svg:optimize`.
const scene = "/assets/images/welcome-scene.svg"

/**
 * A painted Chefchaouen alley with the logo under a vine arch, next to the
 * wall that carries the copy. The two are stacked on upright screens and side
 * by side on wide ones. Themes only change colours, never the layout.
 */
export default function WelcomeScreen(): React.JSX.Element {
  return (
    <OnboardingShell className="theme-chefchaouen flex-col items-stretch gap-0 self-stretch p-0 sm:p-0 lg:flex-col lg:gap-0 lg:p-0 landscape:flex-row lg:landscape:flex-row">
      {/* Scene. It is a size container, so the drawing and the logo can use
          the drawing's own units. `min-w-0` keeps both halves equally wide, so
          they share one unit and the vine lines up across them. */}
      <div className="[container-type:size] relative isolate min-h-52 min-w-0 flex-1 overflow-clip">
        {/* Stage: the drawing at a size that covers the box. Spare height is
            cut at the stairs. Upright screens centre it; wide screens pin it
            to the text wall, so the arch's foot meets the vine there. */}
        <div className="absolute top-0 left-1/2 -z-10 h-[calc(var(--scene-unit)*800)] w-[calc(var(--scene-unit)*660)] -translate-x-1/2 landscape:right-0 landscape:left-auto landscape:translate-x-0">
          <svg
            aria-hidden="true"
            viewBox="0 0 660 800"
            className="chefchaouen-sky size-full"
          >
            {/* Safari looks for gradients in the page, not in the drawing file,
              so the glows of the moon, sun and lantern are defined here too. */}
            <defs>
              <radialGradient id="glow">
                <stop offset="0" stopColor="#ffd479" stopOpacity=".75" />
                <stop offset="1" stopColor="#ffb347" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="halo">
                <stop offset="0" stopColor="#fff6d8" stopOpacity=".55" />
                <stop offset="1" stopColor="#fff6d8" stopOpacity="0" />
              </radialGradient>
            </defs>
            <use href={`${scene}#sky-alley`} />
            {/* Wide screens show the moon or sun above the text wall instead. */}
            <g transform="translate(486 158) scale(0.7)">
              <use
                href={`${scene}#sky-light`}
                className="tall-landscape:hidden"
              />
            </g>
            <use href={`${scene}#alley`} />
            <use href={`${scene}#arch`} />
          </svg>
          {/* The logo is centred on the stage, under the middle of the arch. */}
          <div className="absolute inset-x-0 top-[calc(var(--scene-unit)*82)] flex justify-center">
            <ViewTransition name="darija-genie-logo" share="logo-morph">
              <LogoMark
                className="h-[calc(var(--scene-unit)*136)] w-auto"
                priority
              />
            </ViewTransition>
          </div>
        </div>
      </div>

      {/* Copy. It is a container so the lettering can scale to its width. On
          tall landscape screens the padding keeps it below the vine on the
          wall: 235 drawing units, written in viewport units because this box
          is not a size container. Each half is 50vw wide, so one unit is
          max(50vw / 660, 100dvh / 800). */}
      <div className="@container relative isolate flex min-w-0 flex-col gap-4 bg-(--wall-paint) px-6 pt-4 pb-8 landscape:flex-1 landscape:justify-center lg:landscape:px-16 tall-landscape:pt-[max(17.8vw,29.4dvh)]">
        {/* Uneven brushed edge where the paint meets the stairs. It overlaps
            the wall by 1px so no seam shows. */}
        <svg
          aria-hidden="true"
          viewBox="0 0 390 28"
          preserveAspectRatio="none"
          className="absolute bottom-[calc(100%-1px)] left-0 h-7 w-full fill-(--wall-paint) landscape:hidden"
        >
          <path d="M0 20C30 4 52 26 88 14S140 0 176 16S236 26 268 8S340 22 390 2V28H0Z" />
        </svg>
        {/* Sky and vine above the text wall, so both halves form one street. */}
        <div className="[container-type:size] absolute inset-0 -z-10 hidden overflow-clip tall-landscape:block">
          <svg
            aria-hidden="true"
            viewBox="0 0 660 800"
            preserveAspectRatio="xMinYMin slice"
            className="chefchaouen-sky absolute inset-0 size-full"
          >
            <use href={`${scene}#sky-wall`} />
            <g transform="translate(320 92)">
              <use href={`${scene}#sky-light`} />
            </g>
            <rect y="190" width="660" height="610" fill="var(--wall-paint)" />
            {/* Shade where the alley turns the corner, then the wall's top. */}
            <rect
              y="199"
              width="26"
              height="601"
              fill="#0a1030"
              opacity=".08"
            />
            <rect y="177" width="660" height="22" fill="var(--scene-cope)" />
            <use href={`${scene}#wall-vine`} />
          </svg>
          <svg
            aria-hidden="true"
            viewBox="0 0 160 150"
            className="absolute right-0 bottom-0 h-[calc(var(--scene-unit)*150)]"
          >
            <use href={`${scene}#corner-pots`} />
          </svg>
        </div>

        <p
          lang="ary-Latn"
          className={cn(
            brush.className,
            "text-[clamp(2.5rem,0.5rem+16cqi,4.5rem)] leading-none text-foreground"
          )}
        >
          T3allim Darija
        </p>
        <h1 className="max-w-[22ch] text-[clamp(1.5rem,0.75rem+4vw,2rem)] leading-tight font-bold tracking-tight text-balance text-foreground">
          Learn Moroccan Darija with DarijaGenie
        </h1>
        <p className="max-w-110 text-lg leading-7 text-pretty text-muted-foreground">
          A friendly way to build your Darija listening and reading skills.
        </p>
        <div className="flex flex-col sm:items-start">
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
