"use client";

import * as React from "react";
import { Plus, FilePlus, FolderPlus } from "lucide-react";

import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarRail,
} from "@/components/ui/sidebar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import TemplateNode from "./template-node-tree";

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

export interface TemplateFileTreeProps {
  data: TemplateItem;
  onFileSelect?: (file: TemplateFile) => void;
  selectedFile?: TemplateFile;
  title?: string;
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

function getItemKey(item: TemplateItem, index: number): string {
  if ("folderName" in item) {
    return `folder-${item.folderName}-${index}`;
  }
  return `file-${item.filename}.${item.fileExtension}-${index}`;
}

export const TemplateFileTree: React.FC<TemplateFileTreeProps> = ({
  data,
  onFileSelect,
  selectedFile,
  title = "Files Explorer",
  onAddFile,
  onAddFolder,
  onDeleteFile,
  onDeleteFolder,
  onRenameFile,
  onRenameFolder,
}) => {
  const isRootFolder =
    Boolean(data) && typeof data === "object" && "folderName" in data;

  const [isNewFileDialogOpen, setIsNewFileDialogOpen] = React.useState(false);
  const [isNewFolderDialogOpen, setIsNewFolderDialogOpen] =
    React.useState(false);

  const handleCreateFile = React.useCallback(
    (filename: string, extension: string) => {
      if (onAddFile && isRootFolder) {
        onAddFile({ filename, fileExtension: extension, content: "" }, "");
      }
      setIsNewFileDialogOpen(false);
    },
    [onAddFile, isRootFolder],
  );

  const handleCreateFolder = React.useCallback(
    (folderName: string) => {
      if (onAddFolder && isRootFolder) {
        onAddFolder({ folderName, items: [] }, "");
      }
      setIsNewFolderDialogOpen(false);
    },
    [onAddFolder, isRootFolder],
  );

  const rootItems = isRootFolder ? (data as TemplateFolder).items : [data];

  return (
    <Sidebar>
      <SidebarContent className="px-2 py-2">
        <SidebarGroup className="relative p-0">
          <div className="flex items-center justify-between px-2 py-1.5">
            <SidebarGroupLabel className="h-auto p-0 pr-8 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              {title}
            </SidebarGroupLabel>

            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <button
                    type="button"
                    aria-label="Add file or folder"
                    className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-sidebar-foreground/70 outline-none transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-1 focus-visible:ring-sidebar-ring"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                }
              />

              <DropdownMenuContent
                align="end"
                sideOffset={6}
                className="w-40 rounded-xl border border-border bg-popover p-1.5 shadow-lg"
              >
                <DropdownMenuItem
                  onClick={() => setIsNewFileDialogOpen(true)}
                  className="cursor-pointer gap-2.5 rounded-lg px-3 py-2 text-xs font-medium"
                >
                  <FilePlus className="h-4 w-4 text-muted-foreground" />
                  <span>New File</span>
                </DropdownMenuItem>

                <DropdownMenuItem
                  onClick={() => setIsNewFolderDialogOpen(true)}
                  className="cursor-pointer gap-2.5 rounded-lg px-3 py-2 text-xs font-medium"
                >
                  <FolderPlus className="h-4 w-4 text-muted-foreground" />
                  <span>New Folder</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          <SidebarGroupContent className="mt-1">
            <SidebarMenu className="gap-0.5">
              {rootItems.map((child, index) => (
                <TemplateNode
                  key={getItemKey(child, index)}
                  item={child}
                  onFileSelect={onFileSelect}
                  selectedFile={selectedFile}
                  level={0}
                  path=""
                  onAddFile={onAddFile}
                  onAddFolder={onAddFolder}
                  onDeleteFile={onDeleteFile}
                  onDeleteFolder={onDeleteFolder}
                  onRenameFile={onRenameFile}
                  onRenameFolder={onRenameFolder}
                />
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarRail />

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
    </Sidebar>
  );
};

export default TemplateFileTree;

interface NewFileDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onCreateFile: (filename: string, extension: string) => void;
}

export function NewFileDialog({
  isOpen,
  onClose,
  onCreateFile,
}: NewFileDialogProps) {
  const [filename, setFilename] = React.useState("");
  const [extension, setExtension] = React.useState("js");

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!filename.trim()) return;
    onCreateFile(filename.trim(), extension.trim().replace(/^\./, "") || "js");
    setFilename("");
    setExtension("js");
  };

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onClose();
      }}
    >
      <DialogContent className="max-w-md gap-4 p-5 sm:rounded-xl">
        <DialogHeader className="space-y-1 text-left">
          <DialogTitle className="text-base font-semibold">
            Create New File
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Enter a name for the new file and select its extension.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-3.5">
            <div className="space-y-1.5">
              <Label htmlFor="filename" className="text-xs font-medium">
                Filename
              </Label>
              <Input
                id="filename"
                value={filename}
                onChange={(e) => setFilename(e.target.value)}
                className="h-9 text-sm"
                autoFocus
                placeholder="main"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="extension" className="text-xs font-medium">
                Extension
              </Label>
              <Input
                id="extension"
                value={extension}
                onChange={(e) => setExtension(e.target.value)}
                className="h-9 text-sm"
                placeholder="js"
              />
            </div>
          </div>
          <DialogFooter className="gap-2 pt-1 sm:gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="h-9 px-4 text-xs font-medium"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={!filename.trim()}
              className="h-9 px-4 text-xs font-medium"
            >
              Create
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

