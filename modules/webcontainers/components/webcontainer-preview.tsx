"use client";

import React, { useEffect, useState, useRef, useCallback } from "react";
import type { TemplateFolder } from "@/modules/playground/lib/path-to-json";
import { transformToWebContainerFormat } from "../hooks/transformer";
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
}

function pickStartScript(scripts?: Record<string, string>): string | null {
  if (!scripts) return null;
  if (scripts.dev) return "dev";
  if (scripts.start) return "start";
  if (scripts.serve) return "serve";
  return null;
}

const WebContainerPreview: React.FC<WebContainerPreviewProps> = ({
  templateData,
  error,
  instance,
  isLoading,
  serverUrl,
  forceResetup = false,
}) => {
  const [readyUrl, setReadyUrl] = useState<string>("");
  const [currentStep, setCurrentStep] = useState<number>(0);
  const totalSteps = 4;
  const [setupError, setSetupError] = useState<string | null>(null);
  const [isSetupComplete, setIsSetupComplete] = useState<boolean>(false);
  const [isTerminalExpanded, setIsTerminalExpanded] = useState(false);

  const terminalRef = useRef<TerminalRef | null>(null);
  const hasSetupStartedRef = useRef<boolean>(false);
  const serverProcessRef = useRef<WebContainerProcess | null>(null);
  const serverReadyListenerAttachedRef = useRef<boolean>(false);
  const prevForceResetupRef = useRef<boolean>(forceResetup);

  const previewUrl = readyUrl || serverUrl || "";

  const writeLog = useCallback((msg: string) => {
    terminalRef.current?.writeToTerminal(msg);
  }, []);

  const runSetup = useCallback(async () => {
    if (!instance || !templateData) return;

    let serverReadyFired = false;

    try {
      setSetupError(null);
      setIsSetupComplete(false);

      if (!serverReadyListenerAttachedRef.current) {
        serverReadyListenerAttachedRef.current = true;
        instance.on("server-ready", (_port: number, url: string) => {
          serverReadyFired = true;
          setReadyUrl(url);
          setCurrentStep(4);
          setIsSetupComplete(true);
          writeLog(`\r\n🌐 Server ready at ${url}\r\n`);
        });
      }

      let hasPackageJson = false;
      let hasNodeModules = false;
      let parsedScripts: Record<string, string> | undefined;

      try {
        const rawPkg = await instance.fs.readFile("package.json", "utf8");
        hasPackageJson = true;
        parsedScripts = (
          JSON.parse(rawPkg) as { scripts?: Record<string, string> }
        ).scripts;
        await instance.fs.readdir("node_modules");
        hasNodeModules = true;
      } catch {
        // Not yet mounted or installed
      }

      if (hasPackageJson && hasNodeModules) {
        const scriptName = pickStartScript(parsedScripts);
        if (!scriptName) {
          throw new Error(
            'No "dev", "start", or "serve" script found in package.json.',
          );
        }

        writeLog(
          `⚡ Reusing mounted project and node_modules (npm run ${scriptName})...\r\n`,
        );
        setCurrentStep(4);

        const proc = await instance.spawn("npm", ["run", scriptName]);
        serverProcessRef.current = proc;

        void proc.output.pipeTo(
          new WritableStream({
            write(data) {
              writeLog(data);
            },
          }),
        );

        const exitCode = await proc.exit;
        if (!serverReadyFired && exitCode !== 0) {
          throw new Error(
            `"npm run ${scriptName}" exited with code ${exitCode}`,
          );
        }
        return;
      }

      // Step 1: Transform template data
      setCurrentStep(1);
      writeLog("🔄   Transforming template data...\r\n");
      const files = transformToWebContainerFormat(templateData);

      // Step 2: Mount files
      setCurrentStep(2);
      writeLog("📁   Mounting files to WebContainer...\r\n");
      await instance.mount(files);
      writeLog("✅   Files mounted\r\n");

      // Read scripts from mounted package.json
      const mountedPkgRaw = await instance.fs.readFile("package.json", "utf8");
      const mountedScripts = (
        JSON.parse(mountedPkgRaw) as { scripts?: Record<string, string> }
      ).scripts;
      const scriptName = pickStartScript(mountedScripts);
      if (!scriptName) {
        throw new Error(
          'No "dev", "start", or "serve" script found in package.json.',
        );
      }

      // Step 3: Install dependencies
      setCurrentStep(3);
      writeLog("📦   Installing dependencies...\r\n");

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
      hasSetupStartedRef.current = false;
    }
  }, [instance, templateData, writeLog]);

  useEffect(() => {
    const justRequestedResetup = forceResetup && !prevForceResetupRef.current;
    prevForceResetupRef.current = forceResetup;

    if (justRequestedResetup) {
      hasSetupStartedRef.current = false;
      setIsSetupComplete(false);
      setReadyUrl("");
      setCurrentStep(0);
      setSetupError(null);
    }
  }, [forceResetup]);

  useEffect(() => {
    if (!instance || !templateData || hasSetupStartedRef.current) return;
    hasSetupStartedRef.current = true;
    void runSetup();
  }, [instance, templateData, runSetup]);

  const handleRestart = () => {
    if (serverProcessRef.current) {
      try {
        serverProcessRef.current.kill();
      } catch {
        // Ignore already-exited process
      }
      serverProcessRef.current = null;
    }
    hasSetupStartedRef.current = false;
    setReadyUrl("");
    setCurrentStep(0);
    setSetupError(null);
    setIsSetupComplete(false);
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

  if (error || setupError) {
    return (
      <div className="flex h-full items-center justify-center p-4">
        <div className="w-full max-w-md space-y-4 rounded-lg border border-red-500/30 bg-red-950/20 p-6 text-red-400">
          <div className="flex items-center gap-2">
            <XCircle className="h-5 w-5 shrink-0" />
            <h3 className="font-semibold">Preview Error</h3>
          </div>
          <p className="text-xs leading-relaxed">{error || setupError}</p>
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
    );
  }

  const steps = [
    { id: 1, label: "Transforming template data" },
    { id: 2, label: "Mounting files" },
    { id: 3, label: "Installing dependencies" },
    { id: 4, label: "Starting development server" },
  ];

  return (
    <div className="flex h-full min-h-0 w-full flex-col bg-background">
      <ResizablePanelGroup
        key={isTerminalExpanded ? "terminal-expanded" : "terminal-normal"}
        orientation="vertical"
        className="h-full min-h-0 w-full"
      >
        <ResizablePanel
          defaultSize={isTerminalExpanded ? 15 : 68}
          minSize={10}
          className="min-h-0"
        >
          <div className="flex h-full min-h-0 flex-col">
            {!previewUrl || !isSetupComplete ? (
              <div className="flex h-full items-center justify-center p-4">
                <div className="w-full max-w-md rounded-lg border bg-card p-5 shadow-sm">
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
                        <div key={step.id} className="flex items-center gap-3">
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
              <iframe
                src={previewUrl}
                className="h-full w-full flex-1 border-0"
                title="WebContainer Preview"
              />
            )}
          </div>
        </ResizablePanel>

        <ResizableHandle withHandle />

        <ResizablePanel
          defaultSize={isTerminalExpanded ? 85 : 32}
          minSize={15}
          className="min-h-0"
        >
          <div className="relative flex h-full min-h-0 flex-col border-t border-border">
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => setIsTerminalExpanded((prev) => !prev)}
              title={
                isTerminalExpanded ? "Restore terminal size" : "Expand terminal"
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
