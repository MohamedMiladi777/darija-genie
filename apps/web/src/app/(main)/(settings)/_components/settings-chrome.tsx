import { BackLink, MobileStatusBar } from "@/components/scenario-page-chrome"

interface SettingsChromeProps {
  mobileTitle: string
  mobileBackHref: string
  secondaryTitle?: string
}

export default function SettingsChrome({
  mobileTitle,
  mobileBackHref,
  secondaryTitle,
}: SettingsChromeProps): React.JSX.Element {
  return (
    <>
      <MobileStatusBar />

      <header className="sticky top-0 z-30 mx-auto flex h-14 w-full max-w-[402px] items-center justify-between bg-background px-4 md:hidden">
        <BackLink href={mobileBackHref} />
        <h1 className="font-[family-name:var(--font-inter)] text-xl leading-6 font-medium text-foreground">
          {mobileTitle}
        </h1>
        {/* As wide as the back link, so the title stays centred. */}
        <span aria-hidden="true" className="size-9" />
      </header>

      <header className="hidden min-h-[95px] items-center justify-between border-b border-border bg-background px-8 py-5 md:flex">
        <div>
          <h1 className="font-[family-name:var(--font-sans)] text-2xl leading-8 font-bold text-foreground">
            Settings
          </h1>
          <p className="pt-0.5 font-[family-name:var(--font-lato)] text-sm leading-5 text-muted-foreground">
            Manage your preferences
          </p>
        </div>
      </header>

      {secondaryTitle ? (
        <header className="relative hidden h-[61px] items-center justify-between border-b border-border bg-card px-4 md:flex">
          <BackLink href="/settings" label="Back to settings" />
          <h2 className="absolute left-1/2 -translate-x-1/2 font-[family-name:var(--font-inter)] text-lg leading-7 font-medium text-foreground">
            {secondaryTitle}
          </h2>
        </header>
      ) : null}
    </>
  )
}
