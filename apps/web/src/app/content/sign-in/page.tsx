import ContentSignInForm from "./content-sign-in-form"

export default function ContentSignInPage(): React.JSX.Element {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-background px-4 py-8 text-foreground">
      <ContentSignInForm />
    </main>
  )
}
