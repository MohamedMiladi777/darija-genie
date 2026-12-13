import { defineConfig, devices } from "@playwright/test"

// Two servers, two jobs:
// - production (port 3100): `next build`, then `next start`. The same build
//   Vercel serves. Pages are built once up front, so loads are fast and steady
//   even with many browsers at once. Nearly every test runs here.
// - development (port 3000): `next dev`, the server you code against. Only the
//   development theme button test runs here, because that button is left out
//   of production builds.
const productionURL = "http://localhost:3100"
const developmentURL = "http://localhost:3000"

// `pnpm test:e2e:dev` sets E2E_SERVER=dev to run every test against the dev
// server instead, skipping the one-minute build. Handy while writing a test;
// the full run should use the production build.
const onlyDevServer = process.env.E2E_SERVER === "dev"

// The one test file that needs `next dev`.
const devOnlyTests = /dev-theme-toggle\.spec\.ts$/

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  reporter: "list",
  // `next dev` builds a page on its first visit, which can take longer than
  // Playwright's default wait of 5 seconds. Production pages don't need it,
  // but one shared limit keeps both groups simple.
  expect: { timeout: 15_000 },
  use: {
    trace: "retain-on-failure",
  },
  projects: [
    {
      // Every test except the development theme button.
      name: "production",
      testIgnore: devOnlyTests,
      use: {
        ...devices["Desktop Chrome"],
        baseURL: onlyDevServer ? developmentURL : productionURL,
      },
    },
    {
      // Only the development theme button.
      name: "development",
      testMatch: devOnlyTests,
      use: { ...devices["Desktop Chrome"], baseURL: developmentURL },
    },
  ],
  webServer: [
    // Skipped by `pnpm test:e2e:dev`.
    ...(onlyDevServer
      ? []
      : [
          {
            // Build, then serve the build on its own port, so it never clashes
            // with your dev server on 3000. `next dev` keeps its files in
            // .next/dev, so building while it runs is safe.
            command: "pnpm build && pnpm start --port 3100",
            url: productionURL,
            // Never reuse a server already on 3100: it could be an old build
            // that doesn't contain the code being tested.
            reuseExistingServer: false,
            // The build takes about a minute here, longer on GitHub.
            timeout: 300_000,
          },
        ]),
    {
      command: "pnpm dev",
      url: developmentURL,
      // Reuse your own dev server if it's running; GitHub starts a fresh one.
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
  ],
})
