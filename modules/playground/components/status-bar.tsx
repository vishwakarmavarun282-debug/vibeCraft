"use client";

import React, { useMemo } from "react";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  GitBranch,
  Wifi,
  WifiOff,
  AlertTriangle,
  CheckCircle,
  Zap,
} from "lucide-react";
import { cn } from "@/lib/utils";

export interface StatusBarProps {
  isConnected: boolean;
  hasUnsavedChanges: boolean;
  activeFile?: string;
  branchName?: string;
  lineNumber?: number;
  columnNumber?: number;
  language?: string;
  encoding?: string;
  autoSaveEnabled?: boolean;
  lastSaved?: Date | string | number | null;
  className?: string;
}

function formatSavedTime(lastSaved?: Date | string | number | null): string | null {
  if (!lastSaved) return null;
  const parsed = lastSaved instanceof Date ? lastSaved : new Date(lastSaved);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

export const StatusBar: React.FC<StatusBarProps> = ({
  isConnected,
  hasUnsavedChanges,
  activeFile,
  branchName = "main",
  lineNumber = 1,
  columnNumber = 1,
  language = "plaintext",
  encoding = "UTF-8",
  autoSaveEnabled = true,
  lastSaved,
  className,
}) => {
  const formattedLastSaved = useMemo(
    () => formatSavedTime(lastSaved),
    [lastSaved],
  );

  const safeLine = Math.max(1, Math.floor(lineNumber));
  const safeColumn = Math.max(1, Math.floor(columnNumber));
  const normalizedLanguage = (language || "plaintext").trim().toUpperCase();

  return (
    <footer
      aria-label="Editor status bar"
      className={cn(
        "flex h-7 w-full shrink-0 items-center justify-between gap-3 border-t border-border/70 bg-muted/40 px-3 text-xs text-muted-foreground select-none overflow-hidden",
        className,
      )}
    >
      {/* Left: Connection, branch, save state */}
      <div className="flex min-w-0 items-center gap-2.5 overflow-x-auto no-scrollbar">
        <div className="flex shrink-0 items-center gap-1.5 whitespace-nowrap">
          {isConnected ? (
            <Wifi className="h-3.5 w-3.5 text-emerald-400" />
          ) : (
            <WifiOff className="h-3.5 w-3.5 text-rose-400" />
          )}
          <span
            className={cn(
              "font-medium",
              isConnected ? "text-emerald-400" : "text-rose-400",
            )}
          >
            {isConnected ? "Connected" : "Offline"}
          </span>
        </div>

        <Separator orientation="vertical" className="h-3.5 shrink-0" />

        <div className="flex shrink-0 items-center gap-1.5 whitespace-nowrap text-foreground/80">
          <GitBranch className="h-3.5 w-3.5 text-muted-foreground" />
          <span>{branchName || "main"}</span>
        </div>

        {hasUnsavedChanges && (
          <>
            <Separator orientation="vertical" className="h-3.5 shrink-0" />
            <div className="flex shrink-0 items-center gap-1.5 whitespace-nowrap text-amber-400 font-medium">
              <AlertTriangle className="h-3.5 w-3.5" />
              <span>Unsaved</span>
            </div>
          </>
        )}

        {autoSaveEnabled && (
          <>
            <Separator orientation="vertical" className="h-3.5 shrink-0" />
            <div className="hidden sm:flex shrink-0 items-center gap-1 whitespace-nowrap text-sky-400">
              <Zap className="h-3 w-3" />
              <span>Auto-save</span>
            </div>
          </>
        )}

        {formattedLastSaved && (
          <>
            <Separator orientation="vertical" className="h-3.5 shrink-0" />
            <div className="hidden md:flex shrink-0 items-center gap-1 whitespace-nowrap text-emerald-400/90">
              <CheckCircle className="h-3 w-3" />
              <span>Saved {formattedLastSaved}</span>
            </div>
          </>
        )}
      </div>

      {/* Right: Active file, cursor position, language, encoding */}
      <div className="flex min-w-0 shrink items-center gap-2.5">
        {activeFile && (
          <>
            <span
              title={activeFile}
              className="max-w-36 sm:max-w-52 truncate font-medium text-foreground/90"
            >
              {activeFile}
            </span>
            <Separator orientation="vertical" className="h-3.5 shrink-0" />
          </>
        )}

        <span className="whitespace-nowrap tabular-nums text-foreground/80">
          Ln {safeLine}, Col {safeColumn}
        </span>

        <Separator orientation="vertical" className="h-3.5 shrink-0" />

        <Badge
          variant="secondary"
          className="h-5 px-2 text-[11px] font-semibold tracking-wide shrink-0 whitespace-nowrap"
        >
          {normalizedLanguage}
        </Badge>

        <Separator
          orientation="vertical"
          className="hidden sm:block h-3.5 shrink-0"
        />

        <span className="hidden sm:inline whitespace-nowrap text-muted-foreground">
          {encoding}
        </span>
      </div>
    </footer>
  );
};

export default StatusBar;