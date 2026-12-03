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

interface TemplateFile {
  filename: string;
  fileExtension: string;
  content: string;
}

interface TemplateFolder {
  folderName: string;
  items: (TemplateFile | TemplateFolder)[];
}

type TemplateItem = TemplateFile | TemplateFolder;

interface TemplateNodeProps {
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

const TemplateNode = ({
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
}: TemplateNodeProps) => {
  const isValidItem = item && typeof item === "object";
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
    const fileName = `${file.filename}.${file.fileExtension}`;
    const isSelected =
      selectedFile?.filename === file.filename &&
      selectedFile?.fileExtension === file.fileExtension;

    const handleRename = () => {
      setIsRenameDialogOpen(true);
    };

    const handleDelete = () => {
      setIsDeleteDialogOpen(true);
    };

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
            className={`group flex cursor-pointer items-center justify-between rounded-md px-2 py-1 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground ${
              isSelected
                ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground"
                : ""
            }`}
            onClick={() => onFileSelect?.(file)}
          >
            <div className="flex flex-1 items-center gap-2 overflow-hidden">
              <File className="h-4 w-4 shrink-0 text-muted-foreground" />
              <span className="truncate text-sm">{fileName}</span>
            </div>

            <DropdownMenu>
              <DropdownMenuTrigger
                className="inline-flex h-6 w-6 items-center justify-center rounded-md text-sm font-medium opacity-0 transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring group-hover:opacity-100"
                onClick={(e) => e.stopPropagation()}
              >
                <MoreHorizontal className="h-3 w-3" />
              </DropdownMenuTrigger>

              <DropdownMenuContent
                align="end"
                className="w-36 rounded-xl p-1.5 shadow-lg"
              >
                <DropdownMenuItem
                  onClick={handleRename}
                  className="cursor-pointer gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium"
                >
                  <Edit3 className="h-3.5 w-3.5 text-muted-foreground" />
                  <span>Rename</span>
                </DropdownMenuItem>

                <DropdownMenuSeparator className="my-1" />

                <DropdownMenuItem
                  onClick={handleDelete}
                  className="cursor-pointer gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-destructive focus:text-destructive"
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
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete File</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to delete "{fileName}"? This action
                cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={confirmDelete}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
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

  const handleAddFile = () => {
    setIsNewFileDialogOpen(true);
  };

  const handleAddFolder = () => {
    setIsNewFolderDialogOpen(true);
  };

  const handleRename = () => {
    setIsRenameDialogOpen(true);
  };

  const handleDelete = () => {
    setIsDeleteDialogOpen(true);
  };

  const confirmDelete = () => {
    onDeleteFolder?.(folder, path);
    setIsDeleteDialogOpen(false);
  };

  const handleCreateFile = (filename: string, extension: string) => {
    if (onAddFile) {
      const newFile: TemplateFile = {
        filename,
        fileExtension: extension,
        content: "",
      };
      onAddFile(newFile, currentPath);
    }
    setIsNewFileDialogOpen(false);
  };

  const handleCreateFolder = (newFolderName: string) => {
    if (onAddFolder) {
      const newFolder: TemplateFolder = {
        folderName: newFolderName,
        items: [],
      };
      onAddFolder(newFolder, currentPath);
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
        className="group/collapsible"
      >
        <div className="group flex items-center justify-between rounded-md transition-colors hover:bg-sidebar-accent/50">
          <CollapsibleTrigger className="flex flex-1 items-center gap-2 overflow-hidden rounded-md p-2 text-left text-sm font-medium text-sidebar-foreground outline-none ring-sidebar-ring transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2">
            <ChevronRight className="h-4 w-4 shrink-0 transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
            <Folder className="h-4 w-4 shrink-0 text-muted-foreground" />
            <span className="truncate">{folderName}</span>
          </CollapsibleTrigger>

          <DropdownMenu>
            <DropdownMenuTrigger
              className="mr-2 inline-flex h-6 w-6 items-center justify-center rounded-md text-sm font-medium opacity-0 transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring group-hover:opacity-100"
              onClick={(e) => e.stopPropagation()}
            >
              <MoreHorizontal className="h-3 w-3" />
            </DropdownMenuTrigger>

            <DropdownMenuContent
              align="end"
              className="w-40 rounded-xl p-1.5 shadow-lg"
            >
              <DropdownMenuItem
                onClick={handleAddFile}
                className="cursor-pointer gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium"
              >
                <FilePlus className="h-3.5 w-3.5 text-muted-foreground" />
                <span>New File</span>
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={handleAddFolder}
                className="cursor-pointer gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium"
              >
                <FolderPlus className="h-3.5 w-3.5 text-muted-foreground" />
                <span>New Folder</span>
              </DropdownMenuItem>
              <DropdownMenuSeparator className="my-1" />
              <DropdownMenuItem
                onClick={handleRename}
                className="cursor-pointer gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium"
              >
                <Edit3 className="h-3.5 w-3.5 text-muted-foreground" />
                <span>Rename</span>
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={handleDelete}
                className="cursor-pointer gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-destructive focus:text-destructive"
              >
                <Trash2 className="h-3.5 w-3.5 text-destructive" />
                <span>Delete Folder</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <CollapsibleContent className="space-y-1 pl-4 pt-1">
          <SidebarMenuSub className="m-0 space-y-1 border-l border-sidebar-border pl-2">
            {folder.items &&
              folder.items.map((child, index) => (
                <TemplateNode
                  key={index}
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
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Folder</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{folderName}" and all of its
              contents? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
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