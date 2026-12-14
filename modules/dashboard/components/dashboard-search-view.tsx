"use client";

import { useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import ProjectTable from "@/modules/dashboard/components/project-table";
import type { Templates } from "@prisma/client";

export interface DashboardPlaygroundItem {
  id: string;
  title: string;
  description: string | null;
  template: Templates;
  runtimeLabel?: string | null;
  isGitHubRepo?: boolean;
  createdAt: Date;
  updatedAt: Date;
  userId: string;
  user?: {
    name?: string | null;
    image?: string | null;
  } | null;
}

interface DashboardSearchViewProps {
  playgrounds: DashboardPlaygroundItem[];
  onDeleteProject?: (projectId: string) => Promise<unknown> | void;
  onUpdateProject?: (
    projectId: string,
    data: { title?: string; description?: string },
  ) => Promise<unknown> | void;
  onDuplicateProject?: (projectId: string) => Promise<unknown> | void;
  emptyState: React.ReactNode;
}

export default function DashboardSearchView({
  playgrounds,
  onDeleteProject,
  onUpdateProject,
  onDuplicateProject,
  emptyState,
}: DashboardSearchViewProps) {
  const [query, setQuery] = useState("");

  const filteredPlaygrounds = useMemo(() => {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return playgrounds;

  return playgrounds.filter((project) => {
    const titleMatch = project.title.toLowerCase().includes(normalized);
    const descriptionMatch = (project.description ?? "")
      .toLowerCase()
      .includes(normalized);
    const displayTemplate = project.runtimeLabel || project.template;
    const templateMatch =
      displayTemplate.toLowerCase().includes(normalized) ||
      project.template.toLowerCase().includes(normalized);

    return titleMatch || descriptionMatch || templateMatch;
  });
}, [playgrounds, query]);

  if (playgrounds.length === 0) {
    return <>{emptyState}</>;
  }

  return (
    <div className="flex w-full flex-col space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-lg font-semibold tracking-tight">
          Recent projects
        </h2>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search projects..."
            aria-label="Search projects"
            className="h-9 w-full rounded-md border border-input bg-background pl-9 pr-8 text-sm outline-none transition-colors placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {filteredPlaygrounds.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed py-12 text-center">
          <p className="text-sm font-medium">No matching projects</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Try searching for another project name, description, or template.
          </p>
          <button
            type="button"
            onClick={() => setQuery("")}
            className="mt-3 text-xs font-medium underline underline-offset-4 hover:text-primary"
          >
            Clear search
          </button>
        </div>
      ) : (
        <ProjectTable
        // @ts-expect-error
          projects={filteredPlaygrounds}
          onDeleteProject={onDeleteProject}
          onUpdateProject={onUpdateProject}
          onDuplicateProject={onDuplicateProject}
        />
      )}
    </div>
  );
}