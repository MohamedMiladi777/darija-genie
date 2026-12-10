"use client"

import { MoonIcon, SunIcon } from "@/components/icons"
import { useToggleTheme } from "@/components/theme-provider"
import { Button } from "@workspace/ui/components/button"

/**
 * Floating button that switches between light and dark mode on every screen.
 * It is a testing aid: the root layout only loads it during development.
 */
export default function DevThemeToggle(): React.JSX.Element {
  const toggleTheme = useToggleTheme()

  return (
    <Button
      type="button"
      variant="outline"
      size="icon-lg"
      onClick={toggleTheme}
      aria-label="Switch between light and dark mode"
      title="Switch theme (development only)"
      // Sits halfway down the right edge, clear of headers, the bottom
      // navigation, the chat box and the Next.js dev button.
      className="fixed top-1/2 right-2 z-50 -translate-y-1/2 rounded-full bg-card text-card-foreground shadow-md"
    >
      {/* CSS picks the icon, because the server can't know the saved theme. */}
      <MoonIcon aria-hidden="true" className="dark:hidden" />
      <SunIcon aria-hidden="true" className="hidden dark:block" />
    </Button>
  )
}