interface NewFolderDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onCreateFolder: (folderName: string) => void;
}

export function NewFolderDialog({
  isOpen,
  onClose,
  onCreateFolder,
}: NewFolderDialogProps) {
  const [folderName, setFolderName] = React.useState("");

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!folderName.trim()) return;
    onCreateFolder(folderName.trim());
    setFolderName("");
  };

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onClose();
      }}
    >
      <DialogContent className="max-w-md gap-4 p-5 sm:rounded-xl">
        <DialogHeader className="space-y-1 text-left">
          <DialogTitle className="text-base font-semibold">
            Create New Folder
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Enter a name for the new folder.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="foldername" className="text-xs font-medium">
              Folder Name
            </Label>
            <Input
              id="foldername"
              value={folderName}
              onChange={(e) => setFolderName(e.target.value)}
              className="h-9 text-sm"
              autoFocus
              placeholder="components"
            />
          </div>
          <DialogFooter className="gap-2 pt-1 sm:gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="h-9 px-4 text-xs font-medium"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={!folderName.trim()}
              className="h-9 px-4 text-xs font-medium"
            >
              Create
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

interface RenameFileDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onRename: (filename: string, extension: string) => void;
  currentFilename: string;
  currentExtension: string;
}

function RenameFileForm({
  initialFilename,
  initialExtension,
  onClose,
  onRename,
}: {
  initialFilename: string;
  initialExtension: string;
  onClose: () => void;
  onRename: (filename: string, extension: string) => void;
}) {
  const [filename, setFilename] = React.useState(initialFilename);
  const [extension, setExtension] = React.useState(initialExtension);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!filename.trim()) return;
    onRename(
      filename.trim(),
      extension.trim().replace(/^\./, "") || initialExtension,
    );
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-3.5">
        <div className="space-y-1.5">
          <Label htmlFor="rename-filename" className="text-xs font-medium">
            Filename
          </Label>
          <Input
            id="rename-filename"
            value={filename}
            onChange={(e) => setFilename(e.target.value)}
            className="h-9 text-sm"
            autoFocus
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="rename-extension" className="text-xs font-medium">
            Extension
          </Label>
          <Input
            id="rename-extension"
            value={extension}
            onChange={(e) => setExtension(e.target.value)}
            className="h-9 text-sm"
          />
        </div>
      </div>
      <DialogFooter className="gap-2 pt-1 sm:gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={onClose}
          className="h-9 px-4 text-xs font-medium"
        >
          Cancel
        </Button>
        <Button
          type="submit"
          disabled={!filename.trim()}
          className="h-9 px-4 text-xs font-medium"
        >
          Rename
        </Button>
      </DialogFooter>
    </form>
  );
}

export function RenameFileDialog({
  isOpen,
  onClose,
  onRename,
  currentFilename,
  currentExtension,
}: RenameFileDialogProps) {
  return (
    <Dialog
      open={isOpen}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onClose();
      }}
    >
      <DialogContent className="max-w-md gap-4 p-5 sm:rounded-xl">
        <DialogHeader className="space-y-1 text-left">
          <DialogTitle className="text-base font-semibold">
            Rename File
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Enter a new name for the file.
          </DialogDescription>
        </DialogHeader>
        {isOpen && (
          <RenameFileForm
            key={`${currentFilename}.${currentExtension}`}
            initialFilename={currentFilename}
            initialExtension={currentExtension}
            onClose={onClose}
            onRename={onRename}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

interface RenameFolderDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onRename: (folderName: string) => void;
  currentFolderName: string;
}

function RenameFolderForm({
  initialFolderName,
  onClose,
  onRename,
}: {
  initialFolderName: string;
  onClose: () => void;
  onRename: (folderName: string) => void;
}) {
  const [folderName, setFolderName] = React.useState(initialFolderName);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!folderName.trim()) return;
    onRename(folderName.trim());
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="rename-foldername" className="text-xs font-medium">
          Folder Name
        </Label>
        <Input
          id="rename-foldername"
          value={folderName}
          onChange={(e) => setFolderName(e.target.value)}
          className="h-9 text-sm"
          autoFocus
        />
      </div>
      <DialogFooter className="gap-2 pt-1 sm:gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={onClose}
          className="h-9 px-4 text-xs font-medium"
        >
          Cancel
        </Button>
        <Button
          type="submit"
          disabled={!folderName.trim()}
          className="h-9 px-4 text-xs font-medium"
        >
          Rename
        </Button>
      </DialogFooter>
    </form>
  );
}

export function RenameFolderDialog({
  isOpen,
  onClose,
  onRename,
  currentFolderName,
}: RenameFolderDialogProps) {
  return (
    <Dialog
      open={isOpen}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onClose();
      }}
    >
      <DialogContent className="max-w-md gap-4 p-5 sm:rounded-xl">
        <DialogHeader className="space-y-1 text-left">
          <DialogTitle className="text-base font-semibold">
            Rename Folder
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Enter a new name for the folder.
          </DialogDescription>
        </DialogHeader>
        {isOpen && (
          <RenameFolderForm
            key={currentFolderName}
            initialFolderName={currentFolderName}
            onClose={onClose}
            onRename={onRename}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
