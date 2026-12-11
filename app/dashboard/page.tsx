export const instant = false;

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
  <div className="flex flex-col items-center justify-center py-16">
    <img src="/empty-state.svg" alt="No projects" className="mb-4 h-48 w-48" />
    <h2 className="text-xl font-semibold text-gray-500">No projects found</h2>
    <p className="text-gray-400">Create a new project to get started!</p>
  </div>
);

const DashboardMainPage = async () => {
  const playgrounds = await getAllPlaygroundForUser();

  return (
    <div className="flex w-full flex-col space-y-6 px-2 pb-8 pt-2 md:px-4">
      <div className="grid w-full grid-cols-1 gap-6 md:grid-cols-2">
        <AddNewButton />
        <AddRepo />
      </div>
      <div className="mt-2 flex w-full flex-col items-center justify-center">
        <DashboardSearchView
          playgrounds={playgrounds ?? []}
          onDeleteProject={deleteProjectById}
          // @ts-ignore
          onUpdateProject={editProjectById}
          onDuplicateProject={duplicateProjectById}
          emptyState={<EmptyState />}
        />
      </div>
    </div>
  );
};

export default DashboardMainPage;