"use client"

import { useState, type FormEvent } from "react"
import { useRouter } from "next/navigation"

import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import { sendContentEditorOtp, signInContentEditor } from "@/lib/auth-client"

export default function ContentSignInForm(): React.JSX.Element {
  const router = useRouter()
  const [email, setEmail] = useState("")
  const [code, setCode] = useState("")
  const [step, setStep] = useState<"email" | "code">("email")
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")

  async function sendCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPending(true)
    setError("")
    setMessage("")

    try {
      await sendContentEditorOtp(email.trim().toLowerCase())
      setStep("code")
      setMessage(`A sign-in code was sent to ${email.trim()}.`)
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Unable to send the sign-in code. Try again."
      )
    } finally {
      setPending(false)
    }
  }

  async function verifyCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPending(true)
    setError("")
    setMessage("")

    try {
      await signInContentEditor(email.trim().toLowerCase(), code.trim())
      router.replace("/content")
      router.refresh()
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "That code could not be verified. Request a new one and try again."
      )
    } finally {
      setPending(false)
    }
  }

  return (
    <Card className="w-full max-w-md shadow-sm">
      <CardHeader>
        <CardTitle>Content Studio</CardTitle>
        <CardDescription>
          Sign in with your editor email. We&apos;ll send you a one-time code.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {step === "email" ? (
          <form className="grid gap-4" onSubmit={sendCode}>
            <div className="grid gap-2">
              <label
                htmlFor="content-editor-email"
                className="text-sm font-medium"
              >
                Email address
              </label>
              <input
                id="content-editor-email"
                name="email"
                type="email"
                autoComplete="email"
                autoCapitalize="none"
                spellCheck={false}
                maxLength={254}
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="min-h-11 w-full rounded-md border border-input bg-background px-3 py-2 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>
            <Button
              type="submit"
              disabled={pending}
              className="min-h-11 w-full"
            >
              {pending ? "Sending code…" : "Send sign-in code"}
            </Button>
          </form>
        ) : (
          <form className="grid gap-4" onSubmit={verifyCode}>
            <div className="grid gap-2">
              <label
                htmlFor="content-editor-code"
                className="text-sm font-medium"
              >
                One-time code
              </label>
              <input
                id="content-editor-code"
                name="code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                autoCapitalize="none"
                spellCheck={false}
                maxLength={12}
                required
                value={code}
                onChange={(event) => setCode(event.target.value)}
                className="min-h-11 w-full rounded-md border border-input bg-background px-3 py-2 text-base tracking-widest outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>
            <Button
              type="submit"
              disabled={pending}
              className="min-h-11 w-full"
            >
              {pending ? "Checking code…" : "Sign in"}
            </Button>
            <Button
              type="button"
              variant="ghost"
              disabled={pending}
              onClick={() => {
                setStep("email")
                setCode("")
                setMessage("")
                setError("")
              }}
            >
              Use a different email
            </Button>
          </form>
        )}

        {message ? (
          <p role="status" className="mt-4 text-sm text-muted-foreground">
            {message}
          </p>
        ) : null}
        {error ? (
          <p role="alert" className="mt-4 text-sm text-destructive">
            {error}
          </p>
        ) : null}
      </CardContent>
    </Card>
  )
}
