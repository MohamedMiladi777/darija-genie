import type { Page } from "@playwright/test"

/**
 * The reply GenieChat gives in tests instead of asking the real AI.
 *
 * The chat screen asks the app's `/api/geniechat` route for a greeting as soon
 * as it opens, and that route forwards the request to an outside AI service
 * (Gemini or OpenAI). Tests must not depend on that service: it costs money,
 * answers differently every time, and can be slow or down. So the browser's
 * request is answered here, with the same reply every run.
 *
 * In Arabic script: أهلا، أنا داريجا جيني. غادي نعلمك كيفاش تدوي فالريسطورون.
 */
export const autoGreeting = {
  assistant:
    "Ahlan, ana Darija Genie. Ghadi n3allmek kifash tdwi f restaurant.",
  translation:
    "Hello, I'm Darija Genie. I'll teach you how to talk at the restaurant.",
  // The route also returns what it has learnt about the order so far; at the
  // greeting there is nothing yet.
  slots: {},
}

/**
 * Answers every GenieChat request from this page with `autoGreeting`.
 *
 * Call it before `page.goto`, so it is in place when the screen asks. It
 * returns a counter of answered requests, so a test can prove the fake was
 * used. The request never reaches the app's server, so the AI is never called.
 */
export async function fakeAutoGreeting(page: Page): Promise<{ calls: number }> {
  const answered = { calls: 0 }
  // `**/api/geniechat` matches only the chat route, not
  // `/api/geniechat/transcribe`, which no test triggers.
  await page.route("**/api/geniechat", async (route) => {
    answered.calls += 1
    // The screen accepts a plain JSON reply as well as a stream, so a single
    // JSON answer is the simplest faithful fake.
    await route.fulfill({ json: autoGreeting })
  })
  return answered
}
