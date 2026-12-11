"use client";

import { useMemo, useState } from "react";
import { Search, FolderOpen } from "lucide-react";
import { Input } from "@/components/ui/input";
import ProjectTable from "@/modules/dashboard/components/project-table";
import {
  deleteProjectById,
  duplicateProjectById,
  editProjectById,
} from "@/modules/dashboard/actions";
import type { CollectionSummary } from "@/modules/dashboard/actions/bulk";
import type { Project } from "@/modules/dashboard/types";

type ProjectWithUser = Omit<Project, "user" | "description" | "updateAt"> & {
  description?: string | null;
  updatedAt?: Date | string;
  updateAt?: Date | string;
  user?: {
    name?: string | null;
    image?: string | null;
  } | null;
};

interface FilteredProjectsSectionProps {
  title: string;
  subtitle: string;
  emptyTitle: string;
  emptyDescription: string;
  projects: ProjectWithUser[];
  collections: CollectionSummary[];
}

export function FilteredProjectsSection({
  title,
  subtitle,
  emptyTitle,
  emptyDescription,
  projects,
  collections,
}: FilteredProjectsSectionProps) {
  const [searchQuery, setSearchQuery] = useState("");

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return projects;
    return projects.filter(
      (project) =>
        project.title.toLowerCase().includes(q) ||
        (project.description ?? "").toLowerCase().includes(q) ||
        project.template.toLowerCase().includes(q),
    );
  }, [projects, searchQuery]);

  const tableProjects = useMemo(
    () =>
      filteredProjects.map((project) => ({
        ...project,
        description: project.description ?? "",
      })),
    [filteredProjects],
  );

  return (
    <div className="flex w-full max-w-full min-w-0 flex-col space-y-5">
      {/* Header + Search */}
      <div className="flex w-full min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="truncate text-2xl font-bold tracking-tight">
            {title}
          </h1>
          <p className="truncate text-sm text-muted-foreground">{subtitle}</p>
        </div>

        <div className="relative w-full min-w-0 sm:w-64 md:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={`Search ${title.toLowerCase()}...`}
            className="h-9 pl-9"
          />
        </div>
      </div>

      {/* Table or Empty State */}
      {tableProjects.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed px-4 py-16 text-center">
          <FolderOpen className="mb-3 h-10 w-10 text-muted-foreground" />
          <h2 className="text-base font-semibold">{emptyTitle}</h2>
          <p className="mt-1 max-w-md text-sm text-muted-foreground">
            {searchQuery.trim()
              ? `No ${title.toLowerCase()} match "${searchQuery}".`
              : emptyDescription}
          </p>
        </div>
      ) : (
        <ProjectTable
          projects={tableProjects}
          collections={collections}
          onUpdateProject={editProjectById}
          onDeleteProject={deleteProjectById}
          onDuplicateProject={duplicateProjectById}
        />
      )}
    </div>
  );
}