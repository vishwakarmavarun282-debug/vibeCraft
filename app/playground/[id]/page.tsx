"use client";

import TemplateFileTree from "@/modules/playground/components/template-file-tree";
import { useParams } from "next/navigation";

import { usePlayground } from "@/modules/playground/hooks/usePlayground";
import { useFileExplorer } from "@/modules/playground/hooks/useFileExplorer";
import { TemplateFile } from "@/modules/playground/lib/path-to-json";

import { toast } from "sonner";
import React, { useEffect } from "react";

import {
  FileText,
  FolderOpen,
  AlertCircle,
  Save,
  X,
  Settings,
  Bot,
} from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipProvider,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable";
import { Separator } from "@/components/ui/separator";
import { SidebarInset, SidebarTrigger } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useState } from "react";
import PlaygroundEditor from "@/modules/playground/components/playground-editor";

const page = () => {
  const { id } = useParams<{ id: string }>();
  const [isPreviewVisible, setIsPreviewVisible] = useState(true);
  const { playgroundData, templateData, isLoading, error, saveTemplateData } =
    usePlayground(id);
  const {
    activeFileId,
    closeAllFiles,
    openFile,
    closeFile,
    editorContent,
    updateFileContent,
    handleAddFile,
    handleAddFolder,
    handleDeleteFile,
    handleDeleteFolder,
    handleRenameFile,
    handleRenameFolder,
    openFiles,
    setTemplateData,
    setActiveFileId,
    setPlaygroundId,
    setOpenFiles,
  } = useFileExplorer();

  useEffect(() => {
    setPlaygroundId(id);
  }, [id, setPlaygroundId]);

  useEffect(() => {
    if (templateData && !openFiles.length) {
      setTemplateData(templateData);
    }
  }, [templateData, setTemplateData, openFiles.length]);

  const activeFile = openFiles.find((file) => file.id === activeFileId);
  const hasUnsavedChanges = openFiles.some((file) => file.hasUnsavedChanges);

  const handleFileSelect = (file: TemplateFile) => {
    console.log("Handlepath", file);
    openFile(file);
  };

  console.log(templateData);
  console.log("Playground data:", playgroundData);

  // // Create wrapper functions that pass sacveTemplateData
  // const wrapperHandleAddFile = useCallback(
  //   (newFile: TemplateFile, parentPath: string) => {
  //     return handleAddFile(
  //       newFile,
  //       parentPath,
  //       write
  //     )
  //   }
  // )

  return (
    <TooltipProvider delay={150}>
      <div className="flex h-dvh w-full overflow-hidden bg-background">
        <TemplateFileTree
          data={templateData!}
          onFileSelect={handleFileSelect}
          selectedFile={activeFile}
        />

        <SidebarInset className="flex min-w-0 flex-1 flex-col overflow-hidden">
          <header className="flex h-14 sm:h-16 shrink-0 items-center justify-between gap-2 border-b bg-background/95 px-3 sm:px-4 backdrop-blur-sm">
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <SidebarTrigger className="-ml-1 shrink-0 transition-transform duration-200 ease-out hover:scale-105 active:scale-95" />
              <Separator orientation="vertical" className="mr-1 h-4 shrink-0" />
              <div className="flex min-w-0 flex-1 flex-col">
                <h1 className="truncate text-sm font-medium tracking-tight">
                  {playgroundData?.title || "Code Playground"}
                </h1>
                <p className="truncate text-xs text-muted-foreground">
                  {openFiles.length} File(s) open
                  {hasUnsavedChanges && " • Unsaved changes"}
                </p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-3">
              {/* Save */}
              <div className="relative inline-flex group">
                <button
                  type="button"
                  onClick={() => {}}
                  disabled={!activeFile || !activeFile.hasUnsavedChanges}
                  className="inline-flex h-9 items-center justify-center rounded-md bg-linear-to-r from-amber-400 via-yellow-300 to-amber-400 px-3.5 sm:px-4 text-sm font-semibold text-zinc-950 shadow-[0_0_20px_rgba(250,204,21,0.35)] transition-all duration-300 ease-out hover:-translate-y-0.5 hover:from-yellow-300 hover:via-amber-300 hover:to-yellow-400 hover:shadow-[0_0_26px_rgba(250,204,21,0.55)] active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300/80 disabled:pointer-events-none disabled:translate-y-0 disabled:opacity-65 disabled:saturate-75 disabled:shadow-none"
                >
                  Save
                </button>
                <span className="pointer-events-none absolute -bottom-8 left-1/2 z-50 -translate-x-1/2 translate-y-1 whitespace-nowrap rounded-md border border-amber-400/35 bg-zinc-950/95 px-2 py-1 text-[11px] font-medium text-amber-300 shadow-lg opacity-0 transition-all duration-200 ease-out group-hover:translate-y-0 group-hover:opacity-100">
                  Ctrl + S
                </span>
              </div>

              {/* Save All */}
              <div className="relative inline-flex group">
                <button
                  type="button"
                  onClick={() => {}}
                  disabled={!hasUnsavedChanges}
                  className="inline-flex h-9 items-center justify-center rounded-md bg-linear-to-r from-amber-400 via-yellow-300 to-amber-400 px-3.5 sm:px-4 text-sm font-semibold text-zinc-950 shadow-[0_0_20px_rgba(250,204,21,0.35)] transition-all duration-300 ease-out hover:-translate-y-0.5 hover:from-yellow-300 hover:via-amber-300 hover:to-yellow-400 hover:shadow-[0_0_26px_rgba(250,204,21,0.55)] active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300/80 disabled:pointer-events-none disabled:translate-y-0 disabled:opacity-65 disabled:saturate-75 disabled:shadow-none"
                >
                  Save All
                </button>
                <span className="pointer-events-none absolute -bottom-8 left-1/2 z-50 -translate-x-1/2 translate-y-1 whitespace-nowrap rounded-md border border-amber-400/35 bg-zinc-950/95 px-2 py-1 text-[11px] font-medium text-amber-300 shadow-lg opacity-0 transition-all duration-200 ease-out group-hover:translate-y-0 group-hover:opacity-100">
                  Ctrl + Shift + S
                </span>
              </div>

              {/* Toggle AI */}
              <div className="relative inline-flex group">
                <button
                  type="button"
                  onClick={() => {}}
                  disabled={!hasUnsavedChanges}
                  className="inline-flex h-9 items-center justify-center gap-1 rounded-md bg-linear-to-r from-amber-400 via-yellow-300 to-amber-400 px-3.5 sm:px-4 text-sm font-semibold text-zinc-950 shadow-[0_0_20px_rgba(250,204,21,0.35)] transition-all duration-300 ease-out hover:-translate-y-0.5 hover:from-yellow-300 hover:via-amber-300 hover:to-yellow-400 hover:shadow-[0_0_26px_rgba(250,204,21,0.55)] active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300/80 disabled:pointer-events-none disabled:translate-y-0 disabled:opacity-65 disabled:saturate-75 disabled:shadow-none"
                >
                  <Bot className="h-5.5 w-5.5 shrink" />
                </button>
                <span className="pointer-events-none absolute -bottom-8 left-1/2 z-50 -translate-x-1/2 translate-y-1 whitespace-nowrap rounded-md border border-amber-400/35 bg-zinc-950/95 px-2 py-1 text-[11px] font-medium text-amber-300 shadow-lg opacity-0 transition-all duration-200 ease-out group-hover:translate-y-0 group-hover:opacity-100">
                  Toggle AI for assistance
                </span>
              </div>

              {/* Settings */}
              <DropdownMenu>
                <DropdownMenuTrigger
                  type="button"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-amber-400/35 bg-amber-400/10 text-amber-300 transition-all duration-200 ease-out hover:-translate-y-0.5 hover:border-amber-300/70 hover:bg-amber-400/20 hover:text-amber-200 active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300/80"
                >
                  <Settings className="size-5" />
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="end"
                  className="min-w-44 border-amber-400/25 bg-zinc-950/95 text-amber-100 shadow-xl backdrop-blur-sm"
                >
                  <DropdownMenuItem
                    onClick={() => setIsPreviewVisible(!isPreviewVisible)}
                    className="cursor-pointer text-xs font-medium focus:bg-amber-400/15 focus:text-amber-200"
                  >
                    {isPreviewVisible ? "Hide" : "Show"} Preview
                  </DropdownMenuItem>
                  <DropdownMenuSeparator className="bg-amber-400/15" />
                  <DropdownMenuItem
                    onClick={closeAllFiles}
                    className="cursor-pointer text-xs font-medium text-amber-300/90 focus:bg-amber-400/15 focus:text-amber-200"
                  >
                    Close all files
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </header>

          <main className="flex min-h-0 flex-1 flex-col bg-background">
            {openFiles.length > 0 ? (
              <div className="flex h-full min-h-0 flex-col">
                <div className="border-b border-border bg-muted/30">
                  <Tabs
                    value={activeFileId || ""}
                    onValueChange={setActiveFileId}
                  >
                    <div className="flex items-center justify-between px-3 py-1.5">
                      <TabsList className="h-8 gap-1 bg-transparent p-0">
                        {openFiles.map((file) => (
                          <TabsTrigger
                            key={file.id}
                            value={file.id}
                            className="group relative h-7 rounded-md border border-transparent px-2.5 text-xs data-[state=active]:border-border data-[state=active]:bg-background data-[state=active]:text-foreground"
                          >
                            <div className="flex items-center gap-1.5">
                              <FileText className="size-3.5 text-muted-foreground" />
                              <span>
                                {file.filename}.{file.fileExtension}
                              </span>
                              {file.hasUnsavedChanges && (
                                <span className="h-2 w-2 rounded-full bg-amber-400" />
                              )}
                              <span
                                className="ml-1 flex h-4 w-4 cursor-pointer items-center justify-center rounded-sm opacity-0 transition-opacity hover:bg-destructive hover:text-destructive-foreground group-hover:opacity-100"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  closeFile(file.id);
                                }}
                              >
                                <X className="h-3 w-3" />
                              </span>
                            </div>
                          </TabsTrigger>
                        ))}
                      </TabsList>
                      {openFiles.length > 1 && (
                        <Button
                          className="h-6 px-2 text-xs text-muted-foreground hover:text-foreground"
                          size="sm"
                          variant="ghost"
                          onClick={closeAllFiles}
                        >
                          Close All
                        </Button>
                      )}
                    </div>
                  </Tabs>
                </div>

                <div className="flex min-h-0 flex-1">
                  <ResizablePanelGroup
                    orientation="horizontal"
                    className="h-full w-full"
                  >
                    <ResizablePanel
                      defaultSize={100}
                      minSize={20}
                      className="min-h-0"
                    >
                      <PlaygroundEditor
                        activeFile={activeFile}
                        content={activeFile?.content || ""}
                        onContentChange={(value) =>
                          activeFileId && updateFileContent(activeFileId, value)
                        }
                      />
                    </ResizablePanel>
                  </ResizablePanelGroup>
                </div>
              </div>
            ) : (
              <div className="flex h-full flex-col items-center justify-center gap-4 px-4 text-center text-muted-foreground transition-opacity duration-300">
                <div className="flex size-16 items-center justify-center rounded-2xl border border-amber-400/20 bg-amber-400/5 shadow-[0_0_24px_rgba(250,204,21,0.08)]">
                  <FileText className="size-10 text-amber-300/75" />
                </div>
                <div className="space-y-1">
                  <p className="text-lg font-medium tracking-tight text-foreground/90">
                    No files open
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Select a file from the explorer to start editing
                  </p>
                </div>
              </div>
            )}
          </main>
        </SidebarInset>
      </div>
    </TooltipProvider>
  );
};

export default page;
