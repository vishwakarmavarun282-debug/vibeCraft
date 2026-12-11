"use client";

import React, { useState, useMemo, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Eye,
  Copy,
  Check,
  Download,
  Search,
  X,
  ChevronDown,
  ChevronRight,
  FileText,
  ImageIcon,
  Video,
  Music,
  Archive,
  Code2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  TooltipProvider,
} from "@/components/ui/tooltip";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Input } from "@/components/ui/input";
import { EnhancedCodeBlock } from "./ai-chat-code-blocks";

export interface FileAttachment {
  id: string;
  name: string;
  content: string;
  language: string;
  size: number;
  type: "code" | "text" | "image" | "video" | "audio" | "archive";
  preview?: string;
  mimeType?: string;
}

interface EnhancedFilePreviewProps {
  file: FileAttachment;
  onRemove: () => void;
  compact?: boolean;
  onExpand?: () => void;
  onInsert?: (code: string) => void;
  searchable?: boolean;
}

const IMAGE_EXTS = new Set(["png", "jpg", "jpeg", "gif", "svg", "webp"]);
const VIDEO_EXTS = new Set(["mp4", "avi", "mov", "wmv", "flv", "webm"]);
const AUDIO_EXTS = new Set(["mp3", "wav", "flac", "aac", "ogg"]);
const ARCHIVE_EXTS = new Set(["zip", "rar", "7z", "tar", "gz"]);
const CODE_EXTS = new Set([
  "js",
  "ts",
  "jsx",
  "tsx",
  "py",
  "java",
  "cpp",
  "c",
  "go",
  "rs",
  "html",
  "css",
  "json",
]);

function getFileIcon(type: FileAttachment["type"], name: string) {
  const ext = name.split(".").pop()?.toLowerCase() || "";

  if (type === "image" || IMAGE_EXTS.has(ext)) {
    return <ImageIcon className="h-4 w-4 text-blue-400 shrink-0" />;
  }
  if (type === "video" || VIDEO_EXTS.has(ext)) {
    return <Video className="h-4 w-4 text-purple-400 shrink-0" />;
  }
  if (type === "audio" || AUDIO_EXTS.has(ext)) {
    return <Music className="h-4 w-4 text-green-400 shrink-0" />;
  }
  if (type === "archive" || ARCHIVE_EXTS.has(ext)) {
    return <Archive className="h-4 w-4 text-orange-400 shrink-0" />;
  }
  if (type === "code" || CODE_EXTS.has(ext)) {
    return <Code2 className="h-4 w-4 text-emerald-400 shrink-0" />;
  }
  return <FileText className="h-4 w-4 text-zinc-400 shrink-0" />;
}

function getFileTypeColor(type: FileAttachment["type"]) {
  switch (type) {
    case "code":
      return "bg-emerald-500/10 text-emerald-400 border-emerald-500/20";
    case "image":
      return "bg-blue-500/10 text-blue-400 border-blue-500/20";
    case "video":
      return "bg-purple-500/10 text-purple-400 border-purple-500/20";
    case "audio":
      return "bg-green-500/10 text-green-400 border-green-500/20";
    case "archive":
      return "bg-orange-500/10 text-orange-400 border-orange-500/20";
    default:
      return "bg-zinc-500/10 text-zinc-400 border-zinc-500/20";
  }
}

function formatFileSize(bytes: number): string {
  if (!bytes || bytes <= 0) return "0 Bytes";
  const units = ["Bytes", "KB", "MB", "GB"];
  let value = bytes;
  let idx = 0;
  while (value >= 1024 && idx < units.length - 1) {
    value /= 1024;
    idx += 1;
  }
  return `${value.toFixed(idx === 0 ? 0 : 2)} ${units[idx]}`;
}

