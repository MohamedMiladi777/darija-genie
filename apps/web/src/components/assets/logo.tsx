import Image from "next/image"

import {
  arijaPath,
  dSwashPath,
  eniePath,
  flagPath,
  gSwashPath,
  logoViewBox,
  starPath,
} from "@/components/assets/logo-paths"

const logoMark = "/assets/images/logo-mark.svg"

/**
 * Where the logo sits. Its colours come from the surface around it, so the
 * logo always matches the text and buttons next to it (Figma: Logo page).
 * - "page": the cream or indigo page, as on the splash and welcome screens.
 * - "sidebar": the dark side menu, which has its own text and highlight colours.
 */
type LogoSurface = "page" | "sidebar"

/**
 * The colour rule, in Tailwind classes that read the palette:
 * - letters (the big D and "enie") match the heading colour,
 * - accent (the G and "arija") match the main button colour.
 * Light and dark mode need no separate logo: the palette colours change with
 * the theme, so the logo changes with them.
 */
const colours: Record<LogoSurface, { letters: string; accent: string }> = {
  page: { letters: "fill-foreground", accent: "fill-primary" },
  sidebar: {
    letters: "fill-sidebar-foreground",
    accent: "fill-sidebar-primary",
  },
}

/**
 * The full Darija Genie logo, drawn in the page rather than loaded as a picture.
 * Each part carries `data-logo-part`, which the browser tests use to check its
 * colour (e2e/theme/logo.spec.ts).
 */
function BrandLogo({
  surface,
  className,
}: {
  surface: LogoSurface
  className?: string
}): React.JSX.Element {
  const { letters, accent } = colours[surface]

  return (
    <svg
      role="img"
      aria-label="Darija Genie Logo"
      viewBox={logoViewBox}
      className={className}
    >
      {/* The big D of "Darija" and the word "enie". */}
      <path data-logo-part="letters" className={letters} d={dSwashPath} />
      <path data-logo-part="letters" className={letters} d={eniePath} />
      {/* The big G of "Genie" and the word "arija". */}
      <path data-logo-part="accent" className={accent} d={gSwashPath} />
      <path data-logo-part="accent" className={accent} d={arijaPath} />
      {/* The Moroccan flag: a red circle with a green star, in every theme. */}
      <path data-logo-part="flag" className="fill-flag-red" d={flagPath} />
      <path data-logo-part="star" className="fill-flag-green" d={starPath} />
    </svg>
  )
}

/** The logo on a page, as on the splash and welcome screens. */
export default function LogoMark({
  className = "w-70 sm:w-70 md:w-90 lg:w-100 xl:w-100 2xl:w-120",
}: {
  className?: string
}): React.JSX.Element {
  return (
    <div className="flex items-center justify-center">
      <BrandLogo surface="page" className={className} />
    </div>
  )
}

/** The logo in the side menu and the phone header, which use the side menu colours. */
export function LogoMarkOnSidebar({
  className = "h-[84px] w-[95px]",
}: {
  className?: string
}): React.JSX.Element {
  return (
    <div className={`flex shrink-0 items-center justify-center ${className}`}>
      <BrandLogo surface="sidebar" className="size-full" />
    </div>
  )
}

/**
 * Compact "D" monogram cropped from the brand mark.
 * Used by the sidebar when it collapses to the icon rail.
 */
export function LogoMarkCompact({
  className = "h-8 w-auto",
}: {
  className?: string
}): React.JSX.Element {
  return (
    <Image
      src={logoMark}
      alt="Darija Genie"
      width={119}
      height={96}
      priority
      className={className}
    />
  )
}
