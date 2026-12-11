"use client";

import React, { useState } from "react";
import {
  ChevronRight,
  File,
  Folder,
  FilePlus,
  FolderPlus,
  MoreHorizontal,
  Trash2,
  Edit3,
} from "lucide-react";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  SidebarMenuItem,
  SidebarMenuSub,
} from "@/components/ui/sidebar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import {
  NewFileDialog,
  NewFolderDialog,
  RenameFileDialog,
  RenameFolderDialog,
} from "./template-file-tree";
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
import { cn } from "@/lib/utils";

export interface TemplateFile {
  filename: string;
  fileExtension: string;
  content: string;
}

export interface TemplateFolder {
  folderName: string;
  items: (TemplateFile | TemplateFolder)[];
}

export type TemplateItem = TemplateFile | TemplateFolder;

export interface TemplateNodeProps {
  item: TemplateItem;
  onFileSelect?: (file: TemplateFile) => void;
  selectedFile?: TemplateFile;
  level: number;
  path?: string;
  onAddFile?: (file: TemplateFile, parentPath: string) => void;
  onAddFolder?: (folder: TemplateFolder, parentPath: string) => void;
  onDeleteFile?: (file: TemplateFile, parentPath: string) => void;
  onDeleteFolder?: (folder: TemplateFolder, parentPath: string) => void;
  onRenameFile?: (
    file: TemplateFile,
    newFilename: string,
    newExtension: string,
    parentPath: string,
  ) => void;
  onRenameFolder?: (
    folder: TemplateFolder,
    newFolderName: string,
    parentPath: string,
  ) => void;
}

function formatFileName(file: TemplateFile): string {
  return file.fileExtension
    ? `${file.filename}.${file.fileExtension}`
    : file.filename;
}

function getChildKey(item: TemplateItem, parentPath: string, index: number): string {
  if ("folderName" in item) {
    return `${parentPath}/folder:${item.folderName}:${index}`;
  }
  return `${parentPath}/file:${formatFileName(item)}:${index}`;
}

