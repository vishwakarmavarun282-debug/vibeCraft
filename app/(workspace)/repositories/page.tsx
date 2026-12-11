import { Suspense } from "react";
import { getUserRepositories } from "@/modules/dashboard/actions/github";
import { RepositoriesView } from "@/modules/dashboard/components/repo-view";

async function RepositoriesContent() {
  const repositories = await getUserRepositories();
  return <RepositoriesView initialRepositories={repositories} />;
}

function RepositoriesFallback() {
  return (
    <div className="flex w-full flex-col space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1.5">
          <div className="h-7 w-40 animate-pulse rounded bg-muted" />
          <div className="h-4 w-72 animate-pulse rounded bg-muted" />
        </div>
        <div className="h-9 w-full animate-pulse rounded bg-muted sm:w-64" />
      </div>
      <div className="h-64 w-full animate-pulse rounded-lg border bg-muted/40" />
    </div>
  );
}

export default function RepositoriesPage() {
  return (
    <Suspense fallback={<RepositoriesFallback />}>
      <RepositoriesContent />
    </Suspense>
  );
}