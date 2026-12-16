"use client";

import TemplateFileTree from "@/modules/playground/components/template-file-tree";
import { useParams } from "next/navigation";
import { AIChatSidePanel } from "@/modules/ai-chat/components/ai-chat-sidepanel";
import { usePlayground } from "@/modules/playground/hooks/usePlayground";
import { useFileExplorer } from "@/modules/playground/hooks/useFileExplorer";
import {
  TemplateFile,
  TemplateFolder,
} from "@/modules/playground/lib/path-to-json";

import { toast } from "sonner";
import React, {
  useEffect,
  useState,
  useRef,
  useCallback,
  useMemo,
} from "react";

import { FileText, AlertCircle, X, Settings, RefreshCw } from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { TooltipProvider } from "@/components/ui/tooltip";
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable";
import { Separator } from "@/components/ui/separator";
import { SidebarInset, SidebarTrigger } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import PlaygroundEditor from "@/modules/playground/components/playground-editor";
import { useWebContainer } from "@/modules/webcontainers/hooks/useWebContainer";
import WebContainerPreview from "@/modules/webcontainers/components/webcontainer-preview";
import { detectProjectRuntime } from "@/modules/webcontainers/lib/detect-project-runtime";
import LoadingStep from "@/components/ui/loader";
import { findFilePath } from "@/modules/playground/lib";
import ToggleAI from "@/modules/playground/components/toggle-ai";
import { useAISuggestions } from "@/modules/playground/hooks/useAISuggestion";
import { syncGitHubRepositoryById } from "@/modules/dashboard/actions/github";

function formatTemplateFileName(file: TemplateFile): string {
  return file.fileExtension
    ? `${file.filename}.${file.fileExtension}`
    : file.filename;
}

function findFileByRelativePath(
  root: TemplateFolder,
  relativePath: string,
): TemplateFile | null {
  const segments = relativePath.split("/").filter(Boolean);
  if (segments.length === 0) return null;

  let currentFolder: TemplateFolder = root;
  for (let i = 0; i < segments.length - 1; i++) {
    const nextFolder = currentFolder.items.find(
      (entry): entry is TemplateFolder =>
        "folderName" in entry && entry.folderName === segments[i],
    );
    if (!nextFolder) return null;
    currentFolder = nextFolder;
  }

  const targetName = segments[segments.length - 1];
  for (const item of currentFolder.items) {
    if (
      !("folderName" in item) &&
      formatTemplateFileName(item) === targetName
    ) {
      return item;
    }
  }

  return null;
}

