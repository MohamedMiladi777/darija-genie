import { createRequire } from "node:module"

import { defineConfig, devices } from "@playwright/test"

// Two app servers, two jobs:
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

// ---------------------------------------------------------------------------
// WebKit, the engine behind Safari and every iPhone browser.
//
// Playwright's WebKit is built for Ubuntu. On other Linux systems (this
// project's machine runs Fedora) it can't start: it needs older versions of
// system libraries (ICU 74, libjpeg 8) than those systems ship. So, by
// default, local runs start Playwright's official Ubuntu container and use
// the WebKit inside it:
//
// - The container runs `playwright run-server`, which accepts browser
//   connections over a WebSocket on port 3200.
// - `connectOptions.wsEndpoint` tells the WebKit tests to drive the browser in
//   the container instead of launching one here.
// - `--net=host` shares this machine's network with the container, so the
//   browser inside reaches the app at localhost:3100 like any other browser.
// - The container's Playwright must be the same version as ours, so the
//   version is read from the installed package, not typed here.
//
// E2E_WEBKIT chooses:
//   container (default locally): WebKit in the container, started with podman.
//   native (default on GitHub, which runs Ubuntu): WebKit installed directly.
//   off: skip the WebKit tests.
// ---------------------------------------------------------------------------
const webkitMode =
  process.env.E2E_WEBKIT ?? (process.env.CI ? "native" : "container")

const require = createRequire(import.meta.url)
const playwrightVersion: string =
  require("@playwright/test/package.json").version

const webkitServerPort = 3200
const webkitServer = {
  // --name/--replace: a fixed name, so a leftover container is easy to find
  // and is replaced instead of blocking a new one. --rm: delete the
  // container when it stops. --init: a tiny init process
  // that passes Playwright's stop signal on, so the container shuts down with
  // the test run. --ipc=host: browsers need more shared memory than a
  // container gets by default.
  command: [
    "podman run --rm --init --net=host --ipc=host --name darija-genie-webkit --replace",
    `mcr.microsoft.com/playwright:v${playwrightVersion}-noble`,
    `/bin/sh -c "cd /home/pwuser && npx -y playwright@${playwrightVersion} run-server --port ${webkitServerPort} --host 127.0.0.1"`,
  ].join(" "),
  // Ready once something listens on the port.
  port: webkitServerPort,
  // Playwright stops its servers with SIGKILL unless told otherwise. A killed
  // `podman run` can't pass that on, so the container would keep running
  // after the tests. SIGTERM is passed on (through --init), and the container
  // stops and deletes itself (--rm). If one is ever left behind:
  //   podman stop darija-genie-webkit
  gracefulShutdown: { signal: "SIGTERM" as const, timeout: 10_000 },
  // Reuse a container that is already running, to skip its start-up.
  reuseExistingServer: true,
  // The first run downloads the container image (about 3 GB).
  timeout: 600_000,
}

// Which tests also run in WebKit: the onboarding screens, where a new
// visitor first meets the app, including the theme reveal. The whole suite
// in a second browser would double the run time.
// Only `.spec.ts` files: a `testMatch` replaces Playwright's default pattern,
// so without the ending it would also load helpers like `theme-page.ts` as tests.
const webkitTests = /onboarding\/.*\.spec\.ts$/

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
      // Every test except the development theme button, in Chrome's engine.
      name: "chromium",
      testIgnore: devOnlyTests,
      use: {
        ...devices["Desktop Chrome"],
        baseURL: onlyDevServer ? developmentURL : productionURL,
      },
    },
    ...(webkitMode === "off"
      ? []
      : [
          {
            // The onboarding tests again, in Safari's engine.
            name: "webkit",
            testMatch: webkitTests,
            use: {
              ...devices["Desktop Safari"],
              baseURL: onlyDevServer ? developmentURL : productionURL,
              ...(webkitMode === "container"
                ? {
                    connectOptions: {
                      wsEndpoint: `ws://127.0.0.1:${webkitServerPort}/`,
                    },
                  }
                : {}),
            },
          },
        ]),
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
    ...(webkitMode === "container" ? [webkitServer] : []),
  ],
})
