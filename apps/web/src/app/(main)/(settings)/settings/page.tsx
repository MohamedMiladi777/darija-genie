import Link from "next/link"

import SettingsChrome from "@/app/(main)/(settings)/_components/settings-chrome"
import {
  ChevronRightIcon,
  LanguagesIcon,
  MicIcon,
  TextSizeIcon,
  ThemeIcon,
} from "@/components/icons"
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemSeparator,
  ItemTitle,
} from "@workspace/ui/components/item"

const settingsItems = [
  {
    title: "Theme Settings",
    description: "Change between light and dark mode",
    icon: ThemeIcon,
    href: "/settings/theme",
  },
  {
    title: "Text Script",
    description: "Change between Arabic, Latin scripts",
    icon: LanguagesIcon,
    href: "/settings/script",
  },
  {
    title: "Interaction Settings",
    description: "Enable Audio interaction, text, or both",
    icon: MicIcon,
    href: "/settings/interaction",
  },
  {
    title: "Font Size",
    description: "Choose a comfortable dialogue text size",
    icon: TextSizeIcon,
    href: "/settings/font-size",
  },
] as const

function SettingsRow({
  item,
}: {
  item: (typeof settingsItems)[number]
}): React.JSX.Element {
  const Icon = item.icon

  return (
    <Item
      // Item draws the row; `render` makes the row itself the link.
      render={<Link href={item.href} />}
      className="h-20 flex-nowrap gap-4 rounded-none py-0 font-[family-name:var(--font-inter)] focus-visible:ring-inset md:h-[78px]"
    >
      <ItemMedia className="hidden size-9 translate-y-0! self-center! rounded-lg bg-info text-info-foreground md:flex">
        <Icon aria-hidden="true" className="size-[18px]" />
      </ItemMedia>
      <ItemContent className="min-w-0 gap-0">
        <ItemTitle className="text-base leading-6 text-foreground">
          {item.title}
        </ItemTitle>
        <ItemDescription className="line-clamp-1 leading-5">
          {item.description}
        </ItemDescription>
      </ItemContent>
      <ItemActions>
        <ChevronRightIcon
          aria-hidden="true"
          className="size-4 text-muted-foreground"
        />
      </ItemActions>
    </Item>
  )
}

export default function SettingsPage(): React.JSX.Element {
  return (
    <main className="min-h-dvh bg-background">
      <div className="min-w-0 flex-1">
        <SettingsChrome mobileTitle="Settings" mobileBackHref="/learning" />

        <section className="mx-auto w-full max-w-[402px] pt-[18px] pb-20 md:max-w-2xl md:px-8 md:pt-6 md:pb-10">
          <div className="overflow-hidden md:rounded-2xl md:border md:border-border md:bg-card md:shadow-xs">
            {settingsItems.map((item, index) => (
              <div key={item.title}>
                <SettingsRow item={item} />
                {index < settingsItems.length - 1 ? (
                  <ItemSeparator className="my-0 bg-foreground/20 md:mx-4 md:w-auto md:bg-border" />
                ) : null}
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  )
}