const Page = () => {
  const { id } = useParams<{ id: string }>();
  const ai = useAISuggestions();
  const [isPreviewVisible, setIsPreviewVisible] = useState(true);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const {
    playgroundData,
    templateData,
    isLoading,
    error,
    reloadPlayground,
    saveTemplateData,
  } = usePlayground(id);
  const {
    activeFileId,
    closeAllFiles,
    openFile,
    closeFile,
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

  const {
    serverUrl,
    isLoading: containerLoading,
    error: containerError,
    instance,
    writeFileSync,
  } = useWebContainer({ templateData });

  const lastSyncedContent = useRef(new Map<string, string>());

  const syncTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const resetupTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const terminalRunCommandRef = useRef<
    ((command: string) => Promise<void>) | null
  >(null);
  const hasAutoOpenedRef = useRef<boolean>(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<number>(0);
  const [isSyncingGitHub, setIsSyncingGitHub] = useState(false);
  const [forceContainerResetup, setForceContainerResetup] = useState(false);
  const [isRunningScript, setIsRunningScript] = useState(false);

  const templateHint = playgroundData?.isGitHubRepo
    ? undefined
    : typeof playgroundData?.template === "string"
      ? playgroundData.template
      : undefined;

  const runtimeProfile = useMemo(() => {
    if (!templateData) return null;
    return detectProjectRuntime(templateData, templateHint);
  }, [templateData, templateHint]);

  // Keep preview panel mounted so terminal remains visible for PLAIN_JS and PLAIN_TS
  useEffect(() => {
    if (!playgroundData) return;
    setIsPreviewVisible(true);
  }, [playgroundData?.id, playgroundData?.isGitHubRepo, playgroundData?.template]);

  useEffect(() => {
    hasAutoOpenedRef.current = false;
    setPlaygroundId(id);
  }, [id, setPlaygroundId]);

  useEffect(() => {
    if (!templateData) return;
    setTemplateData(templateData);

    if (!hasAutoOpenedRef.current && openFiles.length === 0) {
      hasAutoOpenedRef.current = true;
      const detected = detectProjectRuntime(templateData, templateHint);
      if (detected.entryFilePath) {
        const entryFile = findFileByRelativePath(
          templateData,
          detected.entryFilePath,
        );
        if (entryFile) {
          openFile(entryFile);
        }
      }
    }
  }, [templateData, templateHint, setTemplateData, openFiles.length, openFile]);

  const wrappedHandleAddFile = useCallback(
    (newFile: TemplateFile, parentPath: string) => {
      return handleAddFile(
        newFile,
        parentPath,
        writeFileSync,
        instance,
        saveTemplateData,
      );
    },
    [handleAddFile, writeFileSync, instance, saveTemplateData],
  );

  const wrappedHandleAddFolder = useCallback(
    (newFolder: TemplateFolder, parentPath: string) => {
      return handleAddFolder(newFolder, parentPath, instance, saveTemplateData);
    },
    [handleAddFolder, instance, saveTemplateData],
  );

  const wrappedHandleDeleteFile = useCallback(
    (file: TemplateFile, parentPath: string) => {
      return handleDeleteFile(file, parentPath, saveTemplateData);
    },
    [handleDeleteFile, saveTemplateData],
  );

  const wrappedHandleDeleteFolder = useCallback(
    (folder: TemplateFolder, parentPath: string) => {
      return handleDeleteFolder(folder, parentPath, saveTemplateData);
    },
    [handleDeleteFolder, saveTemplateData],
  );

  const wrappedHandleRenameFile = useCallback(
    (
      file: TemplateFile,
      newFilename: string,
      newExtension: string,
      parentPath: string,
    ) => {
      return handleRenameFile(
        file,
        newFilename,
        newExtension,
        parentPath,
        saveTemplateData,
      );
    },
    [handleRenameFile, saveTemplateData],
  );

  const wrappedHandleRenameFolder = useCallback(
    (folder: TemplateFolder, newFolderName: string, parentPath: string) => {
      return handleRenameFolder(
        folder,
        newFolderName,
        parentPath,
        saveTemplateData,
      );
    },
    [handleRenameFolder, saveTemplateData],
  );

  useEffect(() => {
    return () => {
      if (syncTimeoutRef.current) {
        clearTimeout(syncTimeoutRef.current);
      }
      if (resetupTimeoutRef.current) {
        clearTimeout(resetupTimeoutRef.current);
      }
    };
  }, []);

  const activeFile = openFiles.find((file) => file.id === activeFileId);

  const activeFileExt = activeFile?.fileExtension?.toLowerCase() ?? "";
  const isRunnableScript =
    activeFileExt === "js" ||
    activeFileExt === "mjs" ||
    activeFileExt === "cjs" ||
    activeFileExt === "ts" ||
    activeFileExt === "mts" ||
    activeFileExt === "cts";

  const hasUnsavedChanges = openFiles.some((file) => file.hasUnsavedChanges);

  const getFileRelativePath = useCallback(
    (file: TemplateFile): string => {
      const fileName = formatTemplateFileName(file);

      const findPath = (
        folder: typeof templateData,
        prefix = "",
      ): string | null => {
        if (!folder?.items) return null;
        for (const item of folder.items) {
          if ("folderName" in item) {
            const nextPrefix = prefix
              ? `${prefix}/${item.folderName}`
              : item.folderName;
            const found = findPath(item, nextPrefix);
            if (found) return found;
          } else if (
            item.filename === file.filename &&
            item.fileExtension === file.fileExtension
          ) {
            return prefix ? `${prefix}/${fileName}` : fileName;
          }
        }
        return null;
      };

      return findPath(templateData) || fileName;
    },
    [templateData],
  );

  const handleEditorChange = useCallback(
    (value: string) => {
      if (!activeFileId || !activeFile) return;

      updateFileContent(activeFileId, value);

      if (instance) {
        if (syncTimeoutRef.current) {
          clearTimeout(syncTimeoutRef.current);
        }
        const targetPath = getFileRelativePath(activeFile);
        syncTimeoutRef.current = setTimeout(() => {
          writeFileSync(targetPath, value)
            .then(() => {
              setLastSyncedAt(Date.now());
            })
            .catch((err) => {
              console.warn("WebContainer sync failed:", err);
            });
        }, 150);
      }
    },
    [
      activeFileId,
      activeFile,
      instance,
      getFileRelativePath,
      updateFileContent,
      writeFileSync,
    ],
  );

  const handleFileSelect = (file: TemplateFile) => {
    openFile(file);
  };

  const handleSave = useCallback(
    async (fileId?: string) => {
      const targetFileId = fileId || activeFileId;
      if (!targetFileId) return;
      const fileToSave = openFiles.find((f) => f.id === targetFileId);
      if (!fileToSave) return;
      const latestTemplateData = useFileExplorer.getState().templateData;
      if (!latestTemplateData) return;

      const displayName = formatTemplateFileName(fileToSave);

      try {
        const filePath = findFilePath(fileToSave, latestTemplateData);
        if (!filePath) {
          toast.error(`Could not find path for file: ${displayName}`);
          return;
        }
        const updatedTemplateData = JSON.parse(
          JSON.stringify(latestTemplateData),
        );

        const updateFileContentInTree = (items: any[]): any[] =>
          items.map((item) => {
            if ("folderName" in item) {
              return { ...item, items: updateFileContentInTree(item.items) };
            } else if (
              item.filename === fileToSave.filename &&
              item.fileExtension === fileToSave.fileExtension
            ) {
              return { ...item, content: fileToSave.content };
            }
            return item;
          });
        updatedTemplateData.items = updateFileContentInTree(
          updatedTemplateData.items,
        );

        if (writeFileSync) {
          await writeFileSync(filePath, fileToSave.content);
          lastSyncedContent.current.set(fileToSave.id, fileToSave.content);
          if (instance && instance.fs) {
            await instance.fs.writeFile(filePath, fileToSave.content);
          }
          setLastSyncedAt(Date.now());
        }

        await saveTemplateData(updatedTemplateData);
        setTemplateData(updatedTemplateData);

        const updatedOpenFiles = openFiles.map((f) =>
          f.id === targetFileId
            ? {
                ...f,
                content: fileToSave.content,
                originalContent: fileToSave.content,
                hasUnsavedChanges: false,
              }
            : f,
        );
        setOpenFiles(updatedOpenFiles);

        toast.success(`Saved ${displayName}`);
      } catch (error) {
        console.error("Error saving file:", error);
        toast.error(`Failed to save ${displayName}`);
        throw error;
      }
    },
    [
      activeFileId,
      openFiles,
      writeFileSync,
      instance,
      saveTemplateData,
      setTemplateData,
      setOpenFiles,
    ],
  );

  const handleSaveAll = useCallback(async () => {
    const unsavedFiles = openFiles.filter((f) => f.hasUnsavedChanges);

    if (unsavedFiles.length === 0) {
      toast.info("No unsaved changes");
      return;
    }

    const latestTemplateData = useFileExplorer.getState().templateData;
    if (!latestTemplateData) {
      toast.error("Template data is not ready yet");
      return;
    }

    const unsavedByKey = new Map<string, TemplateFile>();
    for (const file of unsavedFiles) {
      unsavedByKey.set(formatTemplateFileName(file), file);
    }

    const updatedTemplateData: TemplateFolder = JSON.parse(
      JSON.stringify(latestTemplateData),
    );

    const applyAllEdits = (
      items: TemplateFolder["items"],
    ): TemplateFolder["items"] =>
      items.map((item) => {
        if ("folderName" in item) {
          return { ...item, items: applyAllEdits(item.items) };
        }
        const match = unsavedByKey.get(formatTemplateFileName(item));
        if (match) {
          return { ...item, content: match.content };
        }
        return item;
      });

    updatedTemplateData.items = applyAllEdits(updatedTemplateData.items);

    try {
      await Promise.all(
        unsavedFiles.map(async (file) => {
          const filePath = findFilePath(file, updatedTemplateData);
          if (!filePath) return;
          lastSyncedContent.current.set(file.id, file.content);
          if (writeFileSync) {
            await writeFileSync(filePath, file.content);
          }
          if (instance?.fs) {
            await instance.fs.writeFile(filePath, file.content);
          }
        }),
      );

      await saveTemplateData(updatedTemplateData);
      setTemplateData(updatedTemplateData);
      setLastSyncedAt(Date.now());

      const savedIds = new Set(unsavedFiles.map((f) => f.id));
      setOpenFiles(
        openFiles.map((f) =>
          savedIds.has(f.id)
            ? {
                ...f,
                originalContent: f.content,
                hasUnsavedChanges: false,
              }
            : f,
        ),
      );

      toast.success(`Saved ${unsavedFiles.length} file(s)`);
    } catch (err) {
      console.error("Failed to save all files:", err);
      toast.error("Failed to save some files");
    }
  }, [
    openFiles,
    writeFileSync,
    instance,
    saveTemplateData,
    setTemplateData,
    setOpenFiles,
  ]);

  const handleRunScript = useCallback(async () => {
    if (!activeFile || !isRunnableScript || isRunningScript) return;
    if (!instance) {
      toast.error("WebContainer is not connected yet.");
      return;
    }

    setIsRunningScript(true);
    try {
      if (activeFile.hasUnsavedChanges) {
        await handleSave(activeFile.id);
      } else {
        const filePath = getFileRelativePath(activeFile);
        await writeFileSync(filePath, activeFile.content);
      }

      const filePath = getFileRelativePath(activeFile);
      const ext = (activeFile.fileExtension || "").toLowerCase();
      const isTs = ext === "ts" || ext === "mts" || ext === "cts";

      const command = isTs
        ? `node ${filePath} || npx --yes tsx ${filePath}`
        : `node ${filePath}`;

      if (terminalRunCommandRef.current) {
        await terminalRunCommandRef.current(command);
      } else {
        const proc = await instance.spawn("sh", ["-c", command]);
        await proc.exit;
      }
    } catch (err) {
      console.error("Failed to run file:", err);
      toast.error("Failed to run script");
    } finally {
      setIsRunningScript(false);
    }
  }, [
    activeFile,
    isRunnableScript,
    isRunningScript,
    instance,
    handleSave,
    getFileRelativePath,
    writeFileSync,
  ]);

  const handleInsertAICode = useCallback(
    (
      code: string,
      fileName?: string,
      _position?: { line: number; column: number },
      options?: { closeAfterInsert?: boolean },
    ) => {
      if (!activeFile || !code) {
        toast.error("Open a file in the editor first to insert code.");
        return;
      }

      const currentActiveName = formatTemplateFileName(activeFile);
      if (fileName && fileName !== currentActiveName) {
        toast.info(
          `Inserting into active file (${currentActiveName}) instead of ${fileName}.`,
        );
      }

      const currentContent = activeFile.content || "";
      const separator =
        currentContent.length === 0
          ? ""
          : currentContent.endsWith("\n")
            ? "\n"
            : "\n\n";

      const nextContent = `${currentContent}${separator}${code}`;
      handleEditorChange(nextContent);
      toast.success(`Inserted code into ${currentActiveName}`);

      if (options?.closeAfterInsert) {
        setIsChatOpen(false);
      }
    },
    [activeFile, handleEditorChange],
  );

  const handleSyncGitHub = useCallback(async () => {
    if (!id || isSyncingGitHub) return;
    setIsSyncingGitHub(true);
    try {
      const res = await syncGitHubRepositoryById(id);
      if (!res.success) {
        toast.error(res.error || "Failed to sync from GitHub");
        return;
      }
      hasAutoOpenedRef.current = false;
      setOpenFiles([]);
      setActiveFileId(null);
      setForceContainerResetup(true);
      await reloadPlayground?.({ silent: true });
      setLastSyncedAt(Date.now());
      toast.success("Pulled latest changes from GitHub");
    } finally {
      setIsSyncingGitHub(false);
      if (resetupTimeoutRef.current) {
        clearTimeout(resetupTimeoutRef.current);
      }
      resetupTimeoutRef.current = setTimeout(() => {
        setForceContainerResetup(false);
      }, 500);
    }
  }, [id, isSyncingGitHub, reloadPlayground, setOpenFiles, setActiveFileId]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.key === "s") {
        e.preventDefault();
        void handleSave();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleSave]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.shiftKey && e.key === "s") {
        e.preventDefault();
        void handleSaveAll();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleSaveAll]);

  if (error) {
    return (
      <div className="flex h-[calc(100vh-4rem)] flex-col items-center justify-center p-4">
        <AlertCircle className="mb-4 h-12 w-12 text-red-500" />
        <h2 className="mb-2 text-xl font-semibold text-red-600">
          Something went wrong
        </h2>
        <p className="mb-4 text-gray-600">{error}</p>
        <Button onClick={() => window.location.reload()} variant="destructive">
          Try again
        </Button>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex h-[calc(100vh-4rem)] flex-col items-center justify-center p-4">
        <div className="w-full max-w-md rounded-lg border p-6 shadow-sm">
          <h2 className="mb-6 text-center text-xl font-semibold">
            Loading Playground
          </h2>
          <div className="mb-8">
            <LoadingStep
              currentStep={1}
              step={1}
              label="Loading playground data"
            />
            <LoadingStep
              currentStep={2}
              step={2}
              label="Setting up environment"
            />
            <LoadingStep currentStep={3} step={3} label="Ready to code" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <TooltipProvider delay={150}>
      <div className="flex h-dvh w-full overflow-hidden bg-background">
        <TemplateFileTree
          data={templateData!}
          onFileSelect={handleFileSelect}
          selectedFile={activeFile}
          title="File Explorer"
          onAddFile={wrappedHandleAddFile}
          onAddFolder={wrappedHandleAddFolder}
          onDeleteFile={wrappedHandleDeleteFile}
          onDeleteFolder={wrappedHandleDeleteFolder}
          onRenameFile={wrappedHandleRenameFile}
          onRenameFolder={wrappedHandleRenameFolder}
        />

        <SidebarInset className="flex min-w-0 flex-1 flex-col overflow-hidden">
          <header className="flex h-14 shrink-0 items-center justify-between gap-2 border-b bg-background/95 px-3 backdrop-blur-sm sm:h-16 sm:px-4">
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <SidebarTrigger className="-ml-1 shrink-0 transition-transform duration-200 ease-out hover:scale-105 active:scale-95" />
              <Separator orientation="vertical" className="mr-1 h-4 shrink-0" />
              <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex items-center gap-2">
                  <h1 className="truncate text-sm font-medium tracking-tight">
                    {playgroundData?.title || "Code Playground"}
                  </h1>
                  {runtimeProfile && (
                    <span className="shrink-0 rounded-md border border-amber-400/25 bg-amber-400/10 px-2 py-0.5 text-[11px] font-medium text-amber-300">
                      {runtimeProfile.frameworkLabel}
                    </span>
                  )}
                </div>
                <p className="truncate text-xs text-muted-foreground">
                  {openFiles.length} File(s) open
                  {hasUnsavedChanges && " • Unsaved changes"}
                </p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-3">
              {Boolean(playgroundData?.isGitHubRepo) && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void handleSyncGitHub()}
                  disabled={isSyncingGitHub}
                  className="h-9 gap-1.5 border-amber-400/35 bg-amber-400/10 text-xs font-medium text-amber-300 hover:bg-amber-400/20 hover:text-amber-200"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${isSyncingGitHub ? "animate-spin" : ""}`}
                  />
                  <span>{isSyncingGitHub ? "Syncing..." : "Sync GitHub"}</span>
                </Button>
              )}

              {/* Run */}
              {isRunnableScript && (
                <button
                  type="button"
                  onClick={() => void handleRunScript()}
                  disabled={isRunningScript || !instance}
                  className="inline-flex h-9 items-center justify-center rounded-md border border-emerald-400/40 bg-emerald-400/15 px-3.5 text-sm font-semibold text-emerald-300 transition-all duration-200 hover:bg-emerald-400/25 disabled:pointer-events-none disabled:opacity-50"
                >
                  {isRunningScript ? "Running..." : "Run"}
                </button>
              )}

              {/* Save */}
              <div className="group relative inline-flex">
                <button
                  type="button"
                  onClick={() => void handleSave()}
                  disabled={!activeFile || !activeFile.hasUnsavedChanges}
                  className="inline-flex h-9 items-center justify-center rounded-md bg-linear-to-r from-amber-400 via-yellow-300 to-amber-400 px-3.5 text-sm font-semibold text-zinc-950 shadow-[0_0_20px_rgba(250,204,21,0.35)] transition-all duration-300 ease-out hover:-translate-y-0.5 hover:from-yellow-300 hover:via-amber-300 hover:to-yellow-400 hover:shadow-[0_0_26px_rgba(250,204,21,0.55)] active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300/80 disabled:pointer-events-none disabled:translate-y-0 disabled:opacity-65 disabled:saturate-75 disabled:shadow-none sm:px-4"
                >
                  Save
                </button>
                <span className="pointer-events-none absolute -bottom-8 left-1/2 z-50 -translate-x-1/2 translate-y-1 whitespace-nowrap rounded-md border border-amber-400/35 bg-zinc-950/95 px-2 py-1 text-[11px] font-medium text-amber-300 opacity-0 shadow-lg transition-all duration-200 ease-out group-hover:translate-y-0 group-hover:opacity-100">
                  Ctrl + S
                </span>
              </div>

              {/* Save All */}
              <div className="group relative inline-flex">
                <button
                  type="button"
                  onClick={() => void handleSaveAll()}
                  disabled={!hasUnsavedChanges}
                  className="inline-flex h-9 items-center justify-center rounded-md bg-linear-to-r from-amber-400 via-yellow-300 to-amber-400 px-3.5 text-sm font-semibold text-zinc-950 shadow-[0_0_20px_rgba(250,204,21,0.35)] transition-all duration-300 ease-out hover:-translate-y-0.5 hover:from-yellow-300 hover:via-amber-300 hover:to-yellow-400 hover:shadow-[0_0_26px_rgba(250,204,21,0.55)] active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300/80 disabled:pointer-events-none disabled:translate-y-0 disabled:opacity-65 disabled:saturate-75 disabled:shadow-none sm:px-4"
                >
                  Save All
                </button>
                <span className="pointer-events-none absolute -bottom-8 left-1/2 z-50 -translate-x-1/2 translate-y-1 whitespace-nowrap rounded-md border border-amber-400/35 bg-zinc-950/95 px-2 py-1 text-[11px] font-medium text-amber-300 opacity-0 shadow-lg transition-all duration-200 ease-out group-hover:translate-y-0 group-hover:opacity-100">
                  Ctrl + Shift + S
                </span>
              </div>

              {/* Toggle AI */}
              <ToggleAI
                isEnabled={ai.isEnabled}
                onToggle={ai.toggleEnabled}
                suggestionLoading={ai.isLoading}
                activeFeature="Code completion"
                onOpenChat={() => setIsChatOpen(true)}
              />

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
            <div className="flex h-full min-h-0 flex-col">
              {openFiles.length > 0 && (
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
                              <span>{formatTemplateFileName(file)}</span>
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
              )}

              <div className="flex min-h-0 flex-1">
                <ResizablePanelGroup
                  orientation="horizontal"
                  className="h-full w-full"
                >
                  <ResizablePanel
                    defaultSize={isPreviewVisible ? 50 : 100}
                    minSize={25}
                    className="min-h-0"
                  >
                    {openFiles.length > 0 ? (
                      <PlaygroundEditor
                        activeFile={activeFile}
                        content={activeFile?.content || ""}
                        onContentChange={handleEditorChange}
                        aiSuggestion={{
                          suggestion: ai.suggestion,
                          isLoading: ai.isLoading,
                          position: ai.position,
                          isEnabled: ai.isEnabled,
                          fetchSuggestion: ai.fetchSuggestion,
                          clearSuggestion: ai.clearSuggestion,
                        }}
                      />
                    ) : (
                      <div className="flex h-full flex-col items-center justify-center gap-4 px-4 text-center text-muted-foreground">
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
                  </ResizablePanel>

                  {isPreviewVisible && templateData && (
                    <>
                      <ResizableHandle withHandle />
                      <ResizablePanel
                        defaultSize={50}
                        minSize={25}
                        className="min-h-0"
                      >
                        <WebContainerPreview
                          templateData={templateData}
                          instance={instance}
                          writeFileSync={writeFileSync}
                          isLoading={containerLoading}
                          error={containerError}
                          serverUrl={serverUrl}
                          forceResetup={forceContainerResetup}
                          lastSyncedAt={lastSyncedAt}
                          templateKey={templateHint}
                          runCommandRef={terminalRunCommandRef}
                        />
                      </ResizablePanel>
                    </>
                  )}
                </ResizablePanelGroup>
              </div>
            </div>
          </main>
        </SidebarInset>
      </div>
      <AIChatSidePanel
        isOpen={isChatOpen}
        onClose={() => setIsChatOpen(false)}
        activeFileName={
          activeFile ? formatTemplateFileName(activeFile) : undefined
        }
        activeFileContent={activeFile?.content}
        activeFileLanguage={activeFile?.fileExtension}
        onInsertCode={handleInsertAICode}
        theme={isPreviewVisible ? "dark" : "light"}
      />
    </TooltipProvider>
  );
};

export default Page;