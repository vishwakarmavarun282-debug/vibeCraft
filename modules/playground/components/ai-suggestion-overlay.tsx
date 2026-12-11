"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Sparkles,
  Check,
  X,
  Loader2,
  Code2,
  Braces,
  Variable,
  MapPin,
  Copy,
  Maximize2,
  Minimize2,
  Zap,
} from "lucide-react";
import { cn } from "@/lib/utils";

export interface SuggestionPosition {
  line: number;
  column: number;
}

export interface AISuggestionOverlayProps {
  suggestion: string | null;
  isLoading: boolean;
  suggestionType?: string;
  suggestionPosition?: SuggestionPosition | null;
  onAccept: () => void;
  onReject: () => void;
  className?: string;
  mode?: "overlay" | "inline";
}

function getTypeMeta(type?: string): {
  label: string;
  badgeClass: string;
  icon: React.ReactNode;
} {
  const normalized = (type || "suggestion").trim().toLowerCase();

  switch (normalized) {
    case "completion":
      return {
        label: "Completion",
        badgeClass: "border-sky-400/30 bg-sky-500/15 text-sky-300",
        icon: <Code2 className="h-3 w-3 shrink-0" />,
      };
    case "function":
      return {
        label: "Function",
        badgeClass: "border-purple-400/30 bg-purple-500/15 text-purple-300",
        icon: <Braces className="h-3 w-3 shrink-0" />,
      };
    case "variable":
      return {
        label: "Variable",
        badgeClass: "border-emerald-400/30 bg-emerald-500/15 text-emerald-300",
        icon: <Variable className="h-3 w-3 shrink-0" />,
      };
    default:
      return {
        label: type?.trim() || "Suggestion",
        badgeClass: "border-amber-400/30 bg-amber-400/15 text-amber-200",
        icon: <Sparkles className="h-3 w-3 shrink-0" />,
      };
  }
}

interface SuggestionContentProps {
  suggestion: string;
  suggestionType: string;
  suggestionPosition: SuggestionPosition | null;
  onAccept: () => void;
  onReject: () => void;
}

