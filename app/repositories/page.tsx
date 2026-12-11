import { getUserRepositories } from "@/modules/dashboard/actions/github";
import { RepositoriesView } from "@/modules/dashboard/components/repo-view";

// export const dynamic = "force-dynamic";

export default async function RepositoriesPage() {
  const repositories = await getUserRepositories();
  return <RepositoriesView initialRepositories={repositories} />;
}