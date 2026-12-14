import { nextJsConfig } from "@workspace/eslint-config/next-js"

/** @type {import("eslint").Linter.Config} */
export default [
  ...nextJsConfig,
  {
    // Node scripts (e.g. scripts/verify-db.mjs) run outside the browser bundle.
    files: ["scripts/**/*.mjs"],
    languageOptions: {
      globals: {
        process: "readonly",
        console: "readonly",
        Buffer: "readonly",
        fetch: "readonly",
        URL: "readonly",
        setTimeout: "readonly",
      },
    },
  },
  {
    // Browser tests: every Playwright action and assertion returns a promise.
    // Forgetting its `await` lets the test end before the check runs, so it
    // passes without checking anything. `no-floating-promises` reports any
    // promise that is neither awaited nor returned.
    //
    // The rule needs to know which values are promises, so it reads the
    // TypeScript types. `projectService` asks TypeScript for the types of each
    // linted file, using the nearest tsconfig.json. It is slower than plain
    // linting, so it is switched on only for the test files.
    files: ["e2e/**/*.ts", "playwright.config.ts"],
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      "@typescript-eslint/no-floating-promises": "error",
      // Playwright fixtures receive a function named `use` that hands the
      // fixture to the test. It is not React's `use` hook, so the hooks rule
      // misreads it.
      "react-hooks/rules-of-hooks": "off",
      // Turborepo wants every environment variable a task reads listed in
      // turbo.json, so its cache knows when to rebuild. Browser tests run
      // through Playwright, not through Turborepo, so there is no cache to
      // protect here.
      "turbo/no-undeclared-env-vars": "off",
    },
  },
]
