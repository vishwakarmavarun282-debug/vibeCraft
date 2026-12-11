import { Suspense } from "react";
import { getStarterProjectsForUser } from "@/modules/dashboard/actions";
import { getCollectionSummariesForUser } from "@/modules/dashboard/actions/collections";
import { FilteredProjectsSection } from "@/modules/dashboard/components/filtered-projects-section";

async function ProjectsContent() {
  const [projects, collections] = await Promise.all([
    getStarterProjectsForUser(),
    getCollectionSummariesForUser(),
  ]);

  return (
    <FilteredProjectsSection
      title="Projects"
      subtitle="All projects created from starter templates."
      emptyTitle="No starter template projects yet"
      emptyDescription="Create a project from a starter template on the Dashboard to see it listed here."
      projects={projects}
      collections={collections}
    />
  );
}

function ProjectsFallback() {
  return (
    <div className="flex w-full flex-col space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1.5">
          <div className="h-7 w-32 animate-pulse rounded bg-muted" />
          <div className="h-4 w-64 animate-pulse rounded bg-muted" />
        </div>
        <div className="h-9 w-full animate-pulse rounded bg-muted sm:w-64" />
      </div>
      <div className="h-64 w-full animate-pulse rounded-lg border bg-muted/40" />
    </div>
  );
}

export default function ProjectsPage() {
  return (
    <Suspense fallback={<ProjectsFallback />}>
      <ProjectsContent />
    </Suspense>
  );
}