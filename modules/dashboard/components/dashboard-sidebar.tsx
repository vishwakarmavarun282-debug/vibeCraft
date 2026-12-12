"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  FolderGit2,
  Home,
  LayoutDashboard,
  Settings,
  FolderCode,
  FolderKanban,
  type LucideIcon,
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from "@/components/ui/sidebar";
import Image from "next/image";

interface PlaygroundData {
  id: string;
  name: string;
  icon: string;
}

interface NavItem {
  title: string;
  href: string;
  icon: LucideIcon;
}

const overviewItems: NavItem[] = [
  { title: "Home", href: "/", icon: Home },
  { title: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
];

const libraryItems: NavItem[] = [
  { title: "Repositories", href: "/repositories", icon: FolderGit2 },
  { title: "Projects", href: "/projects", icon: FolderCode },
  { title: "Collections", href: "/collections", icon: FolderKanban },
];

const accountItems: NavItem[] = [
  { title: "Settings", href: "/settings", icon: Settings },
];

// Shared styling for every nav button: soft yellow tint, yellow icon and a
// slim left indicator when the route is active.
const navButtonClass = [
  "relative h-10 gap-3 rounded-lg px-3 text-sm font-medium text-muted-foreground",
  "transition-all duration-200 hover:bg-muted/60 hover:text-foreground",
  "data-[active=true]:bg-[#FFD700]/10 data-[active=true]:text-foreground",
  "data-[active=true]:[&_svg]:text-[#FFD700]",
  "before:absolute before:-left-3 before:top-1/2 before:h-5 before:w-[3px] before:-translate-y-1/2",
  "before:rounded-r-full before:bg-[#FFD700] before:opacity-0 before:transition-opacity before:duration-200",
  "data-[active=true]:before:opacity-100",
  "group-data-[collapsible=icon]:before:hidden",
].join(" ");

const groupLabelClass =
  "mb-1 h-7 px-3 text-[11px] font-medium uppercase tracking-wider text-muted-foreground/60";

export function DashboardSidebar({
  initialPlaygroundData: _initialPlaygroundData,
}: {
  initialPlaygroundData?: PlaygroundData[];
}) {
  const pathname = usePathname();

  const isRouteActive = (href: string) =>
    href === "/"
      ? pathname === "/"
      : pathname === href || pathname.startsWith(`${href}/`);

  const renderItem = ({ title, href, icon: Icon }: NavItem) => (
    <SidebarMenuItem key={href}>
      <SidebarMenuButton
        asChild
        isActive={isRouteActive(href)}
        tooltip={title}
        className={navButtonClass}
      >
        <Link href={href} className="flex items-center gap-3">
          <Icon className="h-4.5 w-4.5 shrink-0 transition-colors" />
          <span className="truncate group-data-[collapsible=icon]:hidden">
            {title}
          </span>
        </Link>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );

  return (
    <Sidebar
      variant="inset"
      collapsible="icon"
      className="border-r border-border/50"
    >
      <SidebarHeader className="gap-3 pb-2 pt-4">
        <Link
          href="/"
          aria-label="VibeCraft home"
          className="flex items-center gap-3 rounded-lg px-3 outline-none transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-[#FFD700]/40 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0"
        >
          <Image
            src="/logo.svg"
            alt="logo"
            height={40}
            width={40}
            className="h-9 w-9 shrink-0 transition-all duration-200 group-data-[collapsible=icon]:h-8 group-data-[collapsible=icon]:w-8"
          />
          <span className="text-lg font-semibold tracking-tight text-foreground group-data-[collapsible=icon]:hidden">
            Vibe<span className="text-[#FFD700]">Craft</span>
          </span>
        </Link>
        <div className="mx-3 h-px bg-border/60 group-data-[collapsible=icon]:mx-1" />
      </SidebarHeader>

      <SidebarContent className="gap-0">
        <SidebarGroup className="px-3 pt-3 group-data-[collapsible=icon]:px-2">
          <SidebarGroupLabel className={groupLabelClass}>
            Overview
          </SidebarGroupLabel>
          <SidebarMenu className="gap-1">
            {overviewItems.map(renderItem)}
          </SidebarMenu>
        </SidebarGroup>

        <SidebarGroup className="px-3 pt-2 group-data-[collapsible=icon]:px-2">
          <SidebarGroupLabel className={groupLabelClass}>
            Library
          </SidebarGroupLabel>
          <SidebarMenu className="gap-1">
            {libraryItems.map(renderItem)}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="px-3 pb-4 group-data-[collapsible=icon]:px-2">
        <div className="mx-1 mb-1 h-px bg-border/60" />
        <SidebarMenu className="gap-1">
          {accountItems.map(renderItem)}
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}