export const EnhancedFilePreview: React.FC<EnhancedFilePreviewProps> = ({
  file,
  onRemove,
  compact = false,
  onExpand,
  onInsert,
  searchable = true,
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [showSearch, setShowSearch] = useState(false);
  const [copied, setCopied] = useState(false);
  const copyTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimeoutRef.current) {
        clearTimeout(copyTimeoutRef.current);
      }
    };
  }, []);

  const allLines = useMemo(() => file.content.split("\n"), [file.content]);

  const matchingLines = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    if (!query) return allLines;
    return allLines.filter((line) => line.toLowerCase().includes(query));
  }, [allLines, searchTerm]);

  const displayedContent = useMemo(() => {
    return searchTerm.trim() ? matchingLines.join("\n") : file.content;
  }, [matchingLines, file.content, searchTerm]);

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(file.content);
      setCopied(true);
      if (copyTimeoutRef.current) {
        clearTimeout(copyTimeoutRef.current);
      }
      copyTimeoutRef.current = setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Failed to copy file content:", err);
    }
  };

  const downloadFile = () => {
    const blob = new Blob([file.content], {
      type: file.mimeType || "text/plain;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = file.name;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
  };

  if (compact) {
    return (
      <div className="flex items-center gap-2 bg-zinc-800/50 rounded-lg p-2 border border-zinc-700/50 group hover:bg-zinc-800/70 transition-colors">
        {getFileIcon(file.type, file.name)}
        <div className="flex-1 min-w-0">
          <div className="text-sm font-medium text-zinc-200 truncate">
            {file.name}
          </div>
          <div className="flex items-center gap-2 text-xs text-zinc-500">
            <Badge
              variant="outline"
              className={cn("text-xs", getFileTypeColor(file.type))}
            >
              {file.language}
            </Badge>
            <span>{formatFileSize(file.size)}</span>
          </div>
        </div>
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          {onExpand && (
            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={onExpand}
                    className="h-6 w-6 p-0 text-zinc-400 hover:text-zinc-200"
                  >
                    <Eye className="h-3 w-3" />
                  </Button>
                }
              />
              <TooltipContent>View file</TooltipContent>
            </Tooltip>
          )}
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={copyToClipboard}
                  className="h-6 w-6 p-0 text-zinc-400 hover:text-zinc-200"
                >
                  {copied ? (
                    <Check className="h-3 w-3 text-green-400" />
                  ) : (
                    <Copy className="h-3 w-3" />
                  )}
                </Button>
              }
            />
            <TooltipContent>
              {copied ? "Copied!" : "Copy content"}
            </TooltipContent>
          </Tooltip>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onRemove}
            className="h-6 w-6 p-0 text-zinc-400 hover:text-red-400"
          >
            <X className="h-3 w-3" />
          </Button>
        </div>
      </div>
    );
  }

  return (
    <TooltipProvider delay={150}>
      <Collapsible open={isExpanded} onOpenChange={setIsExpanded}>
        <div className="border border-zinc-700/50 rounded-lg overflow-hidden bg-zinc-900/50">
          <CollapsibleTrigger
            render={
              <div className="flex items-center justify-between p-3 bg-zinc-800/50 hover:bg-zinc-800/70 cursor-pointer transition-colors w-full text-left">
                <div className="flex items-center gap-3 min-w-0">
                  {getFileIcon(file.type, file.name)}
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-zinc-200 truncate">
                      {file.name}
                    </div>
                    <div className="flex items-center gap-2 text-xs text-zinc-500 flex-wrap">
                      <Badge
                        variant="outline"
                        className={cn("text-xs", getFileTypeColor(file.type))}
                      >
                        {file.language}
                      </Badge>
                      <span>{formatFileSize(file.size)}</span>
                      {allLines.length > 1 && (
                        <span>{allLines.length} lines</span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  {isExpanded && searchable && file.type === "code" && (
                    <Tooltip>
                      <TooltipTrigger
                        render={
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              setShowSearch((prev) => !prev);
                            }}
                            className="h-7 w-7 p-0 text-zinc-400 hover:text-zinc-200"
                          >
                            <Search className="h-3 w-3" />
                          </Button>
                        }
                      />
                      <TooltipContent>Search in file</TooltipContent>
                    </Tooltip>
                  )}
                  {isExpanded ? (
                    <ChevronDown className="h-4 w-4 text-zinc-400" />
                  ) : (
                    <ChevronRight className="h-4 w-4 text-zinc-400" />
                  )}
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      onRemove();
                    }}
                    className="h-7 w-7 p-0 text-zinc-400 hover:text-red-400"
                  >
                    <X className="h-3 w-3" />
                  </Button>
                </div>
              </div>
            }
          />

          <CollapsibleContent>
            {showSearch && (
              <div className="p-3 border-b border-zinc-700/50 bg-zinc-800/30">
                <Input
                  placeholder="Search in file..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="h-8 bg-zinc-900/50 border-zinc-700/50"
                />
              </div>
            )}

            <div className="border-t border-zinc-700/50">
              {file.type === "code" ? (
                <EnhancedCodeBlock
                  className={`language-${file.language}`}
                  onInsert={onInsert}
                  fileName={file.name}
                  showLineNumbers={true}
                >
                  {displayedContent}
                </EnhancedCodeBlock>
              ) : file.type === "image" ? (
                <div className="p-4 text-center">
                  {file.preview ? (
                    <img
                      src={file.preview}
                      alt={file.name}
                      className="max-h-64 mx-auto rounded border border-zinc-700/50 object-contain"
                    />
                  ) : (
                    <div className="bg-zinc-800 rounded p-4">
                      <ImageIcon className="h-16 w-16 text-zinc-500 mx-auto" />
                      <p className="text-xs text-zinc-500 mt-2">
                        Image preview not available
                      </p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="p-4">
                  <pre className="text-sm text-zinc-300 whitespace-pre-wrap font-mono bg-zinc-900/50 p-3 rounded border border-zinc-700/50 max-h-60 overflow-auto">
                    {displayedContent}
                  </pre>
                </div>
              )}
            </div>

            {/* File actions */}
            <div className="p-3 border-t border-zinc-700/50 bg-zinc-800/30 flex items-center justify-between gap-2 flex-wrap">
              <div className="text-xs text-zinc-500">
                {searchTerm.trim()
                  ? `Found ${matchingLines.length} matching line(s)`
                  : null}
              </div>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={copyToClipboard}
                  className="h-7 px-2 text-xs"
                >
                  {copied ? (
                    <Check className="h-3 w-3 mr-1 text-green-400" />
                  ) : (
                    <Copy className="h-3 w-3 mr-1" />
                  )}
                  {copied ? "Copied" : "Copy"}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={downloadFile}
                  className="h-7 px-2 text-xs"
                >
                  <Download className="h-3 w-3 mr-1" />
                  Download
                </Button>
                {file.type === "code" && onInsert && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => onInsert(file.content)}
                    className="h-7 px-2 text-xs text-blue-400 hover:text-blue-300"
                  >
                    Insert
                  </Button>
                )}
              </div>
            </div>
          </CollapsibleContent>
        </div>
      </Collapsible>
    </TooltipProvider>
  );
};
