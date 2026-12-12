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
```
