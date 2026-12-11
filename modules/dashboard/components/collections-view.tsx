"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import {
  FolderPlus,
  FolderKanban,
  Search,
  Trash2,
  Edit3,
  ExternalLink,
  Unlink,
  Plus,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  createCollectionAction,
  deleteCollectionAction,
  removeProjectFromCollectionAction,
  renameCollectionAction,
  type CollectionDetail,
} from "@/modules/dashboard/actions/collections";

interface CollectionsViewProps {
  initialCollections: CollectionDetail[];
}

export function CollectionsView({ initialCollections }: CollectionsViewProps) {
  const router = useRouter();
  const [collections, setCollections] =
    useState<CollectionDetail[]>(initialCollections);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCollectionId, setActiveCollectionId] = useState<string | null>(
    initialCollections[0]?.id ?? null,
  );
  const [createOpen, setCreateOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<CollectionDetail | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CollectionDetail | null>(
    null,
  );

  const [nameInput, setNameInput] = useState("");
  const [descriptionInput, setDescriptionInput] = useState("");
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    setCollections(initialCollections);
  }, [initialCollections]);

  const filteredCollections = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return collections;
    return collections.filter(
      (col) =>
        col.name.toLowerCase().includes(q) ||
        (col.description ?? "").toLowerCase().includes(q) ||
        col.playgrounds.some((p) => p.title.toLowerCase().includes(q)),
    );
  }, [collections, searchQuery]);

  const selectedCollection = useMemo(() => {
    if (!filteredCollections.length) return null;
    return (
      filteredCollections.find((c) => c.id === activeCollectionId) ??
      filteredCollections[0]
    );
  }, [filteredCollections, activeCollectionId]);

  const openCreateModal = () => {
    setNameInput("");
    setDescriptionInput("");
    setCreateOpen(true);
  };

  const openEditModal = (col: CollectionDetail) => {
    setEditTarget(col);
    setNameInput(col.name);
    setDescriptionInput(col.description ?? "");
  };

  const handleCreate = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    startTransition(async () => {
      const res = await createCollectionAction({
        name: nameInput,
        description: descriptionInput,
      });
      if (!res.success) {
        toast.error(res.error || "Failed to create collection.");
        return;
      }
      if (res.collection) {
        setCollections((prev) => [
          res.collection!,
          ...prev.filter((c) => c.id !== res.collection!.id),
        ]);
      }
      if (res.collectionId) {
        setActiveCollectionId(res.collectionId);
      }
      toast.success("Collection created");
      setCreateOpen(false);
      router.refresh();
    });
  };

  const handleRename = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editTarget) return;

    const targetId = editTarget.id;
    const trimmedName = nameInput.trim();
    const trimmedDescription = descriptionInput.trim() || null;

    startTransition(async () => {
      const res = await renameCollectionAction(targetId, {
        name: nameInput,
        description: descriptionInput,
      });
      if (!res.success) {
        toast.error(res.error || "Failed to update collection.");
        return;
      }
      setCollections((prev) =>
        prev.map((col) =>
          col.id === targetId
            ? {
                ...col,
                name: trimmedName || col.name,
                description: trimmedDescription,
                updatedAt: new Date(),
              }
            : col,
        ),
      );
      toast.success("Collection updated");
      setEditTarget(null);
      router.refresh();
    });
  };

  const handleRemoveProject = (collectionId: string, playgroundId: string) => {
    startTransition(async () => {
      const res = await removeProjectFromCollectionAction(
        collectionId,
        playgroundId,
      );
      if (!res.success) {
        toast.error(res.error || "Failed to remove project.");
        return;
      }
      setCollections((prev) =>
        prev.map((col) =>
          col.id === collectionId
            ? {
                ...col,
                playgrounds: col.playgrounds.filter((p) => p.id !== playgroundId),
              }
            : col,
        ),
      );
      toast.success("Removed project from collection");
      router.refresh();
    });
  };

  const handleDeleteCollection = () => {
    if (!deleteTarget) return;

    const targetId = deleteTarget.id;

    startTransition(async () => {
      const res = await deleteCollectionAction(targetId);
      if (!res.success) {
        toast.error(res.error || "Failed to delete collection.");
        return;
      }
      setCollections((prev) => prev.filter((col) => col.id !== targetId));
      if (activeCollectionId === targetId) {
        setActiveCollectionId(null);
      }
      toast.success("Collection deleted");
      setDeleteTarget(null);
      router.refresh();
    });
  };

  return (
    <div className="flex w-full min-w-0 flex-col space-y-6 px-2 py-4 sm:px-4">
      {/* Top Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Collections</h1>
          <p className="text-sm text-muted-foreground">
            Organize and manage your grouped playgrounds and repositories.
          </p>
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search collections..."
              className="h-9 pl-9"
            />
          </div>

          <Button
            type="button"
            onClick={openCreateModal}
            className="h-9 gap-1.5 bg-linear-to-r from-amber-400 via-yellow-400 to-yellow-500 hover:from-amber-500 hover:via-yellow-500 hover:to-yellow-600 text-sm text-black font-semibold shadow-lg shadow-yellow-500/20 transition-all duration-300"
          >
            <Plus className="h-4 w-4" />
            <span>New Collection</span>
          </Button>
        </div>
      </div>

      {/* Main Content */}
      {filteredCollections.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed py-16 text-center">
          <FolderKanban className="mb-3 h-10 w-10 text-muted-foreground" />
          <h2 className="text-base font-semibold">No collections yet</h2>
          <p className="mt-1 max-w-sm text-sm text-muted-foreground">
            Create a collection or select projects on the Dashboard and click{" "}
            <span className="font-medium text-foreground">
              Add to collection
            </span>
            .
          </p>
          <Button
            type="button"
            onClick={openCreateModal}
            variant="outline"
            className="mt-4 gap-1.5"
          >
            <FolderPlus className="h-4 w-4" />
            <span>Create Collection</span>
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Column: Collections List */}
          <div className="space-y-3 lg:col-span-5">
            {filteredCollections.map((col) => {
              const isActive = selectedCollection?.id === col.id;
              return (
                <div
                  key={col.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => setActiveCollectionId(col.id)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setActiveCollectionId(col.id);
                    }
                  }}
                  className={`cursor-pointer rounded-xl border p-4 transition-all ${
                    isActive
                      ? "border-[#FFD700] bg-card shadow-sm"
                      : "border-border bg-card/60 hover:border-border hover:bg-card"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h2 className="truncate font-semibold text-foreground">
                        {col.name}
                      </h2>
                      {col.description && (
                        <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                          {col.description}
                        </p>
                      )}
                    </div>
                    <Badge
                      variant="outline"
                      className="shrink-0 border-[#FFD700]/60 text-[#FFD700]"
                    >
                      {col.playgrounds.length}{" "}
                      {col.playgrounds.length === 1 ? "project" : "projects"}
                    </Badge>
                  </div>

                  <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground">
                    <span>
                      Updated {format(new Date(col.updatedAt), "MMM d, yyyy")}
                    </span>

                    <div
                      className="flex items-center gap-1"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        onClick={() => openEditModal(col)}
                        aria-label={`Edit ${col.name}`}
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-destructive hover:bg-destructive/10 hover:text-destructive"
                        onClick={() => setDeleteTarget(col)}
                        aria-label={`Delete ${col.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Right Column: Projects Inside Selected Collection */}
          <div className="lg:col-span-7">
            {selectedCollection && (
              <div className="rounded-xl border border-border bg-card p-5">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
                  <div>
                    <h2 className="text-lg font-semibold">
                      {selectedCollection.name}
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      {selectedCollection.description ||
                        `${selectedCollection.playgrounds.length} grouped project(s)`}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => openEditModal(selectedCollection)}
                      className="gap-1.5"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      <span>Edit</span>
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setDeleteTarget(selectedCollection)}
                      className="gap-1.5 text-destructive hover:bg-destructive/10 hover:text-destructive"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Delete</span>
                    </Button>
                  </div>
                </div>

                {selectedCollection.playgrounds.length === 0 ? (
                  <div className="py-12 text-center text-sm text-muted-foreground">
                    No projects in this collection yet. Select projects from the
                    Dashboard and click{" "}
                    <span className="font-medium text-foreground">
                      Add to collection
                    </span>
                    .
                  </div>
                ) : (
                  <div className="mt-4 divide-y divide-border">
                    {selectedCollection.playgrounds.map((project) => (
                      <div
                        key={project.id}
                        className="flex flex-col justify-between gap-3 py-3.5 sm:flex-row sm:items-center"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <Link
                              href={`/playground/${project.id}`}
                              className="truncate font-medium text-foreground hover:underline"
                            >
                              {project.title}
                            </Link>
                            <Badge variant="secondary" className="text-[11px]">
                              {project.template}
                            </Badge>
                          </div>
                          {project.description && (
                            <p className="mt-0.5 truncate text-xs text-muted-foreground">
                              {project.description}
                            </p>
                          )}
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            nativeButton={false}
                            render={<Link href={`/playground/${project.id}`} />}
                            className="h-8 gap-1"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                            <span>Open IDE</span>
                          </Button>

                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            disabled={isPending}
                            onClick={() =>
                              handleRemoveProject(
                                selectedCollection.id,
                                project.id,
                              )
                            }
                            className="h-8 gap-1 text-muted-foreground hover:text-destructive"
                          >
                            <Unlink className="h-3.5 w-3.5" />
                            <span>Remove</span>
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Create Collection Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Create Collection</DialogTitle>
            <DialogDescription>
              Group related playgrounds or imported GitHub repositories
              together.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="collection-name">Name</Label>
              <Input
                id="collection-name"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder="e.g. React & Next.js Experiments"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="collection-description">
                Description (optional)
              </Label>
              <Textarea
                id="collection-description"
                value={descriptionInput}
                onChange={(e) => setDescriptionInput(e.target.value)}
                placeholder="Short note about this group..."
                rows={3}
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setCreateOpen(false)}
                disabled={isPending}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isPending || !nameInput.trim()}>
                {isPending ? "Creating..." : "Create"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Collection Dialog */}
      <Dialog
        open={Boolean(editTarget)}
        onOpenChange={(open) => !open && setEditTarget(null)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Collection</DialogTitle>
            <DialogDescription>
              Update the collection name or description.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleRename} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="edit-collection-name">Name</Label>
              <Input
                id="edit-collection-name"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-collection-description">Description</Label>
              <Textarea
                id="edit-collection-description"
                value={descriptionInput}
                onChange={(e) => setDescriptionInput(e.target.value)}
                rows={3}
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditTarget(null)}
                disabled={isPending}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isPending || !nameInput.trim()}>
                {isPending ? "Saving..." : "Save Changes"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Collection AlertDialog */}
      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Delete &ldquo;{deleteTarget?.name}&rdquo;?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This deletes the collection itself, while keeping your underlying
              projects intact.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteCollection}
              disabled={isPending}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isPending ? "Deleting..." : "Delete Collection"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}