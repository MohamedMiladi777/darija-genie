"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  EyeIcon,
  EyeOffIcon,
} from "@/components/icons"

import { Avatar, AvatarFallback } from "@workspace/ui/components/avatar"
import { Button, buttonVariants } from "@workspace/ui/components/button"
import { Progress } from "@workspace/ui/components/progress"
import { cn } from "@workspace/ui/lib/utils"
import {
  getPreviewProgressKey,
  type PreviewCardWord,
  type ScenarioProfile,
  type WordType,
} from "@/lib/scenario-learning-content"
import type { ScenarioId } from "@/lib/scenarios"

const wordTypes: readonly WordType[] = ["noun", "adjective", "verb"]

const typeLabels: Record<WordType, string> = {
  noun: "Nouns",
  adjective: "Adjectives",
  verb: "Verbs",
}

const typeNumbers: Record<WordType, string> = {
  noun: "01",
  adjective: "02",
  verb: "03",
}

export default function ScenarioPreviewMorphingCards({
  scenario,
  profile,
}: {
  scenario: ScenarioId
  profile: ScenarioProfile
}): React.JSX.Element {
  const cards = useMemo(() => profile.words, [profile.words])
  const [activeIndex, setActiveIndex] = useState(0)
  const [showImage, setShowImage] = useState(false)
  const [completed, setCompleted] = useState(false)
  const [departing, setDeparting] = useState<{
    card: PreviewCardWord
    direction: "left" | "right"
  } | null>(null)
  const motionTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const activeCard = cards[activeIndex]!
  const progress = ((activeIndex + 1) / cards.length) * 100

  useEffect(
    () => () => {
      if (motionTimer.current) clearTimeout(motionTimer.current)
    },
    []
  )

  const move = (nextIndex: number) => {
    if (
      nextIndex === activeIndex ||
      nextIndex < 0 ||
      nextIndex >= cards.length ||
      departing
    ) {
      return
    }

    if (motionTimer.current) clearTimeout(motionTimer.current)
    setDeparting({
      card: activeCard,
      direction: nextIndex > activeIndex ? "left" : "right",
    })
    setActiveIndex(nextIndex)
    setShowImage(false)
    motionTimer.current = setTimeout(() => setDeparting(null), 560)
  }

  const finishPreview = () => {
    window.localStorage.setItem(getPreviewProgressKey(scenario), "true")
    setCompleted(true)
  }

  const advance = () => {
    if (activeIndex === cards.length - 1) {
      finishPreview()
      return
    }
    move(activeIndex + 1)
  }

  const selectType = (type: WordType) => {
    const index = cards.findIndex((card) => card.type === type)
    move(index)
  }

  return (
    <section className="mx-auto w-full max-w-[1080px] px-4 pb-24 md:px-8 md:pb-10">
      <div className="mb-4 flex items-end justify-between gap-5 md:mb-5">
        <div>
          <p className="font-[family-name:var(--font-inter)] text-[11px] font-semibold tracking-[0.18em] text-primary uppercase">
            Before the conversation
          </p>
          <h2 className="mt-1 max-w-xl font-[family-name:var(--font-lato)] text-2xl leading-tight font-bold text-foreground md:text-[30px]">
            A small vocabulary goes a long way.
          </h2>
        </div>
        <p className="hidden max-w-[265px] text-right font-[family-name:var(--font-lato)] text-sm leading-5 text-muted-foreground md:block">
          Ten words selected for your first {profile.title.toLowerCase()}{" "}
          exchange.
        </p>
      </div>

      <div className="relative overflow-hidden rounded-[26px] bg-sidebar text-sidebar-foreground shadow-2xl shadow-foreground/15">
        {/* Decorative hairline and circles in the stage's accent colour. */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-px bg-sidebar-primary/45"
        />
        <div
          aria-hidden="true"
          className="absolute -top-24 -right-16 size-72 rounded-full border border-sidebar-primary/15"
        />
        <div
          aria-hidden="true"
          className="absolute -top-14 -right-6 size-52 rounded-full border border-sidebar-primary/15"
        />

        <header className="relative z-10 flex min-h-20 items-center justify-between border-b border-sidebar-border px-5 py-4 md:px-7">
          <div className="flex items-center gap-3">
            <Avatar className="size-9 after:border-sidebar-primary/60 after:mix-blend-normal dark:after:mix-blend-normal">
              <AvatarFallback className="bg-transparent font-[family-name:var(--font-lato)] text-xs font-bold text-sidebar-primary">
                DG
              </AvatarFallback>
            </Avatar>
            <div>
              <p className="font-[family-name:var(--font-inter)] text-[10px] font-semibold tracking-[0.15em] text-sidebar-foreground/75 uppercase">
                Scenario primer
              </p>
              <p className="mt-0.5 font-[family-name:var(--font-lato)] text-base font-bold text-sidebar-foreground">
                {profile.title} · Lesson 1
              </p>
            </div>
          </div>
          <div className="text-right">
            <p className="font-[family-name:var(--font-inter)] text-xs font-medium text-sidebar-foreground/80">
              {String(activeIndex + 1).padStart(2, "0")} /{" "}
              {String(cards.length).padStart(2, "0")}
            </p>
            <Progress
              aria-label="Words seen"
              value={progress}
              // The bar sits on the dark stage, so it takes the stage's colours.
              className="mt-2 w-20 **:data-[slot=progress-indicator]:bg-sidebar-primary **:data-[slot=progress-indicator]:duration-500 **:data-[slot=progress-track]:h-1 **:data-[slot=progress-track]:bg-sidebar-foreground/15 md:w-28"
            />
          </div>
        </header>

        <div className="relative z-10 grid md:grid-cols-[132px_minmax(360px,1fr)_270px]">
          <nav
            aria-label="Word groups"
            className="flex border-b border-sidebar-border md:flex-col md:border-r md:border-b-0"
          >
            {wordTypes.map((type) => {
              const selected = activeCard.type === type
              const count = cards.filter((card) => card.type === type).length
              return (
                <Button
                  key={type}
                  type="button"
                  variant="ghost"
                  // These jump to the first word of a group, so the group on
                  // show is announced as "current" rather than "pressed".
                  aria-current={selected ? "true" : undefined}
                  onClick={() => selectType(type)}
                  className={cn(
                    "relative h-auto min-h-[70px] flex-1 justify-start gap-2 rounded-none px-4 text-left md:min-h-0 md:flex-none md:flex-col md:items-start md:gap-0 md:px-5 md:py-6",
                    selected
                      ? "bg-sidebar-primary text-sidebar-primary-foreground hover:bg-sidebar-primary hover:text-sidebar-primary-foreground dark:hover:bg-sidebar-primary"
                      : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-foreground dark:hover:bg-sidebar-accent"
                  )}
                >
                  <span className="font-[family-name:var(--font-inter)] text-[10px] font-semibold tracking-[0.14em] md:block">
                    {typeNumbers[type]}
                  </span>
                  <span className="font-[family-name:var(--font-lato)] text-sm font-bold md:mt-5 md:block">
                    {typeLabels[type]}
                  </span>
                  <span className="ml-auto font-[family-name:var(--font-inter)] text-[10px] md:absolute md:right-4 md:bottom-3">
                    {count}
                  </span>
                </Button>
              )
            })}
            <div className="hidden flex-1 items-end border-t border-sidebar-border p-5 md:flex">
              <p className="font-[family-name:var(--font-lato)] text-[11px] leading-5 text-sidebar-foreground/70">
                Listen.
                <br />
                Notice.
                <br />
                Speak.
              </p>
            </div>
          </nav>

          <div className="relative flex min-h-[430px] items-center justify-center overflow-hidden px-5 py-8 md:min-h-[500px] md:px-8">
            <div className="relative h-[368px] w-full max-w-[390px] [perspective:1200px]">
              <div className="absolute inset-x-5 top-0 h-full translate-x-5 translate-y-3 rotate-[2.5deg] rounded-[20px] border border-sidebar-border bg-sidebar-accent" />
              <div className="absolute inset-x-3 top-0 h-full -translate-x-1 translate-y-2 -rotate-[1.5deg] rounded-[20px] border border-border/60 bg-secondary" />

              <LearningCard
                key={activeCard.id}
                card={activeCard}
                showImage={showImage}
                onToggleImage={() => setShowImage((current) => !current)}
                className="preview-card-arrive absolute inset-0 z-20"
              />

              {departing ? (
                <LearningCard
                  card={departing.card}
                  showImage={false}
                  onToggleImage={() => undefined}
                  className={`pointer-events-none absolute inset-0 z-30 ${
                    departing.direction === "left"
                      ? "preview-card-leave-left"
                      : "preview-card-leave-right"
                  }`}
                />
              ) : null}
            </div>
          </div>

          <aside className="border-t border-sidebar-border bg-sidebar-accent/45 p-5 md:border-t-0 md:border-l md:p-6">
            <p className="font-[family-name:var(--font-inter)] text-[10px] font-semibold tracking-[0.16em] text-sidebar-foreground/75 uppercase">
              Language note
            </p>
            <p className="mt-3 font-[family-name:var(--font-lato)] text-base leading-6 text-sidebar-foreground">
              {activeCard.cue}
            </p>

            <div className="mt-6 border-t border-sidebar-border pt-5">
              <p className="font-[family-name:var(--font-inter)] text-[10px] font-semibold tracking-[0.16em] text-sidebar-foreground/75 uppercase">
                Form
              </p>
              <div className="mt-3 space-y-2">
                {activeCard.grammar.map((item, index) => (
                  <div
                    key={item}
                    className="flex items-center gap-3 font-[family-name:var(--font-inter)] text-xs leading-5 text-sidebar-foreground/85"
                  >
                    <span className="flex size-5 shrink-0 items-center justify-center rounded-full border border-sidebar-primary/60 text-[9px] text-sidebar-foreground">
                      {index + 1}
                    </span>
                    {item}
                  </div>
                ))}
              </div>
            </div>

            <div
              className="mt-7 flex flex-wrap gap-1.5"
              aria-label="Lesson position"
            >
              {cards.map((card, index) => (
                <Button
                  key={card.id}
                  type="button"
                  onClick={() => move(index)}
                  aria-label={`Open ${card.english}`}
                  aria-current={index === activeIndex ? "step" : undefined}
                  className={cn(
                    "h-1.5 rounded-full border-0 p-0",
                    index === activeIndex
                      ? "w-7 bg-sidebar-primary hover:bg-sidebar-primary"
                      : index < activeIndex
                        ? "w-3 bg-sidebar-foreground/55 hover:bg-sidebar-foreground/55"
                        : "w-3 bg-sidebar-foreground/15 hover:bg-sidebar-foreground/30"
                  )}
                />
              ))}
            </div>

            <div className="mt-7 grid grid-cols-[42px_1fr] gap-2">
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={() => move(activeIndex - 1)}
                disabled={activeIndex === 0 || Boolean(departing)}
                aria-label="Previous word"
                className="size-[42px] rounded-full border-sidebar-foreground/30 bg-transparent text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-foreground disabled:opacity-30"
              >
                <ArrowLeftIcon aria-hidden="true" className="size-4" />
              </Button>
              <Button
                type="button"
                onClick={advance}
                disabled={Boolean(departing)}
                className="h-[42px] rounded-full bg-sidebar-primary px-5 font-[family-name:var(--font-inter)] text-xs font-semibold text-sidebar-primary-foreground hover:bg-sidebar-primary/90"
              >
                {activeIndex === cards.length - 1
                  ? "Complete preview"
                  : "Next word"}
                <ArrowRightIcon aria-hidden="true" className="size-4" />
              </Button>
            </div>

            {completed ? (
              <div className="mt-4 border-t border-sidebar-border pt-4">
                <p className="font-[family-name:var(--font-lato)] text-xs leading-5 text-sidebar-foreground/85">
                  Primer complete. Take these words into the conversation.
                </p>
                <Link
                  href={`/learning/scenarios/${scenario}/geniechat`}
                  className={buttonVariants({
                    className:
                      "mt-3 h-10 w-full rounded-full bg-sidebar-foreground font-[family-name:var(--font-inter)] text-xs font-semibold text-sidebar hover:bg-sidebar-foreground/90",
                  })}
                >
                  Enter GenieChat
                </Link>
              </div>
            ) : null}
          </aside>
        </div>
      </div>
    </section>
  )
}

function LearningCard({
  card,
  showImage,
  onToggleImage,
  className,
}: {
  card: PreviewCardWord
  showImage: boolean
  onToggleImage: () => void
  className: string
}): React.JSX.Element {
  return (
    <article
      className={`${className} overflow-hidden rounded-[20px] border border-border bg-card text-card-foreground shadow-xl shadow-sidebar/40`}
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <p className="font-[family-name:var(--font-inter)] text-[10px] font-bold tracking-[0.17em] text-primary uppercase">
            {card.type}
          </p>
          <span className="font-[family-name:var(--font-inter)] text-[10px] tracking-[0.12em] text-muted-foreground uppercase">
            Darija · English
          </span>
        </div>

        <div className="relative flex flex-1 flex-col px-6 pt-6 pb-5">
          <span
            aria-hidden="true"
            className="absolute top-5 right-5 font-[family-name:var(--font-lato)] text-[74px] leading-none font-bold text-primary/10"
          >
            ع
          </span>

          <p
            dir="rtl"
            className="relative z-10 font-[family-name:var(--font-simplified-arabic)] text-[46px] leading-[1.25] font-semibold text-card-foreground"
          >
            {card.darija}
          </p>
          <p className="mt-2 font-[family-name:var(--font-inter)] text-sm font-medium tracking-wide text-muted-foreground">
            {card.transliteration}
          </p>

          <div className="mt-auto flex items-end justify-between gap-4 border-t border-border pt-5">
            <div>
              <p className="font-[family-name:var(--font-inter)] text-[9px] font-bold tracking-[0.16em] text-muted-foreground uppercase">
                Meaning
              </p>
              <p className="mt-1 font-[family-name:var(--font-lato)] text-xl font-bold text-card-foreground">
                {card.english}
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="icon-lg"
              onClick={onToggleImage}
              className="border-input bg-transparent text-primary hover:bg-accent hover:text-primary"
              aria-label={
                showImage ? "Hide visual reference" : "Show visual reference"
              }
            >
              {showImage ? (
                <EyeOffIcon aria-hidden="true" className="size-4" />
              ) : (
                <EyeIcon aria-hidden="true" className="size-4" />
              )}
            </Button>
          </div>
        </div>

        {showImage ? (
          <div className="preview-card-image relative h-[106px] shrink-0 border-t border-border">
            <Image
              src={card.image}
              alt={card.english}
              fill
              sizes="390px"
              className="object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-sidebar/35 to-transparent" />
          </div>
        ) : null}
      </div>
    </article>
  )
}
