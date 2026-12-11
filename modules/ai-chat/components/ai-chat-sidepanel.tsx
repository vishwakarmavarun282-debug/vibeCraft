"use client";

import type React from "react";
import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  Loader2,
  Send,
  User,
  Copy,
  Check,
  X,
  Paperclip,
  FileText,
  Code,
  Sparkles,
  MessageSquare,
  RefreshCw,
  Plus,
  Minus,
  Settings,
  Zap,
  Brain,
  Terminal,
  Search,
  Filter,
  Download,
  Trash2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import Image from "next/image";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuCheckboxItem,
} from "@/components/ui/dropdown-menu";
import { EnhancedCodeBlock } from "./ai-chat-code-blocks";
import { EnhancedFilePreview } from "./file-preview";
import "katex/dist/katex.min.css";

interface FileAttachment {
  id: string;
  name: string;
  content: string;
  language: string;
  size: number;
  type: "code";
  preview?: string;
  mimeType?: string;
}

interface CodeSuggestion {
  id: string;
  title: string;
  description: string;
  code: string;
  language: string;
  insertPosition?: { line: number; column: number };
  fileName?: string;
  confidence?: number;
  category?: "optimization" | "bug_fix" | "feature" | "refactor" | "security";
}

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  id: string;
  timestamp: string;
  attachments?: FileAttachment[];
  suggestions?: CodeSuggestion[];
  type?: "chat" | "code_review" | "suggestion" | "error_fix" | "optimization";
  tokens?: number;
  model?: string;
}

interface AIChatSidePanelProps {
  isOpen: boolean;
  onClose: () => void;
  onInsertCode?: (
    code: string,
    fileName?: string,
    position?: { line: number; column: number },
  ) => void;
  onRunCode?: (code: string, language: string) => void;
  activeFileName?: string;
  activeFileContent?: string;
  activeFileLanguage?: string;
  cursorPosition?: { line: number; column: number };
  theme?: "dark" | "light";
}

type ChatMode = "chat" | "review" | "fix" | "optimize";

const MAX_CONTEXT_CHARS = 8000;
const STORAGE_KEY_PREFIX = "vibecraft-ai-chat:";

function createId(): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function getStorageKey(activeFileName?: string): string {
  return `${STORAGE_KEY_PREFIX}${activeFileName || "global"}`;
}

function loadSavedMessages(key: string, enabled: boolean): ChatMessage[] {
  if (!enabled || typeof window === "undefined") return [];
  try {
    const saved = window.localStorage.getItem(key);
    if (!saved) return [];
    const parsed: unknown = JSON.parse(saved);
    return Array.isArray(parsed) ? (parsed as ChatMessage[]) : [];
  } catch (err) {
    console.warn("Failed to restore saved chat:", err);
    return [];
  }
}

function isChatMode(value: string): value is ChatMode {
  return (
    value === "chat" ||
    value === "review" ||
    value === "fix" ||
    value === "optimize"
  );
}

const MessageTypeIndicator: React.FC<{
  type?: string;
  model?: string;
  tokens?: number;
}> = ({ type, model, tokens }) => {
  const getTypeConfig = (msgType?: string) => {
    switch (msgType) {
      case "code_review":
        return { icon: Code, color: "text-blue-400", label: "Code Review" };
      case "suggestion":
        return {
          icon: Sparkles,
          color: "text-purple-400",
          label: "Suggestion",
        };
      case "error_fix":
        return { icon: RefreshCw, color: "text-red-400", label: "Error Fix" };
      case "optimization":
        return { icon: Zap, color: "text-yellow-400", label: "Optimization" };
      default:
        return { icon: MessageSquare, color: "text-zinc-400", label: "Chat" };
    }
  };

  const config = getTypeConfig(type);
  const Icon = config.icon;

  return (
    <div className="mb-2 flex items-center justify-between">
      <div className="flex items-center gap-1">
        <Icon className={cn("h-3 w-3", config.color)} />
        <span className={cn("text-xs font-medium", config.color)}>
          {config.label}
        </span>
      </div>
      <div className="flex items-center gap-2 text-xs text-zinc-500">
        {model && <span>{model}</span>}
        {tokens && <span>{tokens} tokens</span>}
      </div>
    </div>
  );
};

