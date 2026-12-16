"use client";

import React, { useEffect, useState, useRef, useCallback, useMemo } from "react";
import type { TemplateFolder } from "@/modules/playground/lib/path-to-json";
import { transformToWebContainerFormat } from "../hooks/transformer";
import { detectProjectRuntime } from "../lib/detect-project-runtime";
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable";
import {
  CheckCircle,
  Loader2,
  XCircle,
  RefreshCw,
  ChevronUp,
  ChevronDown,
  Info,
  ExternalLink,
} from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { WebContainer, type WebContainerProcess } from "@webcontainer/api";
import TerminalComponent, { type TerminalRef } from "./terminal";

interface WebContainerPreviewProps {
  templateData: TemplateFolder;
  serverUrl: string | null;
  isLoading: boolean;
  error: string | null;
  instance: WebContainer | null;
  writeFileSync?: (path: string, content: string) => Promise<void>;
  forceResetup?: boolean;
  lastSyncedAt?: number;
  templateKey?: string;
  runCommandRef?: React.MutableRefObject<
    ((command: string) => Promise<void>) | null
  >;
}

const WebContainerPreview: React.FC<WebContainerPreviewProps> = ({
  templateData,
  error,
  instance,
  isLoading,
  serverUrl,
  forceResetup = false,
  lastSyncedAt = 0,
  templateKey,
  runCommandRef,
}) => {
  const [readyUrl, setReadyUrl] = useState<string>("");
  const [currentStep, setCurrentStep] = useState<number>(0);
  const totalSteps = 4;
  const [setupError, setSetupError] = useState<string | null>(null);
  const [isSetupComplete, setIsSetupComplete] = useState<boolean>(false);
  const [isTerminalExpanded, setIsTerminalExpanded] = useState(false);
  const [iframeKey, setIframeKey] = useState<number>(0);

  const terminalRef = useRef<TerminalRef | null>(null);
  const activeProjectKeyRef = useRef<string | null>(null);
  const serverProcessRef = useRef<WebContainerProcess | null>(null);
  const serverReadyListenerAttachedRef = useRef<boolean>(false);
  const prevForceResetupRef = useRef<boolean>(forceResetup);

  const runtimeProfile = useMemo(
    () => detectProjectRuntime(templateData, templateKey),
    [templateData, templateKey],
  );

  const projectKey = useMemo(() => {
    const topNames = templateData.items
      .map((item) =>
        "folderName" in item
          ? `d:${item.folderName}`
          : item.fileExtension
            ? `f:${item.filename}.${item.fileExtension}`
            : `f:${item.filename}`,
      )
      .join("|");
    return `${templateData.folderName}::${templateKey ?? ""}::${topNames}`;
  }, [templateData, templateKey]);

  const previewUrl = readyUrl || serverUrl || "";

  const writeLog = useCallback((msg: string) => {
    terminalRef.current?.writeToTerminal(msg);
  }, []);

  useEffect(() => {
    if (!runCommandRef) return;
    runCommandRef.current = terminalRef.current?.runCommand ?? null;
    return () => {
      if (runCommandRef) {
        runCommandRef.current = null;
      }
    };
  }, [runCommandRef, instance]);

  const clearContainerRoot = useCallback(async (wc: WebContainer) => {
    try {
      const entries = await wc.fs.readdir(".");
      for (const entry of entries) {
        await wc.fs.rm(entry, { recursive: true, force: true });
      }
    } catch {
      // Ignore cleanup errors on fresh boot
    }
  }, []);

  const runSetup = useCallback(async () => {
    if (!instance || !templateData) return;

    let serverReadyFired = false;

    try {
      setSetupError(null);
      setIsSetupComplete(false);
      setReadyUrl("");

      if (serverProcessRef.current) {
        try {
          serverProcessRef.current.kill();
        } catch {
          // Ignore exited process
        }
        serverProcessRef.current = null;
      }

      if (!serverReadyListenerAttachedRef.current) {
        serverReadyListenerAttachedRef.current = true;
        instance.on("server-ready", (_port: number, url: string) => {
          serverReadyFired = true;
          setReadyUrl(url);
          setCurrentStep(4);
          setIsSetupComplete(true);
          writeLog(`\r\n🌐  Server ready at ${url}\r\n`);
        });
      }

      // Step 1: Transform & clean old workspace files
      setCurrentStep(1);
      writeLog(`🔄   Preparing ${runtimeProfile.frameworkLabel} workspace...\r\n`);
      const files = transformToWebContainerFormat(templateData);
      await clearContainerRoot(instance);

      // Step 2: Mount files
      setCurrentStep(2);
      writeLog("📁   Mounting files to WebContainer...\r\n");
      await instance.mount(files);
      writeLog("✅   Files mounted\r\n");

      // Non-web-server codebases (Python, Go, Rust, Node CLI without web script)
      if (
        runtimeProfile.mode === "unsupported-runtime" ||
        runtimeProfile.mode === "node-cli"
      ) {
        setCurrentStep(4);
        setIsSetupComplete(true);
        writeLog(`ℹ️   ${runtimeProfile.reason}\r\n`);
        return;
      }

      // Static HTML / CSS / JS repository -> serve via Node static server with no-store
      if (runtimeProfile.mode === "static-html") {
        setCurrentStep(3);
        writeLog("🌐   Starting static file server on port 3000...\r\n");
        const staticServerCode = `
          const http = require('http');
          const fs = require('fs');
          const path = require('path');
          const mime = { '.html': 'text/html', '.css': 'text/css', '.js': 'application/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg' };
          http.createServer((req, res) => {
            const cleanUrl = (req.url || '/').split('?')[0];
            let filePath = path.join(process.cwd(), cleanUrl === '/' ? 'index.html' : cleanUrl);
            if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) filePath = path.join(process.cwd(), 'index.html');
            const ext = path.extname(filePath).toLowerCase();
            res.writeHead(200, {
              'Content-Type': mime[ext] || 'text/plain',
              'Cache-Control': 'no-store, no-cache, must-revalidate',
            });
            fs.createReadStream(filePath).pipe(res);
          }).listen(3000, () => console.log('Static preview listening on http://localhost:3000'));
        `;
        setCurrentStep(4);
        const proc = await instance.spawn("node", ["-e", staticServerCode]);
        serverProcessRef.current = proc;

        void proc.output.pipeTo(
          new WritableStream({
            write(data) {
              writeLog(data);
            },
          }),
        );
        return;
      }

      // Node Web App (React, Vite, Next.js, Vue, Angular, Express, Hono, Plain JS/TS with start script)
      const scriptName = runtimeProfile.startScript!;

      // Step 3: Install dependencies
      setCurrentStep(3);
      writeLog("📦   Installing dependencies (npm install)...\r\n");

      const installProc = await instance.spawn("npm", [
        "install",
        "--prefer-offline",
        "--no-audit",
        "--no-fund",
      ]);

      void installProc.output.pipeTo(
        new WritableStream({
          write(data) {
            writeLog(data);
          },
        }),
      );

      const installExitCode = await installProc.exit;
      if (installExitCode !== 0) {
        throw new Error(`npm install exited with code ${installExitCode}`);
      }

      writeLog("✅   Dependencies installed\r\n");

      // Step 4: Start server using detected script
      setCurrentStep(4);
      writeLog(`🚀 Starting server via "npm run ${scriptName}"...\r\n`);

      const startProc = await instance.spawn("npm", ["run", scriptName]);
      serverProcessRef.current = startProc;

      void startProc.output.pipeTo(
        new WritableStream({
          write(data) {
            writeLog(data);
          },
        }),
      );

      const startExitCode = await startProc.exit;
      if (!serverReadyFired && startExitCode !== 0) {
        throw new Error(
          `"npm run ${scriptName}" exited with code ${startExitCode}`,
        );
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      writeLog(`\r\n❌ Setup error: ${message}\r\n`);
      setSetupError(message);
      activeProjectKeyRef.current = null;
    }
  }, [instance, templateData, runtimeProfile, clearContainerRoot, writeLog]);

  useEffect(() => {
    const justRequestedResetup = forceResetup && !prevForceResetupRef.current;
    prevForceResetupRef.current = forceResetup;

    if (justRequestedResetup) {
      activeProjectKeyRef.current = null;
      setIsSetupComplete(false);
      setReadyUrl("");
      setCurrentStep(0);
      setSetupError(null);
    }
  }, [forceResetup]);

  useEffect(() => {
    if (!instance || !templateData) return;
    if (activeProjectKeyRef.current === projectKey) return;
    activeProjectKeyRef.current = projectKey;
    void runSetup();
  }, [instance, templateData, projectKey, runSetup]);

  useEffect(() => {
    if (runCommandRef && terminalRef.current?.runCommand) {
      runCommandRef.current = terminalRef.current.runCommand;
    }
  }, [runCommandRef, instance, isSetupComplete]);

  // Refresh iframe automatically when static HTML/CSS/JS files are written to WebContainer
  useEffect(() => {
    if (!lastSyncedAt || !isSetupComplete) return;
    if (runtimeProfile.mode === "static-html") {
      setIframeKey((prev) => prev + 1);
    }
  }, [lastSyncedAt, isSetupComplete, runtimeProfile.mode]);

  const handleRestart = () => {
    activeProjectKeyRef.current = null;
    setReadyUrl("");
    setCurrentStep(0);
    setSetupError(null);
    setIsSetupComplete(false);
    setIframeKey((prev) => prev + 1);
    void runSetup();
  };

  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center p-4">
        <div className="w-full max-w-md space-y-3 rounded-lg border bg-card p-6 text-center">
          <Loader2 className="mx-auto h-8 w-8 animate-spin text-amber-400" />
          <h3 className="text-base font-medium">Initializing WebContainer</h3>
          <p className="text-xs text-muted-foreground">
            Booting sandbox environment...
          </p>
        </div>
      </div>
    );
  }

  const steps = [
    { id: 1, label: "Preparing project files" },
    { id: 2, label: "Mounting files" },
    { id: 3, label: "Installing dependencies" },
    { id: 4, label: "Starting preview server" },
  ];

  const isTerminalOnlyTemplate =
    templateKey === "PLAIN_JS" || templateKey === "PLAIN_TS";

  const isNonBrowserPreview =
    runtimeProfile.mode === "unsupported-runtime" ||
    runtimeProfile.mode === "node-cli";

  return (
    <div className="flex h-full min-h-0 w-full flex-col bg-background">
      <ResizablePanelGroup
        key={
          isTerminalOnlyTemplate
            ? "terminal-only"
            : isTerminalExpanded
              ? "terminal-expanded"
              : "terminal-normal"
        }
        orientation="vertical"
        className="h-full min-h-0 w-full"
      >
        {!isTerminalOnlyTemplate && (
          <>
            <ResizablePanel
              defaultSize={isTerminalExpanded ? 15 : 68}
              minSize={10}
              className="min-h-0"
            >
              <div className="flex h-full min-h-0 flex-col">
                {error || setupError ? (
                  <div className="flex h-full items-center justify-center p-4">
                    <div className="w-full max-w-md space-y-4 rounded-lg border border-red-500/30 bg-red-950/20 p-6 text-red-400">
                      <div className="flex items-center gap-2">
                        <XCircle className="h-5 w-5 shrink-0" />
                        <h3 className="font-semibold">Preview Error</h3>
                      </div>
                      <p className="text-xs leading-relaxed">
                        {error || setupError}
                      </p>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={handleRestart}
                      >
                        <RefreshCw className="mr-2 h-3.5 w-3.5" />
                        Retry Setup
                      </Button>
                    </div>
                  </div>
                ) : isNonBrowserPreview && isSetupComplete ? (
                  <div className="flex h-full items-center justify-center p-6">
                    <div className="w-full max-w-md space-y-3 rounded-xl border bg-card p-6 text-center shadow-sm">
                      <Info className="mx-auto h-8 w-8 text-amber-400" />
                      <h3 className="text-base font-semibold">
                        {runtimeProfile.frameworkLabel}
                      </h3>
                      <p className="text-xs leading-relaxed text-muted-foreground">
                        {runtimeProfile.reason}
                      </p>
                    </div>
                  </div>
                ) : !previewUrl || !isSetupComplete ? (
                  <div className="flex h-full items-center justify-center p-4">
                    <div className="w-full max-w-md rounded-lg border bg-card p-5 shadow-sm">
                      <div className="mb-3 flex items-center justify-between text-xs text-muted-foreground">
                        <span>{runtimeProfile.frameworkLabel}</span>
                        <span>
                          Step {Math.min(currentStep, totalSteps)} of{" "}
                          {totalSteps}
                        </span>
                      </div>
                      <Progress
                        value={(currentStep / totalSteps) * 100}
                        className="mb-4 h-2"
                      />
                      <div className="space-y-3">
                        {steps.map((step) => {
                          const done = step.id < currentStep || isSetupComplete;
                          const active =
                            step.id === currentStep && !isSetupComplete;
                          return (
                            <div
                              key={step.id}
                              className="flex items-center gap-3"
                            >
                              {done ? (
                                <CheckCircle className="h-4 w-4 shrink-0 text-emerald-500" />
                              ) : active ? (
                                <Loader2 className="h-4 w-4 shrink-0 animate-spin text-amber-400" />
                              ) : (
                                <div className="h-4 w-4 shrink-0 rounded-full border border-muted-foreground/40" />
                              )}
                              <span
                                className={`text-xs font-medium ${
                                  done
                                    ? "text-emerald-400"
                                    : active
                                      ? "text-amber-300"
                                      : "text-muted-foreground"
                                }`}
                              >
                                {step.label}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex h-full min-h-0 flex-col">
                    <div className="flex h-8 shrink-0 items-center justify-between gap-2 border-b border-border/60 bg-zinc-950/70 px-2.5">
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-400">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                          Live
                        </span>
                        <span
                          title={previewUrl}
                          className="truncate font-mono text-[11px] text-muted-foreground/70"
                        >
                          localhost:3000
                        </span>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          onClick={handleRestart}
                          title="Restart preview server"
                          aria-label="Restart preview server"
                          className="h-6 w-6 text-muted-foreground hover:text-foreground"
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                        </Button>
                        <a
                          href={previewUrl}
                          target="_blank"
                          rel="noreferrer"
                          title="Open preview in new tab"
                          aria-label="Open preview in new tab"
                          className="inline-flex h-6 w-6 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      </div>
                    </div>
                    <iframe
                      key={iframeKey}
                      src={previewUrl}
                      className="h-full w-full flex-1 border-0"
                      title="WebContainer Preview"
                    />
                  </div>
                )}
              </div>
            </ResizablePanel>

            <ResizableHandle withHandle />
          </>
        )}

        <ResizablePanel
          defaultSize={
            isTerminalOnlyTemplate ? 100 : isTerminalExpanded ? 85 : 32
          }
          minSize={15}
          className="min-h-0"
        >
          <div className="relative flex h-full min-h-0 flex-col border-t border-border">
            {!isTerminalOnlyTemplate && (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => setIsTerminalExpanded((prev) => !prev)}
                title={
                  isTerminalExpanded
                    ? "Restore terminal size"
                    : "Expand terminal"
                }
                className="absolute right-36 top-1.5 z-10 h-6 gap-1 px-2 text-xs text-muted-foreground hover:text-foreground"
              >
                {isTerminalExpanded ? (
                  <>
                    <ChevronDown className="h-3.5 w-3.5" />
                    Restore
                  </>
                ) : (
                  <>
                    <ChevronUp className="h-3.5 w-3.5" />
                    Expand
                  </>
                )}
              </Button>
            )}

            <TerminalComponent
              ref={terminalRef}
              webContainerInstance={instance}
              webcontainerUrl={previewUrl}
              theme="dark"
              className="h-full rounded-none border-0"
            />
          </div>
        </ResizablePanel>
      </ResizablePanelGroup>
    </div>
  );
};

export default WebContainerPreview;