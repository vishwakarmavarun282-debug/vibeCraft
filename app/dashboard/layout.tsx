export const instant = false;

import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { DashboardSidebar } from "@/modules/dashboard/components/dashboard-sidebar";
import { getAllPlaygroundForUser } from "@/modules/dashboard/actions";
import React from "react";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const playgroundData = await getAllPlaygroundForUser();

  const technologyIconMap: Record<string, string> = {
    REACT: "Zap",
    NEXTJS: "Lightbulb",
    EXPRESS: "Database",
    VUE: "Compass",
    HONO: "FlameIcon",
    ANGULAR: "Terminal",
  };

  const formattedPlaygroundData =
    playgroundData?.map((playground) => ({
      id: playground.id,
      name: playground.title,
      icon: technologyIconMap[playground.template] || "Code2",
    })) || [];

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full max-w-full overflow-x-hidden">
        <DashboardSidebar initialPlaygroundData={formattedPlaygroundData} />

        <SidebarInset className="min-w-0 flex-1 overflow-x-hidden">
          <div className="flex w-full max-w-full min-w-0 flex-1 flex-col overflow-x-hidden px-2 pt-2 pb-4 md:px-4">
            {children}
          </div>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}