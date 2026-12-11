import { currentUser } from "@/modules/auth/actions";
import { getAllPlaygroundForUser } from "@/modules/dashboard/actions";
import { DashboardSidebar } from "@/modules/dashboard/components/dashboard-sidebar";

const technologyIconMap: Record<string, string> = {
  REACT: "Zap",
  NEXTJS: "Lightbulb",
  EXPRESS: "Database",
  VUE: "Compass",
  HONO: "FlameIcon",
  ANGULAR: "Terminal",
};

export async function WorkspaceSidebarLoader() {
  const user = await currentUser();
  const playgroundData = user?.id ? await getAllPlaygroundForUser() : [];

  const formattedPlaygroundData =
    playgroundData?.map((playground) => ({
      id: playground.id,
      name: playground.title,
      icon: technologyIconMap[playground.template] || "Code2",
    })) || [];

  return <DashboardSidebar initialPlaygroundData={formattedPlaygroundData} />;
}