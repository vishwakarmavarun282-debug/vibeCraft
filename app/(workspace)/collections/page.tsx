import { Suspense } from "react";
import { getCollectionsWithProjects } from "@/modules/dashboard/actions/collections";
import { CollectionsView } from "@/modules/dashboard/components/collections-view";

async function CollectionsContent() {
  const collections = await getCollectionsWithProjects();
  return <CollectionsView initialCollections={collections} />;
}

function CollectionsFallback() {
  return (
    <div className="flex w-full flex-col space-y-6 px-2 py-4 sm:px-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1.5">
          <div className="h-8 w-36 animate-pulse rounded bg-muted" />
          <div className="h-4 w-72 animate-pulse rounded bg-muted" />
        </div>
        <div className="flex gap-2.5">
          <div className="h-9 w-56 animate-pulse rounded bg-muted" />
          <div className="h-9 w-36 animate-pulse rounded bg-muted" />
        </div>
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="h-72 animate-pulse rounded-xl border bg-muted/40 lg:col-span-5" />
        <div className="h-72 animate-pulse rounded-xl border bg-muted/40 lg:col-span-7" />
      </div>
    </div>
  );
}

export default function CollectionsPage() {
  return (
    <Suspense fallback={<CollectionsFallback />}>
      <CollectionsContent />
    </Suspense>
  );
}