"use client";

import React, { useCallback, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Search,
  Replace,
  CaseSensitive,
  Regex,
  WholeWord,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { cn } from "@/lib/utils";

export interface SearchOptions {
  matchCase: boolean;
  wholeWord: boolean;
  useRegex: boolean;
}

export interface SearchReplaceDialogProps {
  isOpen: boolean;
  onClose: () => void;
  defaultTab?: "search" | "replace";
  initialQuery?: string;
  onSearch: (
    query: string,
    options: SearchOptions,
    direction?: "next" | "previous",
  ) => void;
  onReplace: (
    searchQuery: string,
    replaceQuery: string,
    options: SearchOptions,
  ) => void;
  onReplaceAll: (
    searchQuery: string,
    replaceQuery: string,
    options: SearchOptions,
  ) => void;
}

const DEFAULT_OPTIONS: SearchOptions = {
  matchCase: false,
  wholeWord: false,
  useRegex: false,
};

interface OptionToggleProps {
  id: string;
  label: string;
  active: boolean;
  onToggle: () => void;
  icon: React.ReactNode;
}

const OptionToggle: React.FC<OptionToggleProps> = ({
  id,
  label,
  active,
  onToggle,
  icon,
}) => (
  <button
    type="button"
    id={id}
    aria-pressed={active}
    onClick={onToggle}
    className={cn(
      "inline-flex h-8 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md border px-2.5 text-xs font-medium transition-colors",
      active
        ? "border-amber-400/50 bg-amber-400/15 text-amber-200"
        : "border-border/80 bg-muted/30 text-muted-foreground hover:bg-muted/60 hover:text-foreground",
    )}
  >
    <span className="shrink-0">{icon}</span>
    <span>{label}</span>
  </button>
);

interface SearchReplaceBodyProps {
  defaultTab: "search" | "replace";
  initialQuery: string;
  onSearch: (
    query: string,
    options: SearchOptions,
    direction?: "next" | "previous",
  ) => void;
  onReplace: (
    searchQuery: string,
    replaceQuery: string,
    options: SearchOptions,
  ) => void;
  onReplaceAll: (
    searchQuery: string,
    replaceQuery: string,
    options: SearchOptions,
  ) => void;
}

const SearchReplaceBody: React.FC<SearchReplaceBodyProps> = ({
  defaultTab,
  initialQuery,
  onSearch,
  onReplace,
  onReplaceAll,
}) => {
  const [activeTab, setActiveTab] = useState<"search" | "replace">(defaultTab);
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [replaceQuery, setReplaceQuery] = useState("");
  const [options, setOptions] = useState<SearchOptions>(DEFAULT_OPTIONS);

  const toggleOption = useCallback((key: keyof SearchOptions) => {
    setOptions((prev) => ({ ...prev, [key]: !prev[key] }));
  }, []);

  const handleSearch = useCallback(
    (direction: "next" | "previous" = "next") => {
      const trimmed = searchQuery.trim();
      if (!trimmed) return;
      onSearch(trimmed, options, direction);
    },
    [searchQuery, options, onSearch],
  );

  const handleReplace = useCallback(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed) return;
    onReplace(trimmed, replaceQuery, options);
  }, [searchQuery, replaceQuery, options, onReplace]);

  const handleReplaceAll = useCallback(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed) return;
    onReplaceAll(trimmed, replaceQuery, options);
  }, [searchQuery, replaceQuery, options, onReplaceAll]);

  const hasQuery = searchQuery.trim().length > 0;

  const renderOptionsRow = (prefix: string) => (
    <div className="space-y-1.5">
      <span className="block text-xs font-medium text-muted-foreground">
        Options
      </span>
      <div className="flex flex-wrap items-center gap-2">
        <OptionToggle
          id={`${prefix}-match-case`}
          label="Match Case"
          active={options.matchCase}
          onToggle={() => toggleOption("matchCase")}
          icon={<CaseSensitive className="h-3.5 w-3.5" />}
        />
        <OptionToggle
          id={`${prefix}-whole-word`}
          label="Whole Word"
          active={options.wholeWord}
          onToggle={() => toggleOption("wholeWord")}
          icon={<WholeWord className="h-3.5 w-3.5" />}
        />
        <OptionToggle
          id={`${prefix}-use-regex`}
          label="Regex"
          active={options.useRegex}
          onToggle={() => toggleOption("useRegex")}
          icon={<Regex className="h-3.5 w-3.5" />}
        />
      </div>
    </div>
  );

  return (
    <Tabs
      value={activeTab}
      onValueChange={(value) => setActiveTab(value as "search" | "replace")}
      className="w-full space-y-4"
    >
      <TabsList className="grid h-9 w-full grid-cols-2 rounded-lg p-1">
        <TabsTrigger value="search" className="text-xs font-medium">
          Find
        </TabsTrigger>
        <TabsTrigger value="replace" className="text-xs font-medium">
          Replace
        </TabsTrigger>
      </TabsList>

      <TabsContent value="search" className="mt-0 space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="search-input" className="text-xs font-medium">
            Search query
          </Label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="search-input"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Enter text or pattern..."
              className="h-9 pl-9 text-sm"
              autoFocus
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleSearch(e.shiftKey ? "previous" : "next");
                }
              }}
            />
          </div>
        </div>

        {renderOptionsRow("search")}

        <div className="flex items-center gap-2 pt-1">
          <Button
            type="button"
            onClick={() => handleSearch("next")}
            disabled={!hasQuery}
            className="h-9 flex-1 gap-2 text-xs font-medium"
          >
            <Search className="h-3.5 w-3.5" />
            <span>Find Next</span>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            disabled={!hasQuery}
            onClick={() => handleSearch("previous")}
            aria-label="Find previous match"
            title="Previous match (Shift + Enter)"
            className="h-9 w-9 shrink-0"
          >
            <ChevronUp className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            disabled={!hasQuery}
            onClick={() => handleSearch("next")}
            aria-label="Find next match"
            title="Next match (Enter)"
            className="h-9 w-9 shrink-0"
          >
            <ChevronDown className="h-4 w-4" />
          </Button>
        </div>
      </TabsContent>

      <TabsContent value="replace" className="mt-0 space-y-4">
        <div className="space-y-1.5">
          <Label
            htmlFor="search-input-replace"
            className="text-xs font-medium"
          >
            Search query
          </Label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="search-input-replace"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Enter text or pattern..."
              className="h-9 pl-9 text-sm"
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleSearch("next");
                }
              }}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="replace-input" className="text-xs font-medium">
            Replace with
          </Label>
          <div className="relative">
            <Replace className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="replace-input"
              value={replaceQuery}
              onChange={(e) => setReplaceQuery(e.target.value)}
              placeholder="Replacement text (optional)..."
              className="h-9 pl-9 text-sm"
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleReplace();
                }
              }}
            />
          </div>
        </div>

        {renderOptionsRow("replace")}

        <div className="flex items-center gap-2 pt-1">
          <Button
            type="button"
            variant="outline"
            onClick={handleReplace}
            disabled={!hasQuery}
            className="h-9 flex-1 text-xs font-medium"
          >
            Replace
          </Button>
          <Button
            type="button"
            onClick={handleReplaceAll}
            disabled={!hasQuery}
            className="h-9 flex-1 text-xs font-medium"
          >
            Replace All
          </Button>
        </div>
      </TabsContent>
    </Tabs>
  );
};

export const SearchReplaceDialog: React.FC<SearchReplaceDialogProps> = ({
  isOpen,
  onClose,
  defaultTab = "search",
  initialQuery = "",
  onSearch,
  onReplace,
  onReplaceAll,
}) => {
  const handleOpenChange = useCallback(
    (nextOpen: boolean) => {
      if (!nextOpen) {
        onClose();
      }
    },
    [onClose],
  );

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-md gap-4 p-5 sm:rounded-xl">
        <DialogHeader className="space-y-1 text-left">
          <DialogTitle className="text-base font-semibold">
            Find & Replace
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Search across your active editor content or replace matches.
          </DialogDescription>
        </DialogHeader>

        {isOpen && (
          <SearchReplaceBody
            key={`${defaultTab}-${initialQuery}`}
            defaultTab={defaultTab}
            initialQuery={initialQuery}
            onSearch={onSearch}
            onReplace={onReplace}
            onReplaceAll={onReplaceAll}
          />
        )}
      </DialogContent>
    </Dialog>
  );
};

export default SearchReplaceDialog;