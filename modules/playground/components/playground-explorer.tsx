"use client";

import * as React from "react";
import {
  ChevronRight,
  File,
  Folder,
  Plus,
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
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupAction,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarRail,
} from "@/components/ui/sidebar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import RenameFolderDialog from "./dialogs/rename-folder-dialog";
import NewFolderDialog from "./dialogs/new-folder-dialog";
import NewFileDialog from "./dialogs/new-file-dialog";
import RenameFileDialog from "./dialogs/rename-file-dialog";
import { DeleteDialog } from "./dialogs/delete-dialog";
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

function formatFileName(file: TemplateFile): string {
  return file.fileExtension
    ? `${file.filename}.${file.fileExtension}`
    : file.filename;
}

function getItemKey(item: TemplateItem, path: string, index: number): string {
  if ("folderName" in item) {
    return `${path}/folder:${item.folderName}:${index}`;
  }
  return `${path}/file:${formatFileName(item)}:${index}`;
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
        onAddFile(
          { filename, fileExtension: extension, content: "" },
          "",
        );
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
        <SidebarGroup className="p-0">
          <div className="flex items-center justify-between px-2 py-1.5">
            <SidebarGroupLabel className="h-auto p-0 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              {title}
            </SidebarGroupLabel>

            {isRootFolder && (
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <SidebarGroupAction
                      type="button"
                      aria-label="Add file or folder to root"
                      className="static h-6 w-6 rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </SidebarGroupAction>
                  }
                />
                <DropdownMenuContent
                  align="end"
                  sideOffset={6}
                  className="w-44 rounded-xl border border-border bg-popover p-1.5 shadow-xl"
                >
                  <DropdownMenuItem
                    onClick={() => setIsNewFileDialogOpen(true)}
                    className="cursor-pointer rounded-lg px-2.5 py-2 text-xs font-medium"
                  >
                    <FilePlus className="mr-2 h-3.5 w-3.5 text-muted-foreground" />
                    <span>New File</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => setIsNewFolderDialogOpen(true)}
                    className="cursor-pointer rounded-lg px-2.5 py-2 text-xs font-medium"
                  >
                    <FolderPlus className="mr-2 h-3.5 w-3.5 text-muted-foreground" />
                    <span>New Folder</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>

          <SidebarGroupContent className="mt-1">
            <SidebarMenu className="gap-0.5">
              {rootItems.map((child, index) => (
                <TemplateNode
                  key={getItemKey(child, "root", index)}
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

const TemplateNode: React.FC<TemplateNodeProps> = ({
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

  const [isNewFileDialogOpen, setIsNewFileDialogOpen] = React.useState(false);
  const [isNewFolderDialogOpen, setIsNewFolderDialogOpen] =
    React.useState(false);
  const [isRenameDialogOpen, setIsRenameDialogOpen] = React.useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = React.useState(false);
  const [isOpen, setIsOpen] = React.useState(level < 2);

  if (!isValidItem) return null;

  if (!isFolder) {
    const file = item as TemplateFile;
    const fileName = formatFileName(file);
    const isSelected = Boolean(
      selectedFile &&
        selectedFile.filename === file.filename &&
        selectedFile.fileExtension === file.fileExtension,
    );

    return (
      <SidebarMenuItem>
        <div className="group flex items-center gap-1 rounded-md pr-1">
          <SidebarMenuButton
            type="button"
            isActive={isSelected}
            onClick={() => onFileSelect?.(file)}
            title={fileName}
            className="h-7 flex-1 min-w-0 gap-2 px-2 text-xs"
          >
            <File className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
            <span className="truncate">{fileName}</span>
          </SidebarMenuButton>

          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <button
                  type="button"
                  aria-label={`Actions for ${fileName}`}
                  className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-muted-foreground opacity-0 transition-opacity hover:bg-accent hover:text-foreground focus:opacity-100 group-hover:opacity-100 data-popup-open:opacity-100"
                >
                  <MoreHorizontal className="h-3.5 w-3.5" />
                </button>
              }
            />
            <DropdownMenuContent
              align="end"
              sideOffset={6}
              className="w-40 rounded-xl border border-border bg-popover p-1.5 shadow-xl"
            >
              <DropdownMenuItem
                onClick={() => setIsRenameDialogOpen(true)}
                className="cursor-pointer rounded-lg px-2.5 py-2 text-xs font-medium"
              >
                <Edit3 className="mr-2 h-3.5 w-3.5 text-muted-foreground" />
                <span>Rename</span>
              </DropdownMenuItem>
              <DropdownMenuSeparator className="my-1" />
              <DropdownMenuItem
                onClick={() => setIsDeleteDialogOpen(true)}
                className="cursor-pointer rounded-lg px-2.5 py-2 text-xs font-medium text-destructive focus:text-destructive"
              >
                <Trash2 className="mr-2 h-3.5 w-3.5" />
                <span>Delete</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <RenameFileDialog
  isOpen={isRenameDialogOpen}
  onClose={() => setIsRenameDialogOpen(false)}
  onRename={(newFilename, newExtension) => {
    onRenameFile?.(file, newFilename, newExtension, path);
    setIsRenameDialogOpen(false);
  }}
  currentFilename={file.filename}
  currentExtension={file.fileExtension}
/>

        <DeleteDialog
          isOpen={isDeleteDialogOpen}
          setIsOpen={setIsDeleteDialogOpen}
          onConfirm={() => {
            onDeleteFile?.(file, path);
            setIsDeleteDialogOpen(false);
          }}
          title="Delete File"
          description={`Are you sure you want to delete "${fileName}"? This action cannot be undone.`}
          itemName={fileName}
          confirmLabel="Delete"
          cancelLabel="Cancel"
        />
      </SidebarMenuItem>
    );
  }

  const folder = item as TemplateFolder;
  const folderName = folder.folderName;
  const currentPath = path ? `${path}/${folderName}` : folderName;

  return (
    <SidebarMenuItem>
      <Collapsible open={isOpen} onOpenChange={setIsOpen} className="w-full">
        <div className="group flex items-center gap-1 rounded-md pr-1">
          <CollapsibleTrigger
            render={
              <SidebarMenuButton
                type="button"
                title={folderName}
                className="h-7 flex-1 min-w-0 gap-1.5 px-2 text-xs font-medium"
              >
                <ChevronRight
                  className={cn(
                    "h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform duration-150",
                    isOpen && "rotate-90",
                  )}
                />
                <Folder className="h-3.5 w-3.5 shrink-0 text-amber-300/80" />
                <span className="truncate">{folderName}</span>
              </SidebarMenuButton>
            }
          />

          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <button
                  type="button"
                  aria-label={`Actions for folder ${folderName}`}
                  className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-muted-foreground opacity-0 transition-opacity hover:bg-accent hover:text-foreground focus:opacity-100 group-hover:opacity-100 data-popup-open:opacity-100"
                >
                  <MoreHorizontal className="h-3.5 w-3.5" />
                </button>
              }
            />
            <DropdownMenuContent
              align="end"
              sideOffset={6}
              className="w-44 rounded-xl border border-border bg-popover p-1.5 shadow-xl"
            >
              <DropdownMenuItem
                onClick={() => setIsNewFileDialogOpen(true)}
                className="cursor-pointer rounded-lg px-2.5 py-2 text-xs font-medium"
              >
                <FilePlus className="mr-2 h-3.5 w-3.5 text-muted-foreground" />
                <span>New File</span>
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => setIsNewFolderDialogOpen(true)}
                className="cursor-pointer rounded-lg px-2.5 py-2 text-xs font-medium"
              >
                <FolderPlus className="mr-2 h-3.5 w-3.5 text-muted-foreground" />
                <span>New Folder</span>
              </DropdownMenuItem>
              <DropdownMenuSeparator className="my-1" />
              <DropdownMenuItem
                onClick={() => setIsRenameDialogOpen(true)}
                className="cursor-pointer rounded-lg px-2.5 py-2 text-xs font-medium"
              >
                <Edit3 className="mr-2 h-3.5 w-3.5 text-muted-foreground" />
                <span>Rename</span>
              </DropdownMenuItem>
              <DropdownMenuSeparator className="my-1" />
              <DropdownMenuItem
                onClick={() => setIsDeleteDialogOpen(true)}
                className="cursor-pointer rounded-lg px-2.5 py-2 text-xs font-medium text-destructive focus:text-destructive"
              >
                <Trash2 className="mr-2 h-3.5 w-3.5" />
                <span>Delete</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <CollapsibleContent className="mt-0.5">
          <SidebarMenuSub className="ml-3 mr-0 gap-0.5 border-l border-border/60 pl-2 py-0.5">
            {folder.items.map((childItem, index) => (
              <TemplateNode
                key={getItemKey(childItem, currentPath, index)}
                item={childItem}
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
        onCreateFile={(filename, extension) => {
          onAddFile?.(
            { filename, fileExtension: extension, content: "" },
            currentPath,
          );
          setIsNewFileDialogOpen(false);
        }}
      />

      <NewFolderDialog
        isOpen={isNewFolderDialogOpen}
        onClose={() => setIsNewFolderDialogOpen(false)}
        onCreateFolder={(newFolderName) => {
          onAddFolder?.({ folderName: newFolderName, items: [] }, currentPath);
          setIsNewFolderDialogOpen(false);
        }}
      />

      <RenameFolderDialog
              isOpen={isRenameDialogOpen}
              onClose={() => setIsRenameDialogOpen(false)}
              onRename={(newFolderName) => {
                  onRenameFolder?.(folder, newFolderName, path);
                  setIsRenameDialogOpen(false);
              } }
              currentFolderName={folderName}/>

      <DeleteDialog
        isOpen={isDeleteDialogOpen}
        setIsOpen={setIsDeleteDialogOpen}
        onConfirm={() => {
          onDeleteFolder?.(folder, path);
          setIsDeleteDialogOpen(false);
        }}
        title="Delete Folder"
        description={`Are you sure you want to delete "${folderName}" and all its contents? This action cannot be undone.`}
        itemName={folderName}
        confirmLabel="Delete"
        cancelLabel="Cancel"
      />
    </SidebarMenuItem>
  );
};

export default TemplateFileTree;
