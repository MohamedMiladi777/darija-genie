import { createAuth } from "@/lib/content-editor-auth"

type AuthRouteContext = {
  params: Promise<{ path: string[] }>
}

function isContentEditorEmail(email: string): boolean {
  return new Set(
    (process.env.CONTENT_EDITOR_EMAILS ?? "")
      .split(",")
      .map((value) => value.trim().toLowerCase())
      .filter(Boolean)
  ).has(email.trim().toLowerCase())
}

async function handleAuthRequest(
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE",
  request: Request,
  context: AuthRouteContext
): Promise<Response> {
  const { path } = await context.params
  const authPath = path.join("/")
  const signInPaths = new Set([
    "email-otp/send-verification-otp",
    "sign-in/email-otp",
  ])
  if (
    authPath !== "get-session" &&
    authPath !== "sign-out" &&
    !signInPaths.has(authPath)
  ) {
    return Response.json({ error: "Not found." }, { status: 404 })
  }
  if (
    (authPath === "get-session" && method !== "GET") ||
    (authPath !== "get-session" && method !== "POST")
  ) {
    return Response.json({ error: "Method not allowed." }, { status: 405 })
  }

  if (signInPaths.has(authPath)) {
    if (method !== "POST") {
      return Response.json({ error: "Method not allowed." }, { status: 405 })
    }
    if (!(process.env.CONTENT_EDITOR_EMAILS ?? "").trim()) {
      return Response.json(
        { error: "Content Studio editor access is not configured." },
        { status: 503 }
      )
    }

    let body: unknown
    try {
      body = await request.clone().json()
    } catch {
      return Response.json(
        { error: "Invalid sign-in request." },
        { status: 400 }
      )
    }
    if (
      !body ||
      typeof body !== "object" ||
      !("email" in body) ||
      typeof body.email !== "string" ||
      !isContentEditorEmail(body.email)
    ) {
      return Response.json(
        { error: "This email is not authorized for Content Studio." },
        { status: 403 }
      )
    }
  }

  const auth = createAuth()
  if (!auth) {
    return Response.json(
      { error: "Passwordless sign-in is not configured yet." },
      { status: 503 }
    )
  }

  try {
    return await auth.handler()[method](request, context)
  } catch {
    return Response.json(
      { error: "Unable to complete the authentication request." },
      { status: 503 }
    )
  }
}

export function GET(request: Request, context: AuthRouteContext) {
  return handleAuthRequest("GET", request, context)
}

export function POST(request: Request, context: AuthRouteContext) {
  return handleAuthRequest("POST", request, context)
}

export function PUT(request: Request, context: AuthRouteContext) {
  return handleAuthRequest("PUT", request, context)
}

export function PATCH(request: Request, context: AuthRouteContext) {
  return handleAuthRequest("PATCH", request, context)
}

export function DELETE(request: Request, context: AuthRouteContext) {
  return handleAuthRequest("DELETE", request, context)
}
