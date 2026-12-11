"use client";

import React, { useCallback, useEffect, useMemo, useRef } from "react";
import Editor, { type OnChange, type OnMount } from "@monaco-editor/react";
import type * as monaco from "monaco-editor";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export interface MonacoEditorProps {
  content: string;
  language?: string;
  onChange?: (value: string) => void;
  onCursorChange?: (position: { line: number; column: number }) => void;
  readOnly?: boolean;
  theme?: "vs-dark" | "light";
  minimap?: boolean;
  fontSize?: number;
  className?: string;
}

const EXTENSION_LANGUAGE_MAP: Record<string, string> = {
  js: "javascript",
  mjs: "javascript",
  cjs: "javascript",
  jsx: "javascript",
  ts: "typescript",
  mts: "typescript",
  cts: "typescript",
  tsx: "typescript",
  html: "html",
  htm: "html",
  css: "css",
  scss: "scss",
  less: "less",
  json: "json",
  jsonc: "json",
  md: "markdown",
  mdx: "markdown",
  py: "python",
  java: "java",
  c: "c",
  h: "c",
  cpp: "cpp",
  hpp: "cpp",
  cs: "csharp",
  go: "go",
  rs: "rust",
  php: "php",
  rb: "ruby",
  sh: "shell",
  bash: "shell",
  zsh: "shell",
  sql: "sql",
  yml: "yaml",
  yaml: "yaml",
  xml: "xml",
  svg: "xml",
  graphql: "graphql",
  gql: "graphql",
  dockerfile: "dockerfile",
};

export function getLanguageFromExtension(extension?: string): string {
  if (!extension) return "plaintext";
  const normalized = extension.replace(/^\./, "").trim().toLowerCase();
  return EXTENSION_LANGUAGE_MAP[normalized] || normalized || "plaintext";
}

export const MonacoEditor: React.FC<MonacoEditorProps> = ({
  content,
  language = "plaintext",
  onChange,
  onCursorChange,
  readOnly = false,
  theme = "vs-dark",
  minimap = false,
  fontSize = 14,
  className,
}) => {
  const editorInstanceRef = useRef<monaco.editor.IStandaloneCodeEditor | null>(
    null,
  );
  const cursorListenerRef = useRef<{ dispose: () => void } | null>(null);
  const onCursorChangeRef = useRef(onCursorChange);

  useEffect(() => {
    onCursorChangeRef.current = onCursorChange;
  }, [onCursorChange]);

  const resolvedLanguage = useMemo(
    () => getLanguageFromExtension(language),
    [language],
  );

  const handleMount: OnMount = useCallback((editor) => {
    editorInstanceRef.current = editor;

    cursorListenerRef.current?.dispose();
    cursorListenerRef.current = editor.onDidChangeCursorPosition((event) => {
      onCursorChangeRef.current?.({
        line: event.position.lineNumber,
        column: event.position.column,
      });
    });
  }, []);

  useEffect(() => {
    return () => {
      cursorListenerRef.current?.dispose();
      cursorListenerRef.current = null;
      editorInstanceRef.current = null;
    };
  }, []);

  // Keep readOnly option in sync dynamically without remounting the editor
  useEffect(() => {
    editorInstanceRef.current?.updateOptions({ readOnly });
  }, [readOnly]);

  const handleChange: OnChange = useCallback(
    (value) => {
      onChange?.(value ?? "");
    },
    [onChange],
  );

  return (
    <div
      className={cn(
        "relative flex h-full min-h-0 w-full flex-1 overflow-hidden rounded-lg border border-border/80 bg-[#1e1e1e]",
        className,
      )}
    >
      <Editor
        height="100%"
        width="100%"
        value={content}
        language={resolvedLanguage}
        theme={theme}
        onMount={handleMount}
        onChange={handleChange}
        loading={
          <div className="flex h-full w-full items-center justify-center gap-2 text-xs text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin text-amber-400" />
            <span>Initializing editor...</span>
          </div>
        }
        options={{
          readOnly,
          automaticLayout: true,
          minimap: { enabled: minimap },
          scrollBeyondLastLine: false,
          fontSize,
          lineNumbers: "on",
          wordWrap: "on",
          renderLineHighlight: "line",
          tabSize: 2,
          padding: { top: 12, bottom: 12 },
          smoothScrolling: true,
          cursorBlinking: "smooth",
          scrollbar: {
            verticalScrollbarSize: 8,
            horizontalScrollbarSize: 8,
          },
        }}
      />
    </div>
  );
};

export default MonacoEditor;