const CodeSuggestionCard: React.FC<{
  suggestion: CodeSuggestion;
  onInsert: () => void;
  onCopy: () => void;
  onRun?: (code: string, language: string) => void;
  activeFileName?: string;
}> = ({ suggestion, onInsert, onCopy, onRun, activeFileName }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await onCopy();
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const getCategoryColor = (category?: string) => {
    switch (category) {
      case "optimization":
        return "bg-yellow-500/10 text-yellow-400 border-yellow-500/20";
      case "bug_fix":
        return "bg-red-500/10 text-red-400 border-red-500/20";
      case "feature":
        return "bg-green-500/10 text-green-400 border-green-500/20";
      case "refactor":
        return "bg-blue-500/10 text-blue-400 border-blue-500/20";
      case "security":
        return "bg-purple-500/10 text-purple-400 border-purple-500/20";
      default:
        return "bg-zinc-500/10 text-zinc-400 border-zinc-500/20";
    }
  };

  return (
    <div className="group my-3 overflow-hidden rounded-lg border border-zinc-700/50 bg-zinc-900/30 transition-colors hover:bg-zinc-900/50">
      <div className="bg-zinc-800/30 p-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1">
            <div className="mb-1 flex flex-wrap items-center gap-2">
              <h4 className="text-sm font-medium text-zinc-200">
                {suggestion.title}
              </h4>
              {suggestion.category && (
                <Badge
                  variant="outline"
                  className={cn("text-xs", getCategoryColor(suggestion.category))}
                >
                  {suggestion.category}
                </Badge>
              )}
              {suggestion.confidence && (
                <Badge variant="outline" className="text-xs">
                  {Math.round(suggestion.confidence * 100)}% match
                </Badge>
              )}
            </div>
            <p className="mb-2 text-xs text-zinc-400">
              {suggestion.description}
            </p>
            {suggestion.fileName && (
              <div className="text-xs text-zinc-500">
                Target: {suggestion.fileName}
                {suggestion.insertPosition && (
                  <span className="ml-2">
                    Line {suggestion.insertPosition.line}:
                    {suggestion.insertPosition.column}
                  </span>
                )}
              </div>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => void handleCopy()}
                    className="h-7 px-2 text-zinc-400 hover:text-zinc-200"
                  >
                    {copied ? (
                      <Check className="h-3 w-3" />
                    ) : (
                      <Copy className="h-3 w-3" />
                    )}
                    <span className="ml-1 text-xs">
                      {copied ? "Copied" : "Copy"}
                    </span>
                  </Button>
                }
              />
              <TooltipContent>Copy code to clipboard</TooltipContent>
            </Tooltip>

            {onRun &&
              ["javascript", "python", "bash"].includes(
                suggestion.language,
              ) && (
                <Tooltip>
                  <TooltipTrigger
                    render={
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          onRun(suggestion.code, suggestion.language)
                        }
                        className="h-7 px-2 text-green-400 hover:bg-green-500/10 hover:text-green-300"
                      >
                        <Terminal className="h-3 w-3" />
                        <span className="ml-1 text-xs">Run</span>
                      </Button>
                    }
                  />
                  <TooltipContent>Run code</TooltipContent>
                </Tooltip>
              )}

            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={onInsert}
                    className="h-7 px-2 text-blue-400 hover:bg-blue-500/10 hover:text-blue-300"
                    disabled={!activeFileName}
                  >
                    <Plus className="h-3 w-3" />
                    <span className="ml-1 text-xs">Insert</span>
                  </Button>
                }
              />
              <TooltipContent>
                {activeFileName
                  ? `Insert into ${activeFileName}`
                  : "No active file"}
              </TooltipContent>
            </Tooltip>
          </div>
        </div>
      </div>

      <div className="border-t border-zinc-700/50">
        <EnhancedCodeBlock
          className={`language-${suggestion.language}`}
          onInsert={() => onInsert()}
          onRun={onRun}
          fileName={suggestion.fileName}
        >
          {suggestion.code}
        </EnhancedCodeBlock>
      </div>
    </div>
  );
};

interface AIChatSidePanelInnerProps extends AIChatSidePanelProps {
  storageKey: string;
  initialMessages: ChatMessage[];
}

