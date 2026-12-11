"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Loader2, Sparkles, Wand2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { OpenFile } from "../types";

export interface AISettingsDropdownProps {
  activeFile: OpenFile | null;
  isAISuggestionsEnabled: boolean;
  isCodeCompletionAllFilesEnabled: boolean;
  isCodeCompletionTSXEnabled: boolean;
  isNextEditSuggestionsEnabled: boolean;
  onToggleAISuggestions: (value: boolean) => void;
  onToggleCodeCompletionAllFiles: (value: boolean) => void;
  onToggleCodeCompletionTSX: (value: boolean) => void;
  onToggleNextEditSuggestions: (value: boolean) => void;
  onTriggerAISuggestion: (type: string) => void;
  suggestionLoading: boolean;
  className?: string;
}

export const AISettingsDropdown: React.FC<AISettingsDropdownProps> = ({
  activeFile,
  isAISuggestionsEnabled,
  isCodeCompletionAllFilesEnabled,
  isCodeCompletionTSXEnabled,
  isNextEditSuggestionsEnabled,
  onToggleAISuggestions,
  onToggleCodeCompletionAllFiles,
  onToggleCodeCompletionTSX,
  onToggleNextEditSuggestions,
  onTriggerAISuggestion,
  suggestionLoading,
  className,
}) => {
  const canTriggerSuggestion =
    isAISuggestionsEnabled && Boolean(activeFile) && !suggestionLoading;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="AI suggestion settings"
            className={cn(
              "h-8 w-8 shrink-0 transition-colors",
              isAISuggestionsEnabled &&
                "border-amber-400/40 bg-amber-400/10 text-amber-200 hover:bg-amber-400/15",
              className,
            )}
          >
            <Sparkles
              className={cn(
                "h-4 w-4 transition-colors",
                isAISuggestionsEnabled
                  ? "text-amber-300"
                  : "text-muted-foreground",
              )}
            />
          </Button>
        }
      />

      <DropdownMenuContent
        align="end"
        sideOffset={8}
        className="w-72 rounded-xl border border-border bg-popover p-1.5 text-popover-foreground shadow-xl"
      >
        <DropdownMenuLabel className="px-2.5 py-1.5 text-xs font-semibold tracking-tight text-muted-foreground">
          AI Suggestion Settings
        </DropdownMenuLabel>

        <DropdownMenuSeparator className="my-1" />

        <DropdownMenuGroup className="space-y-0.5">
          <DropdownMenuCheckboxItem
            checked={isAISuggestionsEnabled}
            onCheckedChange={(checked) =>
              onToggleAISuggestions(Boolean(checked))
            }
            className="cursor-pointer rounded-lg px-2.5 py-2 text-xs font-medium whitespace-nowrap"
          >
            Enable AI Suggestions
          </DropdownMenuCheckboxItem>

          <DropdownMenuCheckboxItem
            checked={isCodeCompletionAllFilesEnabled}
            onCheckedChange={(checked) =>
              onToggleCodeCompletionAllFiles(Boolean(checked))
            }
            disabled={!isAISuggestionsEnabled}
            className="cursor-pointer rounded-lg px-2.5 py-2 text-xs font-medium whitespace-nowrap"
          >
            Code Completion (All Files)
          </DropdownMenuCheckboxItem>

          <DropdownMenuCheckboxItem
            checked={isCodeCompletionTSXEnabled}
            onCheckedChange={(checked) =>
              onToggleCodeCompletionTSX(Boolean(checked))
            }
            disabled={!isAISuggestionsEnabled}
            className="cursor-pointer rounded-lg px-2.5 py-2 text-xs font-medium whitespace-nowrap"
          >
            Code Completion (TSX)
          </DropdownMenuCheckboxItem>

          <DropdownMenuCheckboxItem
            checked={isNextEditSuggestionsEnabled}
            onCheckedChange={(checked) =>
              onToggleNextEditSuggestions(Boolean(checked))
            }
            disabled={!isAISuggestionsEnabled}
            className="cursor-pointer rounded-lg px-2.5 py-2 text-xs font-medium whitespace-nowrap"
          >
            Next Edit Suggestions
          </DropdownMenuCheckboxItem>
        </DropdownMenuGroup>

        <DropdownMenuSeparator className="my-1.5" />

        <DropdownMenuItem
          onClick={() => onTriggerAISuggestion("completion")}
          disabled={!canTriggerSuggestion}
          className="flex cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-xs font-medium whitespace-nowrap"
        >
          <span className="flex items-center gap-2">
            <Wand2 className="h-3.5 w-3.5 text-amber-300 shrink-0" />
            <span>Trigger Suggestion</span>
          </span>
          {suggestionLoading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground shrink-0" />
          ) : (
            <kbd className="rounded bg-muted px-1.5 py-0.5 font-sans text-[10px] text-muted-foreground">
              Ctrl+Space
            </kbd>
          )}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export default AISettingsDropdown;