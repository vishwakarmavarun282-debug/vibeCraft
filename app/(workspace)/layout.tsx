import React, { Suspense } from "react";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { DashboardSidebar } from "@/modules/dashboard/components/dashboard-sidebar";
import { WorkspaceSidebarLoader } from "@/modules/dashboard/components/workspace-sidebar-loader";

export default function WorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full max-w-full overflow-x-hidden bg-background">
        <Suspense fallback={<DashboardSidebar initialPlaygroundData={[]} />}>
          <WorkspaceSidebarLoader />
        </Suspense>

        <SidebarInset className="min-w-0 flex-1 overflow-x-hidden">
          <main className="flex w-full max-w-full min-w-0 flex-1 flex-col overflow-x-hidden px-3 pt-3 pb-6 sm:px-6">
            {children}
          </main>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}