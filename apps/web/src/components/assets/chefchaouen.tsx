import Image from "next/image"
import { Caveat_Brush } from "next/font/google"

import { cn } from "@workspace/ui/lib/utils"

// Not preloaded: the lettering is hidden in light mode, so most visitors
// would download a font they never see.
const brush = Caveat_Brush({
  subsets: ["latin"],
  weight: "400",
  preload: false,
})

/**
 * Decorative Chefchaouen alley: blue stairs below hanging bougainvillea.
 * Fills its nearest positioned ancestor. Lazy images inside a hidden parent
 * are never downloaded, so hiding this component costs nothing.
 */
export function ChefchaouenScene({
  className,
}: {
  className?: string
}): React.JSX.Element {
  return (
    <div className={cn("absolute inset-0 overflow-clip", className)}>
      <Image
        src="/assets/images/chefchaouen-stairs.svg"
        alt=""
        width={390}
        height={336}
        unoptimized
        className="absolute inset-x-0 bottom-0 h-auto w-full"
      />
      <Image
        src="/assets/images/chefchaouen-bougainvillea.svg"
        alt=""
        width={166}
        height={216}
        unoptimized
        className="absolute top-0 right-0 h-auto w-[42%] max-w-72"
      />
    </div>
  )
}

/** Uneven brushed edge that sits on top of a painted panel. */
export function PaintEdge({
  className,
}: {
  className?: string
}): React.JSX.Element {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 390 28"
      preserveAspectRatio="none"
      fill="currentColor"
      // Overlaps the panel by 1px so no seam shows between them.
      className={cn(
        "absolute bottom-[calc(100%-1px)] left-0 h-7 w-full",
        className
      )}
    >
      <path d="M0 20C30 4 52 26 88 14S140 0 176 16S236 26 268 8S340 22 390 2V28H0Z" />
    </svg>
  )
}

/**
 * Hand-painted "Learn Darija", written the way Moroccans text it.
 * Scales with the nearest `@container` so it always fits on one line.
 */
export function PaintedLettering({
  className,
}: {
  className?: string
}): React.JSX.Element {
  return (
    <p
      lang="ary-Latn"
      className={cn(
        brush.className,
        "text-[clamp(2.5rem,0.5rem+16cqi,4.5rem)] leading-none text-foreground",
        className
      )}
    >
      T3allim Darija
    </p>
  )
}
