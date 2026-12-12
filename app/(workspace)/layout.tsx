import React, { Suspense } from "react";
import {
  SidebarProvider,
  SidebarInset,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { DashboardSidebar } from "@/modules/dashboard/components/dashboard-sidebar";
import { WorkspaceSidebarLoader } from "@/modules/dashboard/components/workspace-sidebar-loader";

export default function WorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full max-w-full overflow-x-clip bg-background">
        <Suspense fallback={<DashboardSidebar initialPlaygroundData={[]} />}>
          <WorkspaceSidebarLoader />
        </Suspense>

        <SidebarInset className="min-w-0 flex-1 overflow-x-clip">
          {/* Slim top bar with the collapse toggle */}
          <header className="sticky top-0 z-30 flex h-12 shrink-0 items-center gap-2 border-b border-border/50 bg-background/80 px-3 backdrop-blur-md sm:px-5">
            <SidebarTrigger className="-ml-1.5 h-8 w-8 rounded-lg text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground" />
          </header>

          <main className="flex w-full max-w-full min-w-0 flex-1 flex-col overflow-x-clip px-2 pt-3 pb-6 sm:px-4">
            {children}
          </main>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}