const AIChatSidePanelInner: React.FC<AIChatSidePanelInnerProps> = ({
  isOpen,
  onClose,
  onInsertCode,
  onRunCode,
  activeFileName,
  activeFileContent,
  activeFileLanguage,
  cursorPosition,
  theme = "dark",
  storageKey,
  initialMessages,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [attachments, setAttachments] = useState<FileAttachment[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const [chatMode, setChatMode] = useState<ChatMode>("chat");
  const [searchTerm, setSearchTerm] = useState("");
  const [filterType, setFilterType] = useState<string>("all");
  const [autoSave, setAutoSave] = useState(true);
  const [pendingPaste, setPendingPaste] = useState<{
    content: string;
    fileName: string;
  } | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!autoSave || typeof window === "undefined") return;
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(messages));
    } catch (err) {
      console.warn("Failed to save chat:", err);
    }
  }, [messages, storageKey, autoSave]);

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, 100);
    return () => clearTimeout(timeoutId);
  }, [messages, isLoading]);

  const detectLanguage = (fileName: string, content: string): string => {
    const ext = fileName.split(".").pop()?.toLowerCase();
    if (ext) {
      const langMap: Record<string, string> = {
        js: "javascript",
        jsx: "jsx",
        ts: "typescript",
        tsx: "tsx",
        py: "python",
        java: "java",
        cpp: "cpp",
        c: "c",
        html: "html",
        css: "css",
        scss: "scss",
        sass: "sass",
        json: "json",
        xml: "xml",
        yaml: "yaml",
        yml: "yaml",
        md: "markdown",
        sql: "sql",
        sh: "bash",
        bash: "bash",
        ps1: "powershell",
        php: "php",
        rb: "ruby",
        go: "go",
        rs: "rust",
        swift: "swift",
        kt: "kotlin",
        dart: "dart",
        r: "r",
        scala: "scala",
        clj: "clojure",
        hs: "haskell",
        elm: "elm",
        vue: "vue",
        svelte: "svelte",
      };
      return langMap[ext] || "text";
    }

    if (content.includes("import React") || content.includes("useState"))
      return "jsx";
    if (content.includes("interface ") || content.includes(": string"))
      return "typescript";
    if (content.includes("def ") && content.includes("import "))
      return "python";
    if (content.includes("package ") && content.includes("public class"))
      return "java";
    if (content.includes("#include") && content.includes("int main"))
      return "cpp";
    if (content.includes("<!DOCTYPE html") || content.includes("<html"))
      return "html";
    if (content.includes("SELECT") && content.includes("FROM")) return "sql";

    return "text";
  };

  const addFileAttachment = (
    fileName: string,
    content: string,
    mimeType?: string,
  ) => {
    const cleanName = fileName.trim() || "snippet.txt";
    const language = detectLanguage(cleanName, content);
    const trimmed = content.trim();
    const newFile: FileAttachment = {
      id: createId(),
      name: cleanName,
      content: trimmed,
      language,
      size: trimmed.length,
      type: "code",
      preview: trimmed.substring(0, 200) + (trimmed.length > 200 ? "..." : ""),
      mimeType,
    };
    setAttachments((prev) => [...prev, newFile]);
  };

  const removeAttachment = (id: string) => {
    setAttachments((prev) => prev.filter((file) => file.id !== id));
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    const pastedText = e.clipboardData.getData("text");

    if (pastedText.length > 50 && pastedText.includes("\n")) {
      const lines = pastedText.split("\n");
      const hasImports = lines.some(
        (line) =>
          line.trim().startsWith("import ") || line.trim().startsWith("from "),
      );
      const hasFunctions = lines.some(
        (line) =>
          line.includes("function ") ||
          line.includes("def ") ||
          line.includes("=>") ||
          line.includes("class ") ||
          line.includes("interface "),
      );
      const hasCodeStructure = lines.some(
        (line) =>
          line.includes("{") ||
          line.includes("}") ||
          line.includes("class ") ||
          line.includes("SELECT") ||
          line.includes("CREATE"),
      );

      if (hasImports || hasFunctions || hasCodeStructure) {
        e.preventDefault();

        let suggestedName = "pasted-code.txt";
        if (hasImports && pastedText.includes("React")) {
          suggestedName =
            pastedText.includes("tsx") || pastedText.includes("interface")
              ? "component.tsx"
              : "component.jsx";
        } else if (
          pastedText.includes("def ") ||
          pastedText.includes("import ")
        ) {
          suggestedName = "script.py";
        } else if (
          pastedText.includes("function ") ||
          pastedText.includes("=>")
        ) {
          suggestedName = pastedText.includes("interface")
            ? "script.ts"
            : "script.js";
        } else if (
          pastedText.includes("SELECT") ||
          pastedText.includes("CREATE")
        ) {
          suggestedName = "query.sql";
        } else if (
          pastedText.includes("<!DOCTYPE") ||
          pastedText.includes("<html")
        ) {
          suggestedName = "page.html";
        } else if (pastedText.includes("public class")) {
          suggestedName = "Main.java";
        }

        setPendingPaste({
          content: pastedText,
          fileName: suggestedName,
        });
      }
    }
  };

  const confirmPendingPaste = () => {
    if (!pendingPaste) return;
    addFileAttachment(pendingPaste.fileName, pendingPaste.content);
    setPendingPaste(null);
  };

  const insertPendingPasteAsText = () => {
    if (!pendingPaste) return;
    setInput((prev) =>
      prev ? `${prev}\n\n${pendingPaste.content}` : pendingPaste.content,
    );
    setPendingPaste(null);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);

    const files = Array.from(e.dataTransfer.files);
    files.forEach((file) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        const content = String(event.target?.result ?? "");
        addFileAttachment(file.name, content, file.type);
      };
      reader.readAsText(file);
    });
  };

  const extractCodeSuggestionsFromReply = useCallback(
    (
      replyText: string,
      targetAttachments: FileAttachment[],
    ): CodeSuggestion[] => {
      const suggestions: CodeSuggestion[] = [];
      const codeBlockRegex = /```([\w-]*)\n([\s\S]*?)```/g;
      let match: RegExpExecArray | null;
      let blockIndex = 0;

      while ((match = codeBlockRegex.exec(replyText)) !== null) {
        const rawLang = (
          match[1] ||
          activeFileLanguage ||
          "typescript"
        ).toLowerCase();
        const code = match[2].trim();
        if (!code) continue;

        blockIndex += 1;
        suggestions.push({
          id: createId(),
          title: `Suggested Snippet #${blockIndex}`,
          description: `Extracted ${rawLang} block ready to copy or insert`,
          code,
          language: rawLang,
          fileName: targetAttachments[0]?.name || activeFileName,
          insertPosition: cursorPosition,
          confidence: 0.9,
          category:
            chatMode === "review"
              ? "refactor"
              : chatMode === "fix"
                ? "bug_fix"
                : chatMode === "optimize"
                  ? "optimization"
                  : "feature",
        });
      }

      return suggestions.slice(0, 4);
    },
    [activeFileLanguage, activeFileName, cursorPosition, chatMode],
  );

  const getChatModePrompt = (mode: ChatMode, content: string) => {
    const baseContext = {
      activeFile: activeFileName,
      language: activeFileLanguage,
      cursorPosition,
      attachments: attachments.map((f) => ({
        name: f.name,
        language: f.language,
        size: f.size,
      })),
    };

    switch (mode) {
      case "review":
        return `Please review this code and provide detailed suggestions for improvement, including performance, security, and best practices:\n\n**Context:** ${JSON.stringify(
          baseContext,
        )}\n\n**Request:** ${content}`;
      case "fix":
        return `Please help fix issues in this code, including bugs, errors, and potential problems:\n\n**Context:** ${JSON.stringify(
          baseContext,
        )}\n\n**Problem:** ${content}`;
      case "optimize":
        return `Please analyze this code for performance optimizations and suggest improvements:\n\n**Context:** ${JSON.stringify(
          baseContext,
        )}\n\n**Code to optimize:** ${content}`;
      default:
        return content;
    }
  };

  const submitMessage = useCallback(async () => {
    if (!input.trim() || isLoading) return;

    const messageType =
      chatMode === "chat"
        ? "chat"
        : chatMode === "review"
          ? "code_review"
          : chatMode === "fix"
            ? "error_fix"
            : "optimization";

    const currentAttachments = [...attachments];
    const userContent = input.trim();

    const newMessage: ChatMessage = {
      role: "user",
      content: userContent,
      timestamp: new Date().toISOString(),
      attachments: currentAttachments,
      id: createId(),
      type: messageType,
    };

    setMessages((prev) => [...prev, newMessage]);
    setInput("");
    setPendingPaste(null);
    setAttachments([]);
    setIsLoading(true);

    try {
      let contextualMessage = getChatModePrompt(chatMode, userContent);

      if (activeFileContent && activeFileName) {
        const trimmedFile =
          activeFileContent.length > MAX_CONTEXT_CHARS
            ? `${activeFileContent.slice(0, MAX_CONTEXT_CHARS)}\n// ... truncated (${activeFileContent.length} total chars)`
            : activeFileContent;
        contextualMessage += `\n\nActive File (${activeFileName}):\n\`\`\`${
          activeFileLanguage || ""
        }\n${trimmedFile}\n\`\`\``;
      }

      if (currentAttachments.length > 0) {
        contextualMessage += "\n\nAttached files:\n";
        currentAttachments.forEach((file) => {
          const trimmedAttachment =
            file.content.length > MAX_CONTEXT_CHARS
              ? `${file.content.slice(0, MAX_CONTEXT_CHARS)}\n// ... truncated (${file.content.length} total chars)`
              : file.content;
          contextualMessage += `\n**${file.name}** (${file.language}):\n\`\`\`${file.language}\n${trimmedAttachment}\n\`\`\`\n`;
        });
      }

      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message: contextualMessage,
          history: messages.slice(-10).map((msg) => ({
            role: msg.role,
            content: msg.content,
          })),
        }),
      });

      if (response.ok) {
        const data = await response.json();
        const replyContent = String(data.response || "");
        const suggestions = extractCodeSuggestionsFromReply(
          replyContent,
          currentAttachments,
        );

        setMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            content: replyContent,
            timestamp: new Date().toISOString(),
            suggestions: suggestions.length > 0 ? suggestions : undefined,
            id: createId(),
            type: messageType,
            tokens: data.tokens,
            model: data.model || "Gemini",
          },
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            content:
              "Sorry, I encountered an error while processing your request. Please try again.",
            timestamp: new Date().toISOString(),
            id: createId(),
          },
        ]);
      }
    } catch (error) {
      console.error("Error sending message:", error);
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            "I'm having trouble connecting right now. Please check your connection and try again.",
          timestamp: new Date().toISOString(),
          id: createId(),
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  }, [
    input,
    isLoading,
    chatMode,
    attachments,
    activeFileContent,
    activeFileName,
    activeFileLanguage,
    cursorPosition,
    messages,
    extractCodeSuggestionsFromReply,
  ]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitMessage();
  };

  const handleInsertCode = (
    code: string,
    fileName?: string,
    position?: { line: number; column: number },
  ) => {
    onInsertCode?.(
      code,
      fileName || activeFileName,
      position || cursorPosition,
    );
  };

  const handleCopySuggestion = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
    } catch (err) {
      console.error("Failed to copy code:", err);
    }
  };

  const addCurrentFileAsContext = () => {
    if (activeFileName && activeFileContent) {
      addFileAttachment(activeFileName, activeFileContent);
    }
  };

  const exportChat = () => {
    const chatData = {
      messages,
      timestamp: new Date().toISOString(),
      activeFile: activeFileName,
    };
    const blob = new Blob([JSON.stringify(chatData, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `ai-chat-${new Date().toISOString().split("T")[0]}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
  };

  const filteredMessages = useMemo(() => {
    return messages
      .filter((msg) => (filterType === "all" ? true : msg.type === filterType))
      .filter((msg) =>
        !searchTerm
          ? true
          : msg.content.toLowerCase().includes(searchTerm.toLowerCase()),
      );
  }, [messages, filterType, searchTerm]);

  return (
    <TooltipProvider delay={150}>
      <>
        {/* Backdrop */}
        <div
          className={cn(
            "fixed inset-0 z-40 bg-black/50 backdrop-blur-sm transition-opacity duration-300",
            isOpen ? "opacity-100" : "pointer-events-none opacity-0",
          )}
          onClick={onClose}
        />

        {/* Side Panel */}
        <div
          className={cn(
            "fixed right-0 top-0 z-50 flex h-full w-full max-w-6xl flex-col border-l border-zinc-800 bg-zinc-950 shadow-2xl transition-transform duration-300 ease-out",
            isOpen ? "translate-x-0" : "translate-x-full",
          )}
          onDrop={handleDrop}
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
        >
          {/* Drag overlay */}
          {dragOver && (
            <div className="absolute inset-0 z-10 flex items-center justify-center border-2 border-dashed border-blue-400 bg-blue-500/20">
              <div className="text-center">
                <FileText className="mx-auto mb-2 h-12 w-12 text-blue-400" />
                <p className="font-medium text-blue-400">
                  Drop files here to attach
                </p>
              </div>
            </div>
          )}

          {/* Header */}
          <div className="shrink-0 border-b border-zinc-800 bg-zinc-900/80 backdrop-blur-sm">
            <div className="flex items-center justify-between p-6">
              <div className="flex min-w-0 items-center gap-3">
                <div className="relative flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-full border">
                  <Image src="/logo.svg" alt="Logo" width={28} height={28} />
                </div>
                <div className="min-w-0">
                  <h2 className="truncate text-lg font-semibold text-zinc-100">
                    Enhanced AI Assistant
                  </h2>
                  <p className="truncate text-sm text-zinc-400">
                    {activeFileName
                      ? `Working on ${activeFileName}`
                      : "No active file"}{" "}
                    • {messages.length} messages
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {activeFileName && (
                  <Tooltip>
                    <TooltipTrigger
                      render={
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={addCurrentFileAsContext}
                          className="text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
                        >
                          <Plus className="mr-1 h-4 w-4" />
                          Add Current File
                        </Button>
                      }
                    />
                    <TooltipContent>Add current file as context</TooltipContent>
                  </Tooltip>
                )}

                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                  className="text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
                >
                  <Paperclip className="mr-1 h-4 w-4" />
                  Attach
                </Button>

                <DropdownMenu>
                  <DropdownMenuTrigger
                    render={
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        aria-label="Chat settings"
                        className="h-8 w-8 p-0 text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-zinc-100"
                      >
                        <Settings className="h-4 w-4" />
                      </Button>
                    }
                  />
                  <DropdownMenuContent
                    align="end"
                    sideOffset={8}
                    className="w-60 rounded-xl border border-zinc-800 bg-zinc-950/95 p-1.5 text-zinc-100 shadow-2xl backdrop-blur-md"
                  >
                    <DropdownMenuCheckboxItem
                      checked={autoSave}
                      onCheckedChange={(checked) =>
                        setAutoSave(Boolean(checked))
                      }
                      className="flex cursor-pointer items-center justify-between gap-3 whitespace-nowrap rounded-lg px-2.5 py-2 text-xs font-medium text-zinc-200 transition-colors focus:bg-zinc-800/80 focus:text-zinc-50"
                    >
                      <span>Auto-save conversations</span>
                    </DropdownMenuCheckboxItem>

                    <DropdownMenuSeparator className="my-1.5 bg-zinc-800/80" />

                    <DropdownMenuItem
                      onClick={exportChat}
                      className="flex cursor-pointer items-center gap-2.5 whitespace-nowrap rounded-lg px-2.5 py-2 text-xs font-medium text-zinc-200 transition-colors focus:bg-zinc-800/80 focus:text-zinc-50"
                    >
                      <Download className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
                      <span>Export Chat</span>
                    </DropdownMenuItem>

                    <DropdownMenuItem
                      onClick={() => {
                        setMessages([]);
                        if (typeof window !== "undefined") {
                          window.localStorage.removeItem(storageKey);
                        }
                      }}
                      className="flex cursor-pointer items-center gap-2.5 whitespace-nowrap rounded-lg px-2.5 py-2 text-xs font-medium text-red-400 transition-colors focus:bg-red-500/10 focus:text-red-300"
                    >
                      <Trash2 className="h-3.5 w-3.5 shrink-0 text-red-400" />
                      <span>Clear All Messages</span>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>

                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={onClose}
                  aria-label="Close AI assistant"
                  className="h-8 w-8 p-0 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {/* Mode & Search Controls */}
            <Tabs
              value={chatMode}
              onValueChange={(value) => {
                if (isChatMode(value)) {
                  setChatMode(value);
                }
              }}
              className="px-6"
            >
              <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
                <TabsList className="grid w-full max-w-md grid-cols-4">
                  <TabsTrigger value="chat" className="flex items-center gap-1">
                    <MessageSquare className="h-3 w-3" />
                    Chat
                  </TabsTrigger>
                  <TabsTrigger
                    value="review"
                    className="flex items-center gap-1"
                  >
                    <Code className="h-3 w-3" />
                    Review
                  </TabsTrigger>
                  <TabsTrigger value="fix" className="flex items-center gap-1">
                    <RefreshCw className="h-3 w-3" />
                    Fix
                  </TabsTrigger>
                  <TabsTrigger
                    value="optimize"
                    className="flex items-center gap-1"
                  >
                    <Zap className="h-3 w-3" />
                    Optimize
                  </TabsTrigger>
                </TabsList>

                <div className="flex items-center gap-2">
                  <div className="relative">
                    <Search className="absolute left-2 top-1/2 h-3 w-3 -translate-y-1/2 text-zinc-500" />
                    <Input
                      placeholder="Search messages..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="h-8 w-40 border-zinc-700/50 bg-zinc-800/50 pl-7"
                    />
                  </div>

                  <DropdownMenu>
                    <DropdownMenuTrigger
                      render={
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          aria-label="Filter messages by type"
                          className="h-8 w-8 p-0"
                        >
                          <Filter className="h-3 w-3" />
                        </Button>
                      }
                    />
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => setFilterType("all")}>
                        All Messages
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setFilterType("chat")}>
                        Chat Only
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => setFilterType("code_review")}
                      >
                        Code Reviews
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => setFilterType("error_fix")}
                      >
                        Error Fixes
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => setFilterType("optimization")}
                      >
                        Optimizations
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
            </Tabs>
          </div>

          {/* Messages Container */}
          <div className="flex-1 overflow-y-auto bg-zinc-950">
            <div className="space-y-6 p-6">
              {filteredMessages.length === 0 && !isLoading && (
                <div className="py-16 text-center text-zinc-500">
                  <div className="relative mx-auto mb-4 flex h-16 w-16 flex-col items-center justify-center rounded-full border">
                    <Brain className="h-8 w-8 text-zinc-400" />
                  </div>
                  <h3 className="mb-3 text-xl font-semibold text-zinc-300">
                    Enhanced AI Assistant
                  </h3>
                  <p className="mx-auto mb-6 max-w-md leading-relaxed text-zinc-400">
                    AI coding assistant with file attachments, smart code
                    extraction, and direct editor insertion.
                  </p>
                  <div className="mx-auto grid max-w-lg grid-cols-1 gap-2 sm:grid-cols-2">
                    {[
                      "Review my React component for performance",
                      "Fix TypeScript compilation errors",
                      "Optimize database query performance",
                      "Add comprehensive error handling",
                      "Implement security best practices",
                      "Refactor code for better maintainability",
                    ].map((suggestion) => (
                      <button
                        type="button"
                        key={suggestion}
                        onClick={() => setInput(suggestion)}
                        className="rounded-lg bg-zinc-800 px-3 py-2 text-left text-sm text-zinc-300 transition-colors hover:bg-zinc-700"
                      >
                        {suggestion}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {filteredMessages.map((msg) => (
                <div key={msg.id} className="space-y-4">
                  <div
                    className={cn(
                      "group flex items-start gap-4",
                      msg.role === "user" ? "justify-end" : "justify-start",
                    )}
                  >
                    {msg.role === "assistant" && (
                      <div className="relative flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-full border">
                        <Brain className="h-5 w-5 text-zinc-400" />
                      </div>
                    )}

                    <div
                      className={cn(
                        "max-w-[85%] rounded-xl shadow-sm",
                        msg.role === "user"
                          ? "rounded-br-md bg-zinc-900/70 p-4 text-white"
                          : "rounded-bl-md border border-zinc-800/50 bg-zinc-900/80 p-5 text-zinc-100 backdrop-blur-sm",
                      )}
                    >
                      {msg.role === "assistant" && (
                        <MessageTypeIndicator
                          type={msg.type}
                          model={msg.model}
                          tokens={msg.tokens}
                        />
                      )}

                      <div className="prose prose-invert prose-sm max-w-none">
                        <ReactMarkdown
                          remarkPlugins={[remarkGfm, remarkMath]}
                          rehypePlugins={[rehypeKatex]}
                          components={{
                            code: ({ children, className }) => {
                              const rawText = Array.isArray(children)
                                ? children.join("")
                                : String(children ?? "");
                              const hasLanguageClass = /language-([\w-]+)/.test(
                                className || "",
                              );
                              const isInlineCode =
                                !hasLanguageClass && !rawText.includes("\n");

                              return (
                                <EnhancedCodeBlock
                                  className={className}
                                  inline={isInlineCode}
                                  onInsert={
                                    onInsertCode
                                      ? (code) => handleInsertCode(code)
                                      : undefined
                                  }
                                  onRun={onRunCode}
                                  theme={theme}
                                >
                                  {children}
                                </EnhancedCodeBlock>
                              );
                            },
                          }}
                        >
                          {msg.content}
                        </ReactMarkdown>
                      </div>

                      {msg.role === "user" &&
                        msg.attachments &&
                        msg.attachments.length > 0 && (
                          <div className="mt-3 space-y-2">
                            <div className="mb-2 text-xs text-zinc-400">
                              Attached files:
                            </div>
                            {msg.attachments.map((file) => (
                              <EnhancedFilePreview
                                key={file.id}
                                file={file}
                                onRemove={() => {}}
                                compact={true}
                                onInsert={
                                  onInsertCode
                                    ? (code) => handleInsertCode(code)
                                    : undefined
                                }
                              />
                            ))}
                          </div>
                        )}

                      <div className="mt-3 flex items-center justify-between border-t border-zinc-700/30 pt-2">
                        <div className="text-xs text-zinc-500">
                          {new Date(msg.timestamp).toLocaleTimeString()}
                        </div>
                        <div className="flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            aria-label="Copy message"
                            onClick={() => {
                              void navigator.clipboard?.writeText(msg.content);
                            }}
                            className="h-6 w-6 p-0 text-zinc-400 hover:text-zinc-200"
                          >
                            <Copy className="h-3 w-3" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            aria-label="Reuse message in input"
                            onClick={() => setInput(msg.content)}
                            className="h-6 w-6 p-0 text-zinc-400 hover:text-zinc-200"
                          >
                            <RefreshCw className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                    </div>

                    {msg.role === "user" && (
                      <Avatar className="h-9 w-9 shrink-0 border border-zinc-700 bg-zinc-800">
                        <AvatarFallback className="bg-zinc-700 text-zinc-300">
                          <User className="h-5 w-5" />
                        </AvatarFallback>
                      </Avatar>
                    )}
                  </div>

                  {msg.role === "assistant" &&
                    msg.suggestions &&
                    msg.suggestions.length > 0 && (
                      <div className="ml-14 space-y-2">
                        <div className="mb-3 flex items-center gap-2 text-sm font-medium text-zinc-300">
                          <Sparkles className="h-4 w-4 text-purple-400" />
                          Extracted Code Snippets ({msg.suggestions.length}):
                        </div>
                        {msg.suggestions.map((suggestion) => (
                          <CodeSuggestionCard
                            key={suggestion.id}
                            suggestion={suggestion}
                            onInsert={() =>
                              handleInsertCode(
                                suggestion.code,
                                suggestion.fileName,
                                suggestion.insertPosition,
                              )
                            }
                            onCopy={() => {
                              void handleCopySuggestion(suggestion.code);
                            }}
                            onRun={onRunCode}
                            activeFileName={activeFileName}
                          />
                        ))}
                      </div>
                    )}
                </div>
              ))}

              {isLoading && (
                <div className="flex items-start justify-start gap-4">
                  <div className="relative flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-full border">
                    <Brain className="h-5 w-5 text-zinc-400" />
                  </div>
                  <div className="flex items-center gap-3 rounded-xl rounded-bl-md border border-zinc-800/50 bg-zinc-900/80 p-5 backdrop-blur-sm">
                    <Loader2 className="h-4 w-4 animate-spin text-blue-400" />
                    <span className="text-sm text-zinc-300">
                      {chatMode === "review"
                        ? "Analyzing code structure and patterns..."
                        : chatMode === "fix"
                          ? "Identifying issues and solutions..."
                          : chatMode === "optimize"
                            ? "Analyzing performance bottlenecks..."
                            : "Processing your request..."}
                    </span>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} className="h-1" />
            </div>
          </div>

          {/* Non-blocking Paste Filename Bar */}
          {pendingPaste && (
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-amber-500/30 bg-zinc-900 px-4 py-3">
              <div className="flex min-w-60 flex-1 items-center gap-2">
                <span className="shrink-0 text-xs font-medium text-amber-300">
                  Attach pasted code as:
                </span>
                <Input
                  value={pendingPaste.fileName}
                  onChange={(e) =>
                    setPendingPaste((prev) =>
                      prev ? { ...prev, fileName: e.target.value } : null,
                    )
                  }
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      confirmPendingPaste();
                    } else if (e.key === "Escape") {
                      setPendingPaste(null);
                    }
                  }}
                  className="h-8 border-zinc-700 bg-zinc-950 text-xs"
                />
              </div>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  onClick={confirmPendingPaste}
                  className="h-8 text-xs"
                >
                  Attach File
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={insertPendingPasteAsText}
                  className="h-8 text-xs"
                >
                  Put in Input
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  aria-label="Dismiss pasted snippet prompt"
                  onClick={() => setPendingPaste(null)}
                  className="h-8 w-8 p-0"
                >
                  <X className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          )}

          {/* File Attachments Preview */}
          {attachments.length > 0 && (
            <div className="shrink-0 border-t border-zinc-800 bg-zinc-900/50 p-4">
              <div className="mb-3 flex items-center justify-between text-sm font-medium text-zinc-300">
                <span>Attached Code Files ({attachments.length})</span>
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="text-xs">
                    {attachments.reduce((acc, file) => acc + file.size, 0)}{" "}
                    chars total
                  </Badge>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setAttachments([])}
                    className="h-6 px-2 text-xs text-zinc-400 hover:text-zinc-200"
                  >
                    <Minus className="mr-1 h-3 w-3" />
                    Clear All
                  </Button>
                </div>
              </div>
              <div className="max-h-48 space-y-2 overflow-y-auto">
                {attachments.map((file) => (
                  <EnhancedFilePreview
                    key={file.id}
                    file={file}
                    onRemove={() => removeAttachment(file.id)}
                    compact={true}
                    onInsert={
                      onInsertCode
                        ? (code) => handleInsertCode(code)
                        : undefined
                    }
                  />
                ))}
              </div>
            </div>
          )}

          {/* Input Form */}
          <form
            onSubmit={handleSendMessage}
            className="shrink-0 border-t border-zinc-800 bg-zinc-900/80 p-4 backdrop-blur-sm"
          >
            <div className="flex items-end gap-3">
              <div className="relative flex-1">
                <Textarea
                  placeholder={
                    chatMode === "chat"
                      ? "Ask about your code, request improvements, or paste code to analyze..."
                      : chatMode === "review"
                        ? "Describe what you'd like me to review in your code..."
                        : chatMode === "fix"
                          ? "Describe the issue you're experiencing..."
                          : "Describe what you'd like me to optimize..."
                  }
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onPaste={handlePaste}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                      e.preventDefault();
                      void submitMessage();
                    }
                  }}
                  disabled={isLoading}
                  className="max-h-32 min-h-11 resize-none border-zinc-700/50 bg-zinc-800/50 pr-20 text-zinc-100 placeholder-zinc-500 focus:border-blue-500 focus:ring-blue-500/20"
                  rows={1}
                />
                <div className="absolute bottom-3 right-3 flex items-center gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    aria-label="Attach code files"
                    onClick={() => fileInputRef.current?.click()}
                    className="h-6 w-6 p-0 text-zinc-500 hover:text-zinc-300"
                  >
                    <Paperclip className="h-3 w-3" />
                  </Button>
                  <kbd className="hidden rounded border border-zinc-700 bg-zinc-800 px-1.5 py-0.5 text-xs text-zinc-500 sm:inline-block">
                    ⌘↵
                  </kbd>
                </div>
              </div>
              <Button
                type="submit"
                disabled={isLoading || !input.trim()}
                aria-label="Send message"
                className="h-11 border-0 bg-blue-600 px-4 text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </Button>
            </div>
          </form>

          {/* Hidden file input */}
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".js,.jsx,.ts,.tsx,.py,.java,.cpp,.c,.html,.css,.json,.md,.txt,.sql,.sh,.php,.rb,.go,.rs,.swift,.kt,.dart,.r,.scala,.clj,.hs,.elm,.vue,.svelte"
            className="hidden"
            onChange={(e) => {
              const files = Array.from(e.target.files || []);
              files.forEach((file) => {
                const reader = new FileReader();
                reader.onload = (event) => {
                  const content = String(event.target?.result ?? "");
                  addFileAttachment(file.name, content, file.type);
                };
                reader.readAsText(file);
              });
              e.target.value = "";
            }}
          />
        </div>
      </>
    </TooltipProvider>
  );
};

export const AIChatSidePanel: React.FC<AIChatSidePanelProps> = (props) => {
  const storageKey = getStorageKey(props.activeFileName);
  const initialMessages = useMemo(
    () => loadSavedMessages(storageKey, true),
    [storageKey],
  );

  return (
    <AIChatSidePanelInner
      key={storageKey}
      {...props}
      storageKey={storageKey}
      initialMessages={initialMessages}
    />
  );
};