const SuggestionContent: React.FC<SuggestionContentProps> = ({
  suggestion,
  suggestionType,
  suggestionPosition,
  onAccept,
  onReject,
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const handleCopy = useCallback(async () => {
    if (typeof navigator === "undefined" || !navigator.clipboard) {
      return;
    }

    try {
      await navigator.clipboard.writeText(suggestion);
      setCopied(true);
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = setTimeout(() => {
        setCopied(false);
      }, 1800);
    } catch {
      // Clipboard permission may be unavailable in restricted contexts
    }
  }, [suggestion]);

  const typeMeta = getTypeMeta(suggestionType);
  const hasLongCode = suggestion.split("\n").length > 4;

  return (
    <div className="flex flex-col gap-3.5 p-4">
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-amber-300" />
              <span>AI Suggestion</span>
            </span>
            <Badge
              variant="secondary"
              className={cn(
                "h-5 gap-1 whitespace-nowrap px-2 text-[11px] font-medium",
                typeMeta.badgeClass,
              )}
            >
              {typeMeta.icon}
              <span>{typeMeta.label}</span>
            </Badge>
          </div>

          {suggestionPosition && (
            <p className="flex items-center gap-1 text-[11px] tabular-nums text-muted-foreground">
              <MapPin className="h-3 w-3 shrink-0" />
              <span>
                Ln {suggestionPosition.line}, Col {suggestionPosition.column}
              </span>
            </p>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {hasLongCode && (
            <Button
              type="button"
              size="icon"
              variant="ghost"
              onClick={() => setIsExpanded((prev) => !prev)}
              aria-label={isExpanded ? "Collapse code preview" : "Expand code preview"}
              title={isExpanded ? "Collapse preview" : "Expand preview"}
              className="h-7 w-7 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
            >
              {isExpanded ? (
                <Minimize2 className="h-3.5 w-3.5" />
              ) : (
                <Maximize2 className="h-3.5 w-3.5" />
              )}
            </Button>
          )}

          <Button
            type="button"
            size="icon"
            variant="ghost"
            onClick={handleCopy}
            aria-label="Copy suggestion"
            title={copied ? "Copied!" : "Copy suggestion"}
            className="h-7 w-7 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-emerald-400" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
          </Button>
        </div>
      </div>

      {/* Code preview */}
      <div className="overflow-hidden rounded-lg border border-zinc-800 bg-zinc-900/90">
        <pre
          className={cn(
            "overflow-x-auto p-3 font-mono text-xs leading-relaxed text-zinc-100 transition-all duration-200",
            isExpanded ? "max-h-64 overflow-y-auto" : "max-h-32 overflow-y-auto",
          )}
        >
          <code>{suggestion}</code>
        </pre>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-2">
        <Button
          type="button"
          size="sm"
          onClick={onAccept}
          className="h-8 flex-1 gap-1.5 bg-amber-400 text-xs font-semibold text-zinc-950 hover:bg-amber-300"
        >
          <Check className="h-3.5 w-3.5 shrink-0" />
          <span>Accept</span>
          <kbd className="ml-1 rounded bg-zinc-950/15 px-1.5 py-0.5 font-sans text-[10px] font-medium">
            Tab
          </kbd>
        </Button>

        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={onReject}
          className="h-8 flex-1 gap-1.5 border-zinc-700 bg-zinc-900/60 text-xs font-medium text-zinc-200 hover:bg-zinc-800 hover:text-zinc-50"
        >
          <X className="h-3.5 w-3.5 shrink-0" />
          <span>Reject</span>
          <kbd className="ml-1 rounded bg-zinc-800 px-1.5 py-0.5 font-sans text-[10px] text-zinc-400">
            Esc
          </kbd>
        </Button>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between border-t border-zinc-800/80 pt-2.5 text-[11px] text-muted-foreground">
        <span className="inline-flex items-center gap-1">
          <Zap className="h-3 w-3 text-amber-300/80" />
          <span>AI Inline Assistant</span>
        </span>
        {copied && (
          <span className="font-medium text-emerald-400">Copied to clipboard</span>
        )}
      </div>
    </div>
  );
};

export const AISuggestionOverlay: React.FC<AISuggestionOverlayProps> = ({
  suggestion,
  isLoading,
  suggestionType = "completion",
  suggestionPosition = null,
  onAccept,
  onReject,
  className,
  mode = "overlay",
}) => {
  if (mode === "inline" || (!suggestion && !isLoading)) {
    return null;
  }

  const typeMeta = getTypeMeta(suggestionType);

  return (
    <aside
      aria-label="AI code suggestion"
      className={cn(
        "pointer-events-auto absolute right-4 top-4 z-40 w-80 rounded-xl border border-border/80 bg-zinc-950/95 text-zinc-100 shadow-2xl backdrop-blur-md transition-all duration-200 sm:w-96",
        className,
      )}
    >
      {isLoading ? (
        <div className="flex items-center gap-3 p-4">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-amber-400/30 bg-amber-400/10 text-amber-300">
            <Loader2 className="h-4 w-4 animate-spin" />
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-foreground">
                Generating Suggestion
              </span>
              <Badge
                variant="secondary"
                className={cn(
                  "h-5 gap-1 px-2 text-[11px] font-medium",
                  typeMeta.badgeClass,
                )}
              >
                {typeMeta.icon}
                <span>{typeMeta.label}</span>
              </Badge>
            </div>
            <p className="truncate text-xs text-muted-foreground">
              Analyzing editor context...
            </p>
          </div>
        </div>
      ) : (
        suggestion && (
          <SuggestionContent
            key={suggestion}
            suggestion={suggestion}
            suggestionType={suggestionType}
            suggestionPosition={suggestionPosition}
            onAccept={onAccept}
            onReject={onReject}
          />
        )
      )}
    </aside>
  );
};

export default AISuggestionOverlay;