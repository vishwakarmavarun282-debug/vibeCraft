import { getCollectionsWithProjects } from "@/modules/dashboard/actions/collections";
import { CollectionsView } from "@/modules/dashboard/components/collections-view";

// export const dynamic = "force-dynamic";

export default async function CollectionsPage() {
  const collections = await getCollectionsWithProjects();
  return <CollectionsView initialCollections={collections} />;
}