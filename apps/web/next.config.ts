import type { NextConfig } from "next"

/**
 * The onboarding screens used to be numbered (`/onboarding/step-2` …
 * `/onboarding/step-7`). They are now named after what each screen asks, so
 * the old addresses point to the new ones. Anyone with an old bookmark or
 * link still lands on the right screen.
 */
const renamedOnboardingScreens = {
  "step-2": "welcome",
  "step-3": "theme",
  "step-4": "font-size",
  "step-5": "script",
  "step-6": "interaction",
  "step-7": "ready",
} as const

const nextConfig: NextConfig = {
  transpilePackages: ["@workspace/ui"],

  // Next.js checks these before looking for a page. `permanent: true` answers
  // with status 308, which tells browsers and search engines the move is for
  // good, so they remember the new address. (308 rather than 301 keeps the
  // request method unchanged, which Next.js uses for all permanent redirects.)
  redirects() {
    return Object.entries(renamedOnboardingScreens).map(([oldName, newName]) => ({
      source: `/onboarding/${oldName}`,
      destination: `/onboarding/${newName}`,
      permanent: true,
    }))
  },
}

export default nextConfig
