import { Button } from "@workspace/ui/components/button"

import { LogoMarkOnSidebar } from "@/components/assets/logo"
import { ThemeIcon } from "@/components/icons"
import { SidebarTrigger } from "@workspace/ui/components/sidebar"

export const Header = (): React.JSX.Element => {
  return (
    <>
      <section
        className="flex min-h-[220px] w-full flex-col justify-center gap-[13px] bg-sidebar px-4 py-[7px] sm:min-h-[208px] sm:px-6 md:hidden"
        aria-labelledby="mobile-learning-welcome-title"
      >
        <div className="flex min-h-[84px] items-start justify-between">
          <LogoMarkOnSidebar />
          <Button
            type="button"
            variant="secondary"
            size="icon"
            className="size-9 rounded-lg bg-background p-0 text-foreground hover:bg-background/90"
            aria-label="Open display settings"
          >
            <span className="flex size-4 items-center justify-center">
              <ThemeIcon aria-hidden="true" className="size-4" />
            </span>
          </Button>
        </div>
        <header>
          <h1
            id="mobile-learning-welcome-title"
            className="text-2xl leading-[33.6px] font-bold text-sidebar-foreground"
          >
            Learn Darija!
          </h1>
          <p className="font-[family-name:var(--font-lato)] text-lg leading-[27px] tracking-[-0.18px] text-sidebar-foreground/70">
            What would you like to learn today?
          </p>
        </header>
      </section>

      <header className="hidden min-h-[94px] w-full items-center justify-between px-8 py-5 md:flex">
        <div className="flex items-center gap-3">
          <SidebarTrigger />
          <div>
            <h1 className="text-2xl leading-8 font-bold text-foreground">
              Learn Darija!
            </h1>
            <p className="pt-0.5 font-[family-name:var(--font-lato)] text-sm leading-5 text-muted-foreground">
              What would you like to learn today?
            </p>
          </div>
        </div>

        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-9 rounded-lg p-0 hover:bg-accent"
          aria-label="Open settings"
        >
          <ThemeIcon aria-hidden="true" className="size-4" />
        </Button>
      </header>
    </>
  )
}

export default Header
