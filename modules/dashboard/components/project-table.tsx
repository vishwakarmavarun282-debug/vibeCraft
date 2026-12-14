"use client";

import Image from "next/image";
import { format } from "date-fns";
import type { Project } from "../types";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  MoreHorizontal,
  Edit3,
  Trash2,
  ExternalLink,
  Copy,
  Download,
  Eye,
  FolderPlus,
  CheckSquare,
  Check,
  Minus,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  addProjectsToCollection,
  bulkDeleteProjectsByIds,
  type CollectionSummary,
} from "@/modules/dashboard/actions/bulk";

interface ProjectUser {
  name?: string | null;
  image?: string | null;
}

type ProjectWithUser = Omit<Project, "user"> & {
  runtimeLabel?: string | null;
  user?: ProjectUser | null;
};

interface EditProjectData {
  title: string;
  description: string;
}

interface ProjectTableProps {
  projects: ProjectWithUser[];
  collections?: CollectionSummary[];
  onUpdateProject?: (
    projectId: string,
    data: EditProjectData,
  ) => Promise<unknown> | void;
  onDeleteProject?: (projectId: string) => Promise<unknown> | void;
  onDuplicateProject?: (projectId: string) => Promise<unknown> | void;
  onMarkasFavourite?: (projectId: string) => Promise<unknown> | void;
}

/**
 * Compact square checkbox used for row + header selection.
 * - unchecked: muted outline, brightens to yellow on hover
 * - checked: solid yellow with dark check
 * - indeterminate: solid yellow with dark dash (header only)
 */
function SelectBox({
  checked,
  label,
  onClick,
}: {
  checked: boolean | "indeterminate";
  label: string;
  onClick: (e: React.MouseEvent<HTMLButtonElement>) => void;
}) {
  const isOn = checked === true || checked === "indeterminate";

  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked === "indeterminate" ? "mixed" : checked}
      aria-label={label}
      onClick={onClick}
      className={[
        "flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-[5px] border transition-all duration-150",
        "outline-none focus-visible:ring-2 focus-visible:ring-[#FFD700]/50",
        isOn
          ? "border-[#FFD700] bg-[#FFD700] text-zinc-950"
          : "border-zinc-600 bg-transparent text-transparent hover:border-[#FFD700]/80 hover:bg-[#FFD700]/10",
      ].join(" ")}
    >
      {checked === "indeterminate" ? (
        <Minus className="h-3 w-3 stroke-3" />
      ) : (
        <Check
          className={[
            "h-3 w-3 stroke-3 transition-all duration-150",
            isOn ? "scale-100 opacity-100" : "scale-50 opacity-0",
          ].join(" ")}
        />
      )}
    </button>
  );
}

