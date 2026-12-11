"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { FolderGit2, Home, LayoutDashboard, Settings , FolderCode , FolderKanban } from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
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

// Shared styling for every nav button: soft yellow tint, yellow icon and a
// slim left indicator when the route is active.
const navButtonClass = [
  "relative h-10 gap-3 rounded-lg px-3 text-sm font-medium text-muted-foreground",
  "transition-colors duration-200 hover:bg-muted/60 hover:text-foreground",
  "data-[active=true]:bg-[#FFD700]/10 data-[active=true]:text-foreground",
  "data-[active=true]:[&_svg]:text-[#FFD700]",
  "before:absolute before:-left-2 before:top-1/2 before:h-5 before:w-[3px] before:-translate-y-1/2",
  "before:rounded-full before:bg-[#FFD700] before:opacity-0 before:transition-opacity before:duration-200",
  "data-[active=true]:before:opacity-100",
  "group-data-[collapsible=icon]:before:hidden",
].join(" ");

export function DashboardSidebar({
  initialPlaygroundData: _initialPlaygroundData,
}: {
  initialPlaygroundData?: PlaygroundData[];
}) {
  const pathname = usePathname();

  return (
    <Sidebar variant="inset" collapsible="icon" className="border border-r">
      <SidebarHeader className="pb-2">
        <div className="flex items-center justify-center px-4 pb-3 pt-5 transition-all group-data-[collapsible=icon]:px-0 group-data-[collapsible=icon]:pt-3">
          <Image
            src="/logo.svg"
            alt="logo"
            height={60}
            width={60}
            className="transition-all duration-200 group-data-[collapsible=icon]:h-8 group-data-[collapsible=icon]:w-8"
          />
        </div>
        <div className="mx-3 h-px bg-border/60 group-data-[collapsible=icon]:mx-1" />
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup className="px-3 pt-3 group-data-[collapsible=icon]:px-2">
          <SidebarMenu className="gap-1.5">
            <SidebarMenuItem>
              <SidebarMenuButton
                asChild
                isActive={pathname === "/"}
                tooltip="Home"
                className={navButtonClass}
              >
                <Link href="/" className="flex items-center gap-3">
                  <Home className="h-4.5 w-4.5 shrink-0 transition-colors" />
                  <span className="truncate group-data-[collapsible=icon]:hidden">
                    Home
                  </span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>

            <SidebarMenuItem>
              <SidebarMenuButton
                asChild
                isActive={pathname === "/dashboard"}
                tooltip="Dashboard"
                className={navButtonClass}
              >
                <Link href="/dashboard" className="flex items-center gap-3">
                  <LayoutDashboard className="h-4.5 w-4.5 shrink-0 transition-colors" />
                  <span className="truncate group-data-[collapsible=icon]:hidden">
                    Dashboard
                  </span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>

            <SidebarMenuItem>
              <SidebarMenuButton
                asChild
                isActive={pathname === "/repositories"}
                tooltip="Repositories"
                className={navButtonClass}
              >
                <Link href="/repositories" className="flex items-center gap-3">
                  <FolderGit2 className="h-4.5 w-4.5 shrink-0 transition-colors" />
                  <span className="truncate group-data-[collapsible=icon]:hidden">
                    Repositories
                  </span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>

            <SidebarMenuItem>
              <SidebarMenuButton
                asChild
                isActive={pathname === "/projects"}
                tooltip="Projects"
                className={navButtonClass}
              >
                <Link href="/projects" className="flex items-center gap-3">
                  <FolderCode className="h-4.5 w-4.5 shrink-0 transition-colors" />
                  <span className="truncate group-data-[collapsible=icon]:hidden">
                    Projects
                  </span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>

            <SidebarMenuItem>
              <SidebarMenuButton
                asChild
                isActive={pathname === "/collections"}
                tooltip="Collections"
                className={navButtonClass}
              >
                <Link href="/collections" className="flex items-center gap-3">
                  <FolderKanban className="h-4.5 w-4.5 shrink-0 transition-colors" />
                  <span className="truncate group-data-[collapsible=icon]:hidden">
                    Collections
                  </span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>

            <SidebarMenuItem>
              <SidebarMenuButton
                asChild
                isActive={pathname === "/settings"}
                tooltip="Settings"
                className={navButtonClass}
              >
                <Link href="/settings" className="flex items-center gap-3">
                  <Settings className="h-4.5 w-4.5 shrink-0 transition-colors" />
                  <span className="truncate group-data-[collapsible=icon]:hidden">
                    Settings
                  </span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>

            
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>
      <SidebarRail />
    </Sidebar>
  );
}
