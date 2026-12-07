import "server-only"

import { createNeonAuth } from "@neon/auth/next/server"

type ContentEditorAccess =
  | { ok: true; email: string; name: string | null }
  | {
      ok: false
      status: 401 | 403 | 503
      message: string
    }

export function createAuth() {
  const baseUrl = process.env.NEON_AUTH_BASE_URL
  const cookieSecret = process.env.NEON_AUTH_COOKIE_SECRET

  if (!baseUrl || !cookieSecret || cookieSecret.length < 32) return null

  return createNeonAuth({
    baseUrl,
    cookies: { secret: cookieSecret },
  })
}

function contentEditorEmails(): Set<string> {
  return new Set(
    (process.env.CONTENT_EDITOR_EMAILS ?? "")
      .split(",")
      .map((email) => email.trim().toLowerCase())
      .filter(Boolean)
  )
}

export async function getContentEditorAccess(): Promise<ContentEditorAccess> {
  const auth = createAuth()
  const allowedEmails = contentEditorEmails()

  if (!auth) {
    return {
      ok: false,
      status: 503,
      message:
        "Neon Auth is not configured for this app. Ask the site owner to finish setup.",
    }
  }
  if (allowedEmails.size === 0) {
    return {
      ok: false,
      status: 503,
      message:
        "No Content Studio editor email is approved yet. Ask the site owner to add the editor email.",
    }
  }

  try {
    const { data } = await auth.getSession()
    const user = data?.user

    if (!user?.email) {
      return {
        ok: false,
        status: 401,
        message: "Sign in with your editor email to continue.",
      }
    }

    const email = user.email.trim().toLowerCase()
    if (!allowedEmails.has(email)) {
      return {
        ok: false,
        status: 403,
        message:
          "This email does not have Content Studio access. Contact the site owner.",
      }
    }

    return {
      ok: true,
      email,
      name: typeof user.name === "string" ? user.name : null,
    }
  } catch {
    return {
      ok: false,
      status: 503,
      message: "Unable to verify your session. Please try signing in again.",
    }
  }
}

export async function requireContentEditor(): Promise<
  { ok: true; email: string } | { ok: false; response: Response }
> {
  const access = await getContentEditorAccess()
  if (!access.ok) {
    return {
      ok: false,
      response: Response.json(
        { error: access.message },
        { status: access.status }
      ),
    }
  }
  return { ok: true, email: access.email }
}
