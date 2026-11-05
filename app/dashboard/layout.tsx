export const instant = false;

import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { DashboardSidebar } from "@/modules/dashboard/components/dashboard-sidebar"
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

  const formattedPlaygroundData = playgroundData?.map((playground) => ({
    id:playground.id,
    name:playground.title,
    starred:playground.Starmark?.[0]?.isMarked || false,
    icon:technologyIconMap [playground.template] || "Code2"
  })) || [];

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full overflow-x-hidden">
        {/* Dashboard Sidebar */}
        <DashboardSidebar initialPlaygroundData={formattedPlaygroundData} />
        
        {/* Use SidebarInset with minimized padding */}
        <SidebarInset>
          <div className="flex-1 flex flex-col pt-2 pb-4 px-2 md:px-4 w-full max-w-full">
            
            {children}
          </div>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}