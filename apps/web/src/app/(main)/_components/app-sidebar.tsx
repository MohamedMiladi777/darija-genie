"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

import type { LearningNavigationItem } from "./learning-navigation"
import { LogoMarkCompact, LogoMarkOnSidebar } from "@/components/assets/logo"
import {
  LearningIcon,
  SettingsIcon,
  TestingIcon,
  type AppIcon,
} from "@/components/icons"
import { Avatar, AvatarFallback } from "@workspace/ui/components/avatar"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from "@workspace/ui/components/sidebar"
import { cn } from "@workspace/ui/lib/utils"

interface NavigationItem {
  value: LearningNavigationItem
  label: string
  icon: AppIcon
  href: string
}

const navigationItems: readonly NavigationItem[] = [
  {
    value: "testing",
    label: "Testing",
    icon: TestingIcon,
    href: "/testing",
  },
  {
    value: "learning",
    label: "Learning",
    href: "/learning",
    icon: LearningIcon,
  },
  {
    value: "settings",
    label: "Settings",
    href: "/settings",
    icon: SettingsIcon,
  },
]

export function AppSidebar(): React.JSX.Element | null {
  const pathname = usePathname()
  const { state, isMobile } = useSidebar()

  if (pathname.includes("/geniechat")) return null

  const isCollapsed = state === "collapsed" && !isMobile

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader
        className={cn(
          "items-center justify-center gap-0 border-b border-sidebar-border p-0 transition-[height] duration-200 ease-linear",
          isCollapsed ? "h-16" : "h-[132px] px-4"
        )}
      >
        <Link
          href="/learning"
          aria-label="Darija Genie — go to Learning"
          className="flex items-center justify-center rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:ring-offset-2 focus-visible:ring-offset-sidebar"
        >
          {isCollapsed ? (
            <LogoMarkCompact className="h-8 w-auto" />
          ) : (
            <LogoMarkOnSidebar className="h-[106px] w-[120px]" />
          )}
        </Link>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {navigationItems.map((item) => {
                const isActive =
                  pathname === item.href || pathname.startsWith(`${item.href}/`)
                const Icon = item.icon

                return (
                  <SidebarMenuItem key={item.value}>
                    <SidebarMenuButton
                      render={
                        <Link
                          href={item.href}
                          aria-current={isActive ? "page" : undefined}
                        />
                      }
                      isActive={isActive}
                      tooltip={item.label}
                      className="data-active:bg-sidebar-primary! data-active:text-sidebar-primary-foreground!"
                    >
                      <Icon aria-hidden="true" className="size-4 shrink-0" />
                      <span>{item.label}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                )
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        {/* Information only, so not a button. The collapsed menu has room for
            just the initials. */}
        <div className="flex items-center gap-2 p-2 group-data-[collapsible=icon]:p-0">
          <Avatar className="after:hidden">
            <AvatarFallback className="bg-sidebar-primary text-xs font-bold text-sidebar-primary-foreground">
              DJ
            </AvatarFallback>
          </Avatar>
          <div className="grid min-w-0 flex-1 leading-tight group-data-[collapsible=icon]:hidden">
            <span className="truncate text-sm font-medium text-sidebar-foreground">
              Darija Learner
            </span>
            <span className="truncate text-xs text-sidebar-foreground/60">
              Beginner
            </span>
          </div>
        </div>
      </SidebarFooter>

      <SidebarRail />
    </Sidebar>
  )
}

export default AppSidebar
