# Browser tests

Playwright tests that open the app in a real browser. Each area of the app has
its own folder; code shared by several areas lives in `helpers/`.

| Folder        | What it covers                                                                                                                                                         |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `onboarding/` | The onboarding screens, one file per screen (`welcome-screen.spec.ts`).                                                                                                |
| `theme/`      | Light and dark mode: the palette on every screen (`palette.spec.ts`), the logo colours (`logo.spec.ts`) and the development theme button (`dev-theme-toggle.spec.ts`). |
| `helpers/`    | Shared tools: saving a theme, the palette table, contrast checks, Genie's fixed auto greeting (no real AI in tests) and stopping the page clock.                       |

New tests go in the folder of the area they cover. If the area has no folder
yet, create one (for example `learning/` or `settings/`).

Tests never call outside services: the chat screen gets Genie's fixed greeting
from `helpers/darija-genie-auto-greeting.ts` instead of the real AI.

Unit tests are not here: they sit in a `__tests__` folder next to the code they
test, and run with Vitest (`pnpm test`).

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