export const TemplateNode: React.FC<TemplateNodeProps> = ({
  item,
  onFileSelect,
  selectedFile,
  level,
  path = "",
  onAddFile,
  onAddFolder,
  onDeleteFile,
  onDeleteFolder,
  onRenameFile,
  onRenameFolder,
}) => {
  const isValidItem = Boolean(item) && typeof item === "object";
  const isFolder = isValidItem && "folderName" in item;

  const [isNewFileDialogOpen, setIsNewFileDialogOpen] = useState(false);
  const [isNewFolderDialogOpen, setIsNewFolderDialogOpen] = useState(false);
  const [isRenameDialogOpen, setIsRenameDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isOpen, setIsOpen] = useState(level < 2);

  if (!isValidItem) return null;

  // --- RENDER FILE NODE ---
  if (!isFolder) {
    const file = item as TemplateFile;
    const fileName = formatFileName(file);
    const isSelected = Boolean(
      selectedFile &&
        selectedFile.filename === file.filename &&
        selectedFile.fileExtension === file.fileExtension,
    );

    const confirmDelete = () => {
      onDeleteFile?.(file, path);
      setIsDeleteDialogOpen(false);
    };

    const handleRenameSubmit = (newFilename: string, newExtension: string) => {
      onRenameFile?.(file, newFilename, newExtension, path);
      setIsRenameDialogOpen(false);
    };

    return (
      <>
        <SidebarMenuItem>
          <div
            className={cn(
              "group flex items-center justify-between gap-1 rounded-md px-2 py-1 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
              isSelected &&
                "bg-sidebar-accent font-medium text-sidebar-accent-foreground",
            )}
          >
            <button
              type="button"
              onClick={() => onFileSelect?.(file)}
              title={fileName}
              className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-left outline-none"
            >
              <File className="h-4 w-4 shrink-0 text-muted-foreground" />
              <span className="truncate text-sm">{fileName}</span>
            </button>

            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <button
                    type="button"
                    aria-label={`Actions for ${fileName}`}
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-sm font-medium opacity-0 transition-opacity hover:bg-accent hover:text-accent-foreground focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring group-hover:opacity-100 data-popup-open:opacity-100"
                  >
                    <MoreHorizontal className="h-3.5 w-3.5" />
                  </button>
                }
              />

              <DropdownMenuContent
                align="end"
                sideOffset={6}
                className="w-40 rounded-xl border border-border bg-popover p-1.5 shadow-lg"
              >
                <DropdownMenuItem
                  onClick={() => setIsRenameDialogOpen(true)}
                  className="cursor-pointer gap-2 rounded-lg px-2.5 py-2 text-xs font-medium"
                >
                  <Edit3 className="h-3.5 w-3.5 text-muted-foreground" />
                  <span>Rename</span>
                </DropdownMenuItem>

                <DropdownMenuSeparator className="my-1" />

                <DropdownMenuItem
                  onClick={() => setIsDeleteDialogOpen(true)}
                  className="cursor-pointer gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-destructive focus:text-destructive"
                >
                  <Trash2 className="h-3.5 w-3.5 text-destructive" />
                  <span>Delete</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </SidebarMenuItem>

        <RenameFileDialog
          isOpen={isRenameDialogOpen}
          onClose={() => setIsRenameDialogOpen(false)}
          onRename={handleRenameSubmit}
          currentFilename={file.filename}
          currentExtension={file.fileExtension}
        />

        <AlertDialog
          open={isDeleteDialogOpen}
          onOpenChange={setIsDeleteDialogOpen}
        >
          <AlertDialogContent className="max-w-md gap-4 p-5 sm:rounded-xl">
            <AlertDialogHeader className="space-y-1 text-left">
              <AlertDialogTitle className="text-base font-semibold">
                Delete File
              </AlertDialogTitle>
              <AlertDialogDescription className="text-xs text-muted-foreground">
                Are you sure you want to delete &ldquo;{fileName}&rdquo;? This
                action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter className="gap-2 sm:gap-2">
              <AlertDialogCancel className="h-9 px-4 text-xs font-medium">
                Cancel
              </AlertDialogCancel>
              <AlertDialogAction
                onClick={confirmDelete}
                className="h-9 bg-destructive px-4 text-xs font-medium text-destructive-foreground hover:bg-destructive/90"
              >
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </>
    );
  }

  // --- RENDER FOLDER NODE (WITH RECURSION) ---
  const folder = item as TemplateFolder;
  const folderName = folder.folderName;
  const currentPath = path ? `${path}/${folderName}` : folderName;

  const confirmDelete = () => {
    onDeleteFolder?.(folder, path);
    setIsDeleteDialogOpen(false);
  };

  const handleCreateFile = (filename: string, extension: string) => {
    if (onAddFile) {
      onAddFile({ filename, fileExtension: extension, content: "" }, currentPath);
    }
    setIsNewFileDialogOpen(false);
  };

  const handleCreateFolder = (newFolderName: string) => {
    if (onAddFolder) {
      onAddFolder({ folderName: newFolderName, items: [] }, currentPath);
    }
    setIsNewFolderDialogOpen(false);
  };

  const handleRenameSubmit = (newFolderName: string) => {
    onRenameFolder?.(folder, newFolderName, path);
    setIsRenameDialogOpen(false);
  };

  return (
    <SidebarMenuItem>
      <Collapsible
        open={isOpen}
        onOpenChange={setIsOpen}
        className="group/collapsible w-full"
      >
        <div className="group flex items-center justify-between gap-1 rounded-md pr-1 transition-colors hover:bg-sidebar-accent/50">
          <CollapsibleTrigger
            render={
              <button
                type="button"
                title={folderName}
                className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-md p-2 text-left text-sm font-medium text-sidebar-foreground outline-none ring-sidebar-ring transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2"
              >
                <ChevronRight
                  className={cn(
                    "h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200",
                    isOpen && "rotate-90",
                  )}
                />
                <Folder className="h-4 w-4 shrink-0 text-amber-300/80" />
                <span className="truncate">{folderName}</span>
              </button>
            }
          />

          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <button
                  type="button"
                  aria-label={`Actions for folder ${folderName}`}
                  onClick={(e) => e.stopPropagation()}
                  className="inline-flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-sm font-medium opacity-0 transition-opacity hover:bg-accent hover:text-accent-foreground focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring group-hover:opacity-100 data-popup-open:opacity-100"
                >
                  <MoreHorizontal className="h-3.5 w-3.5" />
                </button>
              }
            />

            <DropdownMenuContent
              align="end"
              sideOffset={6}
              className="w-44 rounded-xl border border-border bg-popover p-1.5 shadow-lg"
            >
              <DropdownMenuItem
                onClick={() => setIsNewFileDialogOpen(true)}
                className="cursor-pointer gap-2 rounded-lg px-2.5 py-2 text-xs font-medium"
              >
                <FilePlus className="h-3.5 w-3.5 text-muted-foreground" />
                <span>New File</span>
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => setIsNewFolderDialogOpen(true)}
                className="cursor-pointer gap-2 rounded-lg px-2.5 py-2 text-xs font-medium"
              >
                <FolderPlus className="h-3.5 w-3.5 text-muted-foreground" />
                <span>New Folder</span>
              </DropdownMenuItem>
              <DropdownMenuSeparator className="my-1" />
              <DropdownMenuItem
                onClick={() => setIsRenameDialogOpen(true)}
                className="cursor-pointer gap-2 rounded-lg px-2.5 py-2 text-xs font-medium"
              >
                <Edit3 className="h-3.5 w-3.5 text-muted-foreground" />
                <span>Rename</span>
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => setIsDeleteDialogOpen(true)}
                className="cursor-pointer gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-destructive focus:text-destructive"
              >
                <Trash2 className="h-3.5 w-3.5 text-destructive" />
                <span>Delete Folder</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <CollapsibleContent className="space-y-1 pl-4 pt-1">
          <SidebarMenuSub className="m-0 space-y-1 border-l border-sidebar-border pl-2">
            {folder.items?.map((child, index) => (
              <TemplateNode
                key={getChildKey(child, currentPath, index)}
                item={child}
                onFileSelect={onFileSelect}
                selectedFile={selectedFile}
                level={level + 1}
                path={currentPath}
                onAddFile={onAddFile}
                onAddFolder={onAddFolder}
                onDeleteFile={onDeleteFile}
                onDeleteFolder={onDeleteFolder}
                onRenameFile={onRenameFile}
                onRenameFolder={onRenameFolder}
              />
            ))}
          </SidebarMenuSub>
        </CollapsibleContent>
      </Collapsible>

      <NewFileDialog
        isOpen={isNewFileDialogOpen}
        onClose={() => setIsNewFileDialogOpen(false)}
        onCreateFile={handleCreateFile}
      />

      <NewFolderDialog
        isOpen={isNewFolderDialogOpen}
        onClose={() => setIsNewFolderDialogOpen(false)}
        onCreateFolder={handleCreateFolder}
      />

      <RenameFolderDialog
        isOpen={isRenameDialogOpen}
        onClose={() => setIsRenameDialogOpen(false)}
        onRename={handleRenameSubmit}
        currentFolderName={folderName}
      />

      <AlertDialog
        open={isDeleteDialogOpen}
        onOpenChange={setIsDeleteDialogOpen}
      >
        <AlertDialogContent className="max-w-md gap-4 p-5 sm:rounded-xl">
          <AlertDialogHeader className="space-y-1 text-left">
            <AlertDialogTitle className="text-base font-semibold">
              Delete Folder
            </AlertDialogTitle>
            <AlertDialogDescription className="text-xs text-muted-foreground">
              Are you sure you want to delete &ldquo;{folderName}&rdquo; and all
              of its contents? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2 sm:gap-2">
            <AlertDialogCancel className="h-9 px-4 text-xs font-medium">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              className="h-9 bg-destructive px-4 text-xs font-medium text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </SidebarMenuItem>
  );
};

export default TemplateNode;
