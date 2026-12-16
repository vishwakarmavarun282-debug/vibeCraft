export const instant = false;

import type { ComponentProps } from "react";
import AddNewButton from "@/modules/dashboard/components/add-new";
import AddRepo from "@/modules/dashboard/components/add-repo";
import DashboardSearchView from "@/modules/dashboard/components/dashboard-search-view";
import {
  deleteProjectById,
  duplicateProjectById,
  editProjectById,
  getAllPlaygroundForUser,
} from "@/modules/dashboard/actions";

const EmptyState = () => (
  <div className="flex w-full flex-col items-center justify-center rounded-2xl border border-dashed border-border/60 bg-card/30 px-6 py-16 text-center">
    <img
      src="/empty-state.svg"
      alt="No projects"
      className="mb-5 h-40 w-40 opacity-90"
    />
    <h2 className="text-lg font-semibold text-foreground">
      No projects found
    </h2>
    <p className="mt-1 max-w-xs text-sm text-muted-foreground">
      Create a new project to get started!
    </p>
  </div>
);

const DashboardMainPage = async () => {
  const playgrounds = await getAllPlaygroundForUser();

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-2 pb-24 pt-4 md:px-6">
      

      <section
        aria-label="Quick actions"
        className="grid w-full grid-cols-1 gap-5 md:grid-cols-2"
      >
        <AddNewButton />
        <AddRepo />
      </section>

      <section className="flex w-full flex-col">
        <DashboardSearchView
          playgrounds={playgrounds ?? []}
          onDeleteProject={deleteProjectById}
          // @ts-ignore
          onUpdateProject={editProjectById}
          onDuplicateProject={duplicateProjectById}
          emptyState={<EmptyState />}
        />
      </section>
    </div>
  );
};

export default DashboardMainPage;