export default function ProjectTable({
  projects,
  collections = [],
  onUpdateProject,
  onDeleteProject,
  onDuplicateProject,
}: ProjectTableProps) {
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [bulkDeleteDialogOpen, setBulkDeleteDialogOpen] = useState(false);
  const [collectionDialogOpen, setCollectionDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [selectedProject, setSelectedProject] =
    useState<ProjectWithUser | null>(null);
  const [selectedCollectionId, setSelectedCollectionId] = useState<string>("");
  const [newCollectionName, setNewCollectionName] = useState<string>("");
  const [editData, setEditData] = useState<EditProjectData>({
    title: "",
    description: "",
  });
  const [isLoading, setIsLoading] = useState(false);

  // Keep selected IDs synced if list filters/changes
  useEffect(() => {
    const validIds = new Set(projects.map((p) => p.id));
    setSelectedIds((prev) => prev.filter((id) => validIds.has(id)));
  }, [projects]);

  // Press Esc to leave selection mode (ignored while a dialog is open)
  useEffect(() => {
    if (!selectionMode) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (deleteDialogOpen || bulkDeleteDialogOpen || collectionDialogOpen) {
        return;
      }
      setSelectionMode(false);
      setSelectedIds([]);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    selectionMode,
    deleteDialogOpen,
    bulkDeleteDialogOpen,
    collectionDialogOpen,
  ]);

  const allSelected = useMemo(
    () => projects.length > 0 && selectedIds.length === projects.length,
    [projects.length, selectedIds.length],
  );

  const someSelected = selectedIds.length > 0 && !allSelected;

  const toggleSelectionMode = () => {
    if (selectionMode) {
      setSelectionMode(false);
      setSelectedIds([]);
    } else {
      setSelectionMode(true);
    }
  };

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(projects.map((p) => p.id));
    }
  };

  const toggleSelectRow = (projectId: string) => {
    setSelectedIds((prev) =>
      prev.includes(projectId)
        ? prev.filter((id) => id !== projectId)
        : [...prev, projectId],
    );
  };

  const handleEditClick = (project: ProjectWithUser) => {
    setSelectedProject(project);
    setEditData({
      title: project.title,
      description: project.description || "",
    });
    setEditDialogOpen(true);
  };

  const handleDeleteClick = (project: ProjectWithUser) => {
    setSelectedProject(project);
    setDeleteDialogOpen(true);
  };

  const handleUpdateProject = async () => {
    if (!selectedProject || !onUpdateProject) return;

    setIsLoading(true);
    try {
      await onUpdateProject(selectedProject.id, editData);
      setEditDialogOpen(false);
      setSelectedProject(null);
      toast.success("Project updated successfully");
    } catch (error) {
      toast.error("Failed to update project");
      console.error("Error updating project:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteProject = async () => {
    if (!selectedProject || !onDeleteProject) return;

    setIsLoading(true);
    try {
      await onDeleteProject(selectedProject.id);
      setSelectedIds((prev) => prev.filter((id) => id !== selectedProject.id));
      setDeleteDialogOpen(false);
      setSelectedProject(null);
      toast.success("Project deleted successfully");
    } catch (error) {
      toast.error("Failed to delete project");
      console.error("Error deleting project:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return;

    setIsLoading(true);
    try {
      const result = await bulkDeleteProjectsByIds(selectedIds);
      if (!result.success) {
        toast.error(result.error || "Failed to delete selected projects");
        return;
      }

      toast.success(`Deleted ${selectedIds.length} project(s)`);
      setSelectedIds([]);
      setSelectionMode(false);
      setBulkDeleteDialogOpen(false);
    } catch (error) {
      console.error("Bulk delete error:", error);
      toast.error("Failed to delete selected projects");
    } finally {
      setIsLoading(false);
    }
  };

  const handleConfirmAddToCollection = async () => {
    if (selectedIds.length === 0) return;

    setIsLoading(true);
    try {
      const result = await addProjectsToCollection({
        projectIds: selectedIds,
        collectionId: newCollectionName.trim()
          ? undefined
          : selectedCollectionId,
        newCollectionName: newCollectionName.trim() || undefined,
      });

      if (!result.success) {
        toast.error(result.error || "Failed to add projects to collection");
        return;
      }

      toast.success(
        `Added ${selectedIds.length} project(s) to ${result.collectionName || "collection"}`,
      );
      setSelectedIds([]);
      setSelectionMode(false);
      setNewCollectionName("");
      setSelectedCollectionId("");
      setCollectionDialogOpen(false);
    } catch (error) {
      console.error("Add to collection error:", error);
      toast.error("Failed to add projects to collection");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDuplicateProject = async (project: ProjectWithUser) => {
    if (!onDuplicateProject) return;

    setIsLoading(true);
    try {
      await onDuplicateProject(project.id);
      toast.success("Project duplicated successfully");
    } catch (error) {
      toast.error("Failed to duplicate project");
      console.error("Error duplicating project:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const copyProjectUrl = async (projectId: string) => {
    if (typeof window === "undefined") return;
    const url = `${window.location.origin}/playground/${projectId}`;
    try {
      await navigator.clipboard?.writeText(url);
      toast.success("Project URL copied to clipboard");
    } catch (error) {
      console.error("Failed to copy project URL:", error);
      toast.error("Failed to copy project URL");
    }
  };

  // Shared classes for the collapsible checkbox column (header + body cells)
  const checkCellClass = [
    "relative align-middle transition-[padding] duration-200 ease-out",
    selectionMode ? "pl-4 pr-1" : "p-0",
  ].join(" ");

  const checkWrapClass = [
    "flex items-center justify-center overflow-hidden transition-all duration-200 ease-out",
    selectionMode
      ? "w-[22px] p-0.5 opacity-100"
      : "pointer-events-none w-0 p-0 opacity-0",
  ].join(" ");

  return (
    <>
      <div className="w-full max-w-full min-w-0 overflow-hidden rounded-xl border border-border/70 bg-card/40">
        {/* Subtle top toolbar inside table card */}
        <div className="flex min-h-11.5 items-center justify-between border-b border-border/60 px-4 py-2.5">
          <div className="flex items-center gap-2.5 text-xs text-muted-foreground">
            <span>
              {projects.length} {projects.length === 1 ? "project" : "projects"}
            </span>
            {selectionMode && selectedIds.length > 0 && (
              <span
                aria-live="polite"
                className="rounded-full border border-[#FFD700]/20 bg-[#FFD700]/10 px-2.5 py-0.5 font-medium text-[#FFD700]"
              >
                {selectedIds.length} selected
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {selectionMode && projects.length > 0 && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={toggleSelectAll}
                className="h-7 px-2.5 text-xs text-muted-foreground hover:text-foreground"
              >
                {allSelected ? "Deselect all" : "Select all"}
              </Button>
            )}

            <Button
              type="button"
              variant={selectionMode ? "secondary" : "outline"}
              size="sm"
              onClick={toggleSelectionMode}
              disabled={projects.length === 0}
              className="h-7 gap-1.5 rounded-lg px-3 text-xs transition-all duration-200"
            >
              {selectionMode ? (
                <>
                  <X className="h-3.5 w-3.5" />
                  <span>Cancel</span>
                </>
              ) : (
                <>
                  <CheckSquare className="h-3.5 w-3.5 text-[#FFD700]" />
                  <span>Select</span>
                </>
              )}
            </Button>
          </div>
        </div>

        <div className="w-full max-w-full min-w-0 overflow-x-auto">
          <Table className="w-full">
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                {/* Collapsible checkbox column: keeps header + rows aligned */}
                <TableHead className={checkCellClass}>
                  <div className={checkWrapClass}>
                    <SelectBox
                      checked={
                        allSelected
                          ? true
                          : someSelected
                            ? "indeterminate"
                            : false
                      }
                      label={allSelected ? "Deselect all projects" : "Select all projects"}
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleSelectAll();
                      }}
                    />
                  </div>
                </TableHead>
                <TableHead className="w-[45%]">Project</TableHead>
                <TableHead className="whitespace-nowrap">Template</TableHead>
                <TableHead className="whitespace-nowrap">Created</TableHead>
                <TableHead className="whitespace-nowrap">User</TableHead>
                <TableHead className="w-12.5 text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {projects.map((project) => {
                const userObj = project.user;
                const userName = userObj?.name || "User";
                const userImage = userObj?.image || "/placeholder.svg";
                const isSelected = selectedIds.includes(project.id);

                return (
                  <TableRow
                    key={project.id}
                    data-state={isSelected ? "selected" : undefined}
                    onClick={
                      selectionMode
                        ? () => toggleSelectRow(project.id)
                        : undefined
                    }
                    className={[
                      "transition-colors duration-200",
                      selectionMode ? "cursor-pointer select-none" : "",
                      "hover:bg-muted/40",
                      // Override the default grey "selected" background with a soft brand tint
                      "data-[state=selected]:bg-[#FFD700]/6 data-[state=selected]:hover:bg-[#FFD700]/10",
                    ].join(" ")}
                  >
                    {/* Checkbox cell + left accent bar */}
                    <TableCell className={checkCellClass}>
                      <span
                        aria-hidden
                        className={[
                          "absolute inset-y-0 left-0 w-0.5 rounded-r bg-[#FFD700] transition-opacity duration-200",
                          selectionMode && isSelected
                            ? "opacity-100"
                            : "opacity-0",
                        ].join(" ")}
                      />
                      <div className={checkWrapClass}>
                        <SelectBox
                          checked={isSelected}
                          label={
                            isSelected
                              ? `Deselect ${project.title}`
                              : `Select ${project.title}`
                          }
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleSelectRow(project.id);
                          }}
                        />
                      </div>
                    </TableCell>

                    <TableCell className="max-w-55 font-medium sm:max-w-xs md:max-w-md">
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex min-w-0 flex-col">
                          {selectionMode ? (
                            <span className="truncate font-semibold text-foreground">
                              {project.title}
                            </span>
                          ) : (
                            <Link
                              href={`/playground/${project.id}`}
                              className="truncate hover:underline"
                            >
                              <span className="font-semibold">
                                {project.title}
                              </span>
                            </Link>
                          )}
                          {project.description && (
                            <span className="truncate text-sm text-muted-foreground">
                              {project.description}
                            </span>
                          )}
                        </div>
                      </div>
                    </TableCell>

                    <TableCell className="whitespace-nowrap">
                      <Badge
                        variant="outline"
                        className="border-[#FFD700] bg-[#E93F3F15] text-[#FFD700]"
                      >
                        {project.runtimeLabel || project.template}
                      </Badge>
                    </TableCell>

                    <TableCell className="whitespace-nowrap">
                      {format(new Date(project.createdAt), "MMM d, yyyy")}
                    </TableCell>

                    <TableCell className="whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-muted">
                          <Image
                            src={userImage}
                            alt={userName}
                            width={32}
                            height={32}
                            className="object-cover"
                          />
                        </div>
                        <span className="max-w-35 truncate text-sm">
                          {userName}
                        </span>
                      </div>
                    </TableCell>

                    <TableCell
                      className="text-right"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <DropdownMenu>
                        <DropdownMenuTrigger
                          render={
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                            >
                              <MoreHorizontal className="h-4 w-4" />
                              <span className="sr-only">Open menu</span>
                            </Button>
                          }
                        />
                        <DropdownMenuContent align="end" className="w-48">
                          <DropdownMenuItem
                            render={
                              <Link
                                href={`/playground/${project.id}`}
                                className="flex w-full cursor-pointer items-center"
                              >
                                <Eye className="mr-2 h-4 w-4" />
                                Open Project
                              </Link>
                            }
                          />

                          <DropdownMenuItem
                            render={
                              <Link
                                href={`/playground/${project.id}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex w-full cursor-pointer items-center"
                              >
                                <ExternalLink className="mr-2 h-4 w-4" />
                                Open in New Tab
                              </Link>
                            }
                          />

                          <DropdownMenuSeparator />

                          <DropdownMenuItem
                            onClick={() => handleEditClick(project)}
                            className="cursor-pointer"
                          >
                            <Edit3 className="mr-2 h-4 w-4" />
                            Edit Project
                          </DropdownMenuItem>

                          <DropdownMenuItem
                            onClick={() => void handleDuplicateProject(project)}
                            className="cursor-pointer"
                          >
                            <Copy className="mr-2 h-4 w-4" />
                            Duplicate
                          </DropdownMenuItem>

                          <DropdownMenuItem
                            onClick={() => void copyProjectUrl(project.id)}
                            className="cursor-pointer"
                          >
                            <Download className="mr-2 h-4 w-4" />
                            Copy URL
                          </DropdownMenuItem>

                          <DropdownMenuSeparator />

                          <DropdownMenuItem
                            onClick={() => handleDeleteClick(project)}
                            className="cursor-pointer text-destructive focus:text-destructive"
                          >
                            <Trash2 className="mr-2 h-4 w-4" />
                            Delete Project
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Smooth Floating Bulk Action Bar */}
      <div
        className={[
          "fixed bottom-6 left-1/2 z-50 -translate-x-1/2 transition-all duration-300 ease-out",
          selectionMode && selectedIds.length > 0
            ? "translate-y-0 opacity-100"
            : "pointer-events-none translate-y-4 opacity-0",
        ].join(" ")}
      >
        <div className="flex items-center gap-1.5 rounded-full border border-zinc-800 bg-zinc-950/95 p-1.5 pl-4 text-zinc-100 shadow-2xl shadow-black/60 backdrop-blur-md">
          <div className="flex items-center gap-2 pr-2">
            <span className="whitespace-nowrap text-xs font-semibold text-zinc-100">
              <span className="text-[#FFD700]">{selectedIds.length}</span>{" "}
              selected
            </span>
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              aria-label="Clear selection"
              className="rounded-full p-1 text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-zinc-100"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mx-1 h-5 w-px bg-zinc-800" />

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setCollectionDialogOpen(true)}
            className="h-8 gap-1.5 rounded-full px-3.5 text-xs font-medium text-zinc-100 hover:bg-zinc-800 hover:text-[#FFD700]"
          >
            <FolderPlus className="h-3.5 w-3.5 text-[#FFD700]" />
            <span>Add to collection</span>
          </Button>

          <div className="mx-1 h-5 w-px bg-zinc-800" />

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setBulkDeleteDialogOpen(true)}
            className="h-8 gap-1.5 rounded-full px-3.5 text-xs font-medium text-red-400 hover:bg-red-500/15 hover:text-red-300"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Delete</span>
          </Button>
        </div>
      </div>

      {/* Add to Collection Dialog */}
      <Dialog
        open={collectionDialogOpen}
        onOpenChange={setCollectionDialogOpen}
      >
        <DialogContent className="border-border/40 bg-background/95 p-6 shadow-2xl backdrop-blur-xl sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add to Collection</DialogTitle>
            <DialogDescription>
              Add {selectedIds.length} selected project(s) to an existing
              collection or create a new one.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-3">
            {collections.length > 0 && (
              <div className="grid gap-2">
                <Label htmlFor="existing-collection">Existing Collection</Label>
                <select
                  id="existing-collection"
                  value={selectedCollectionId}
                  onChange={(e) => {
                    setSelectedCollectionId(e.target.value);
                    if (e.target.value) setNewCollectionName("");
                  }}
                  className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option value="">Select a collection...</option>
                  {collections.map((col) => (
                    <option key={col.id} value={col.id}>
                      {col.name} ({col.projectCount})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="grid gap-2">
              <Label htmlFor="new-collection-name">
                {collections.length > 0
                  ? "Or Create New Collection"
                  : "Collection Name"}
              </Label>
              <Input
                id="new-collection-name"
                value={newCollectionName}
                onChange={(e) => {
                  setNewCollectionName(e.target.value);
                  if (e.target.value.trim()) setSelectedCollectionId("");
                }}
                placeholder="e.g. Frontend Starters"
              />
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setCollectionDialogOpen(false)}
              disabled={isLoading}
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={() => void handleConfirmAddToCollection()}
              disabled={
                isLoading ||
                (!selectedCollectionId && !newCollectionName.trim())
              }
            >
              {isLoading ? "Saving..." : "Add to Collection"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Bulk Delete Confirmation Dialog */}
      <AlertDialog
        open={bulkDeleteDialogOpen}
        onOpenChange={setBulkDeleteDialogOpen}
      >
        <AlertDialogContent className="border-destructive/20 bg-background/95 p-6 shadow-2xl backdrop-blur-xl sm:max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle>
              Delete {selectedIds.length} Project(s)?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This action is permanent and will remove all selected projects
              and their saved files.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isLoading}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => void handleBulkDelete()}
              disabled={isLoading}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isLoading ? "Deleting..." : `Delete ${selectedIds.length}`}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Single Edit Project Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="border-border/40 bg-background/95 p-6 shadow-2xl backdrop-blur-xl sm:max-w-lg sm:p-7">
          <DialogHeader className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-primary/20 bg-primary/10 text-primary shadow-inner">
                <Edit3 className="h-5 w-5" />
              </div>
              <div>
                <DialogTitle className="text-xl font-semibold tracking-wider text-foreground">
                  Edit Project
                </DialogTitle>
                <DialogDescription className="mt-0.5 text-sm text-muted-foreground">
                  Make changes to your project details below.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <div className="grid gap-5 py-5">
            <div className="grid gap-2">
              <Label
                htmlFor="title"
                className="text-xs font-medium uppercase tracking-wider text-muted-foreground"
              >
                Project Title
              </Label>
              <Input
                id="title"
                value={editData.title}
                onChange={(e) =>
                  setEditData((prev) => ({ ...prev, title: e.target.value }))
                }
                placeholder="Enter project title"
                className="h-10 border-border/60 bg-muted/30 focus-visible:ring-primary/20"
              />
            </div>

            <div className="grid gap-2">
              <Label
                htmlFor="description"
                className="text-xs font-medium uppercase tracking-wider text-muted-foreground"
              >
                Description
              </Label>
              <Textarea
                id="description"
                value={editData.description}
                onChange={(e) =>
                  setEditData((prev) => ({
                    ...prev,
                    description: e.target.value,
                  }))
                }
                placeholder="Enter project description"
                rows={4}
                className="resize-none border-border/60 bg-muted/30 leading-relaxed focus-visible:ring-primary/20"
              />
            </div>
          </div>

          <DialogFooter className="gap-3 sm:gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setEditDialogOpen(false)}
              disabled={isLoading}
              className="border-border/60 px-4 transition-all hover:bg-muted hover:text-foreground"
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={() => void handleUpdateProject()}
              disabled={isLoading || !editData.title.trim()}
              className="px-5 font-medium shadow-lg shadow-primary/10 transition-all"
            >
              {isLoading ? (
                <span className="flex items-center gap-2">
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                  Saving...
                </span>
              ) : (
                "Save Changes"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Single Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent className="border-destructive/20 bg-background/95 p-6 shadow-2xl backdrop-blur-xl sm:max-w-lg sm:p-7">
          <AlertDialogHeader className="space-y-4">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-destructive/20 bg-destructive/10 text-destructive shadow-inner">
                <Trash2 className="h-5 w-5" />
              </div>
              <div className="space-y-1 pt-0.5">
                <AlertDialogTitle className="text-xl font-semibold tracking-wider text-foreground">
                  Delete Project
                </AlertDialogTitle>
                <AlertDialogDescription className="text-sm text-muted-foreground">
                  This action is irreversible and permanent.
                </AlertDialogDescription>
              </div>
            </div>

            <div className="rounded-xl border border-border/50 bg-muted/50 p-4 text-sm leading-relaxed text-muted-foreground">
              You are about to permanently delete{" "}
              <span className="font-semibold text-foreground">
                &ldquo;{selectedProject?.title}&rdquo;
              </span>
              . All associated files, code, and configuration data will be
              permanently removed.
            </div>
          </AlertDialogHeader>

          <AlertDialogFooter className="mt-6 gap-3 sm:gap-2">
            <AlertDialogCancel
              disabled={isLoading}
              className="border-border/60 px-4 transition-all hover:bg-muted hover:text-foreground"
            >
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => void handleDeleteProject()}
              disabled={isLoading}
              className="bg-destructive px-4 font-medium text-destructive-foreground shadow-lg shadow-destructive/20 transition-all hover:bg-destructive/90"
            >
              {isLoading ? (
                <span className="flex items-center gap-2">
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                  Deleting...
                </span>
              ) : (
                "Yes, Delete Project"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
