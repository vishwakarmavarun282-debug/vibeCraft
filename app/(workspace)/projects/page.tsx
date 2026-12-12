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
    <div className="flex w-full flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <div className="h-7 w-32 animate-pulse rounded-md bg-muted/60" />
          <div className="h-4 w-64 animate-pulse rounded-md bg-muted/40" />
        </div>
        <div className="h-10 w-full animate-pulse rounded-lg border border-border/70 bg-card/40 sm:w-72" />
      </div>
      <div className="h-56 w-full animate-pulse rounded-xl border border-border/70 bg-card/40" />
    </div>
  );
}

export default function ProjectsPage() {
  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col px-2 pb-24 pt-4 md:px-6">
      <Suspense fallback={<ProjectsFallback />}>
        <ProjectsContent />
      </Suspense>
    </div>
  );
}