# Browser tests

Playwright tests that open the app in a real browser. Each area of the app has
its own folder; code shared by several areas lives in `helpers/`.

Files follow one pattern:

```
e2e/<area>/<screen>/<screen>-<behaviour>.spec.ts
```

- **Area:** a part of the app, such as `onboarding/` or `theme/`.
- **Screen:** named like its address, so `/onboarding/theme` is tested in
  `onboarding/theme/`.
- **Behaviour:** one file per thing being checked, such as `theme-choice`,
  `theme-layout` or `theme-reveal`, so no file grows too long. The screen's
  name comes first, so a file is easy to recognise outside its folder.
- **`<screen>-page.ts`:** what a screen's tests share, such as its address and
  how to find its buttons. It has no tests of its own.

| Folder                    | What it covers                                                                                                                                   |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `onboarding/welcome/`     | The welcome screen: content and moving on (`welcome-navigation`), sizes and themes (`welcome-layout`).                                           |
| `onboarding/theme/`       | The theme screen: choosing (`theme-choice`), sizes and themes (`theme-layout`), the corner sweep (`theme-reveal`).                               |
| `onboarding/font-size/`   | The font size screen: the calligraphy picture (`font-size-artwork`), sizes and themes (`font-size-layout`).                                      |
| `onboarding/script/`      | The script screen: the "S" picture (`script-artwork`), sizes and themes (`script-layout`).                                                       |
| `onboarding/interaction/` | The interaction screen: the souk painting (`interaction-artwork`), sizes and themes (`interaction-layout`).                                      |
| `onboarding/ready/`       | The last screen: the tea pourer (`ready-artwork`), sizes and themes (`ready-layout`).                                                            |
| `onboarding/`             | `old-addresses.spec.ts`: the old numbered addresses (`/onboarding/step-3`) still lead to the screens.                                            |
| `onboarding/shared/`      | What several onboarding screens share: how to find their buttons, and the tests every picture must pass.                                         |
| `learning/quiz/`          | The quiz, from the first question to the review (`quiz-journey`).                                                                                |
| `settings/preferences/`   | Settings → Font size and Interaction: choosing, and keeping the choice (`preferences-choice`).                                                   |
| `theme/palette/`          | The palettes: the colour values (`tokens`), and every screen at every size (`screens`).                                                          |
| `theme/`                  | The logo colours (`logo.spec.ts`) and the development theme button (`dev-theme-toggle.spec.ts`).                                                 |
| `helpers/`                | Shared tools: saving a theme, the palette table, contrast checks, Genie's fixed auto greeting (no real AI in tests) and stopping the page clock. |

New tests go in the folder of the screen they cover. If the area or screen has
no folder yet, create one (for example `settings/theme/`).

Tests never call outside services: the chat screen gets Genie's fixed greeting
from `helpers/darija-genie-auto-greeting.ts` instead of the real AI.

Unit tests are not here: they sit in a `__tests__` folder next to the code they
test, and run with Vitest (`pnpm test`).

## Writing a test

- **Import from `fixtures.ts`**, not from `@playwright/test`:
  `import { expect, test } from "../../fixtures"`.
- **Declare the setup with `test.use`** on a `describe` block, instead of
  setting it up inside each test:

  ```ts
  test.describe("in dark mode on a phone", () => {
    test.use({ savedTheme: "dark", viewport: { width: 390, height: 844 } })
    test("...", async ({ page }) => { ... })
  })
  ```

  `viewport` is Playwright's own option: the browser context is created at
  that size. `savedTheme` is ours: the theme is saved before the first load.

- **Find things by role and name**, as a screen reader does:
  `page.getByRole("button", { name: "Dark" })`.
- **Use assertions that wait**: `await expect(locator).toBeVisible()`. For a
  value the page computes, use `await expect.poll(() => readIt()).toBe(...)`,
  never `expect(await readIt())`, which judges a single reading.
- **Always `await`** Playwright calls. `pnpm --filter web lint:e2e` fails on a
  missing `await`, and GitHub's checks run it.

## Tags

| Tag          | Meaning                                                                                                     |
| ------------ | ----------------------------------------------------------------------------------------------------------- |
| `@hardcoded` | Depends on a record that must exist, such as a scenario. Leave these out against an environment without it. |

```sh
pnpm --filter web test:e2e:no-hardcoded   # everything except @hardcoded
pnpm --filter web test:e2e --grep @hardcoded   # only @hardcoded
```

## Browsers

- **Chromium** (Chrome's engine) runs every test.
- **WebKit** (Safari's engine, used by every iPhone browser) also runs the
  onboarding tests.
  - **On GitHub** (Ubuntu), WebKit is installed directly.
  - **On this machine** (Fedora), Playwright's WebKit can't start: it needs
    Ubuntu's library versions. Playwright starts its official Ubuntu container
    with `podman` and drives the WebKit inside it. The first run downloads the
    image (about 3 GB).
  - `E2E_WEBKIT=native` uses a locally installed WebKit instead, and
    `E2E_WEBKIT=off` skips WebKit.

```sh
pnpm --filter web test:e2e --project=webkit    # only WebKit
E2E_WEBKIT=off pnpm --filter web test:e2e      # skip WebKit
```

## Which server they run against

Tests run against a production build, the same one Vercel serves. Playwright
builds the app (about a minute) and serves it on port 3100, so it never clashes
with your dev server on port 3000. A production build makes every page up
front, so pages open quickly even with many browsers at once.

The one exception is `theme/dev-theme-toggle.spec.ts`: that button only exists
in `next dev`, so Playwright runs it against your dev server on port 3000, or
starts one if none is running.

## Running them

From the repository root:

```sh
# Everything
pnpm --filter web test:e2e

# One area
pnpm --filter web test:e2e e2e/onboarding
pnpm --filter web test:e2e e2e/theme

# One file, watching it in a browser, one window at a time
pnpm --filter web test:e2e e2e/theme/logo.spec.ts --headed --workers=1

# While writing a test: use your dev server and skip the build
pnpm --filter web test:e2e:dev e2e/theme/logo.spec.ts
```

`test:e2e:dev` is for quick tries on a few tests. The dev server builds each
page on its first visit, so the full suite there is slow and can time out.
