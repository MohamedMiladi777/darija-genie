"use client"

import { createAuthClient } from "@neon/auth/next"

const authClient = createAuthClient()

export async function sendContentEditorOtp(email: string): Promise<void> {
  const { error } = await authClient.emailOtp.sendVerificationOtp({
    email,
    type: "sign-in",
  })
  if (error) throw new Error(error.message)
}

export async function signInContentEditor(
  email: string,
  otp: string
): Promise<void> {
  const { error } = await authClient.signIn.emailOtp({ email, otp })
  if (error) throw new Error(error.message)
}

export async function signOutContentEditor(): Promise<void> {
  const { error } = await authClient.signOut()
  if (error) throw new Error(error.message)
}
