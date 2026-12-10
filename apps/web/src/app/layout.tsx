import { Geist_Mono, Nunito, Noto_Sans_Arabic } from "next/font/google"
import type { Metadata, Viewport } from "next"
import dynamic from "next/dynamic"

import "@workspace/ui/globals.css"
import { ThemeProvider } from "@/components/theme-provider"
import { cn } from "@workspace/ui/lib/utils"

// Testing aid for `next dev`. NODE_ENV is replaced at build time, so production
// builds drop this branch together with the import inside it.
const DevThemeToggle =
  process.env.NODE_ENV === "development"
    ? dynamic(() => import("@/components/dev-theme-toggle"))
    : null

export const metadata: Metadata = {
  title: { template: "%s | Darija Genie", default: "Darija Genie" },
  description: "Learn Moroccan Darija through everyday conversations.",
}

export const viewport: Viewport & { viewportFit: "cover" } = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  colorScheme: "light dark",
}

// Nunito is a friendly, rounded, highly legible Latin UI font. Keep one
// typography family across the app; Noto Sans Arabic covers Arabic glyphs.
const nunito = Nunito({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-sans",
})

const fontMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
})

const arabic = Noto_Sans_Arabic({
  subsets: ["arabic"],
  variable: "--font-arabic",
})

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn(
        "antialiased",
        fontMono.variable,
        nunito.variable,
        arabic.variable,
        "font-sans"
      )}
    >
      <body className="bg-background text-foreground">
        <ThemeProvider>
          {children}
          {/* Last in the page, so it never comes before real content on Tab. */}
          {DevThemeToggle ? <DevThemeToggle /> : null}
        </ThemeProvider>
      </body>
    </html>
  )
}
