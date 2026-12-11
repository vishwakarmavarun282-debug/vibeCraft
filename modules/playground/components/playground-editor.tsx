"use client";

import React, { useRef, useEffect, useCallback } from "react";
import Editor, { type Monaco, type OnMount } from "@monaco-editor/react";
import type * as monacoEditor from "monaco-editor";
import { useTheme } from "next-themes";
import type { TemplateFile } from "../lib/path-to-json";
import {
  configureMonaco,
  defaultEditorOptions,
  getEditorLanguage,
} from "@/modules/playground/lib/editor-config";
import { cn } from "@/lib/utils";

type StandaloneCodeEditor = monacoEditor.editor.IStandaloneCodeEditor;

interface AISuggestionBridgeProps {
  suggestion: string | null;
  isLoading: boolean;
  position: { line: number; column: number } | null;
  isEnabled: boolean;
  fetchSuggestion: (
    type: string,
    editor: StandaloneCodeEditor,
    fileName?: string,
  ) => Promise<void>;
  clearSuggestion: (editor: StandaloneCodeEditor) => void;
}

interface PlaygroundEditorProps {
  activeFile: TemplateFile | undefined;
  content: string;
  onContentChange: (value: string) => void;
  aiSuggestion?: AISuggestionBridgeProps;
}

const PlaygroundEditor = ({
  activeFile,
  content,
  onContentChange,
  aiSuggestion,
}: PlaygroundEditorProps) => {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme !== "light";
  const monacoTheme = isDark ? "vibecode-dark" : "vibecode-light";

  const editorRef = useRef<StandaloneCodeEditor | null>(null);
  const monacoRef = useRef<Monaco | null>(null);
  const providerDisposableRef = useRef<{ dispose: () => void } | null>(null);
  const suggestionRef = useRef<{
    suggestion: string | null;
    position: { line: number; column: number } | null;
    isEnabled: boolean;
  }>({
    suggestion: null,
    position: null,
    isEnabled: true,
  });

  const fileName = activeFile
    ? `${activeFile.filename}.${activeFile.fileExtension}`
    : undefined;

  useEffect(() => {
    suggestionRef.current = {
      suggestion: aiSuggestion?.suggestion ?? null,
      position: aiSuggestion?.position ?? null,
      isEnabled: aiSuggestion?.isEnabled ?? true,
    };
  }, [
    aiSuggestion?.suggestion,
    aiSuggestion?.position,
    aiSuggestion?.isEnabled,
  ]);

  const registerThemes = (monaco: Monaco) => {
    monaco.editor.defineTheme("vibecode-dark", {
      base: "vs-dark",
      inherit: true,
      rules: [],
      colors: {
        "editor.background": "#121316",
        "editorGutter.background": "#121316",
        "editor.lineHighlightBackground": "#1a1c22",
        "editorLineNumber.foreground": "#52525b",
        "editorLineNumber.activeForeground": "#e4e4e7",
        "editorCursor.foreground": "#facc15",
        "editor.selectionBackground": "#eab30833",
      },
    });

    monaco.editor.defineTheme("vibecode-light", {
      base: "vs",
      inherit: true,
      rules: [],
      colors: {
        "editor.background": "#ffffff",
        "editorGutter.background": "#ffffff",
        "editor.lineHighlightBackground": "#fef9c340",
        "editorLineNumber.foreground": "#9ca3af",
        "editorLineNumber.activeForeground": "#111827",
        "editorCursor.foreground": "#ca8a04",
        "editor.selectionBackground": "#facc1540",
      },
    });
  };

  const registerInlineProvider = useCallback(
    (monaco: Monaco, language: string) => {
      providerDisposableRef.current?.dispose();

      providerDisposableRef.current =
        monaco.languages.registerInlineCompletionsProvider(language, {
          provideInlineCompletions: (
            _model: monacoEditor.editor.ITextModel,
            pos: monacoEditor.Position,
          ) => {
            const current = suggestionRef.current;
            if (
              !current.isEnabled ||
              !current.suggestion ||
              !current.position
            ) {
              return { items: [] };
            }

            if (
              current.position.line !== pos.lineNumber ||
              current.position.column !== pos.column
            ) {
              return { items: [] };
            }

            const cleanText = current.suggestion.replace(/^\d+:\s*/gm, "");
            return {
              items: [
                {
                  insertText: cleanText,
                  range: new monaco.Range(
                    pos.lineNumber,
                    pos.column,
                    pos.lineNumber,
                    pos.column,
                  ),
                },
              ],
            };
          },
          freeInlineCompletions: () => {},
        });
    },
    [],
  );

  const updateEditorLanguage = useCallback(() => {
    if (!activeFile || !monacoRef.current || !editorRef.current) return;
    const model = editorRef.current.getModel();
    if (!model) return;

    const language = getEditorLanguage(activeFile.fileExtension || "");
    try {
      monacoRef.current.editor.setModelLanguage(model, language);
      registerInlineProvider(monacoRef.current, language);
    } catch (error) {
      console.warn("Failed to set editor language:", error);
    }
  }, [activeFile, registerInlineProvider]);

  const handleEditorDidMount: OnMount = (editor, monaco) => {
    editorRef.current = editor;
    monacoRef.current = monaco;

    configureMonaco(monaco);
    registerThemes(monaco);
    monaco.editor.setTheme(monacoTheme);
    updateEditorLanguage();
    editor.layout();

    // Trigger AI completion on Alt+I
    editor.addCommand(monaco.KeyMod.Alt | monaco.KeyCode.KeyI, () => {
      if (aiSuggestion?.isEnabled && editorRef.current) {
        aiSuggestion.fetchSuggestion("completion", editorRef.current, fileName);
      }
    });

    editor.onDidChangeCursorPosition(() => {
      if (suggestionRef.current.suggestion && editorRef.current) {
        aiSuggestion?.clearSuggestion(editorRef.current);
      }
    });
  };

  // Re-trigger Monaco inline completion popup whenever a new suggestion arrives
  useEffect(() => {
    if (aiSuggestion?.suggestion && editorRef.current) {
      editorRef.current.trigger(
        "ai-suggestion",
        "editor.action.inlineSuggest.trigger",
        {},
      );
    }
  }, [aiSuggestion?.suggestion, aiSuggestion?.position]);

  useEffect(() => {
    updateEditorLanguage();
  }, [updateEditorLanguage]);

  useEffect(() => {
    if (monacoRef.current) {
      monacoRef.current.editor.setTheme(monacoTheme);
    }
  }, [monacoTheme]);

  useEffect(() => {
    return () => {
      providerDisposableRef.current?.dispose();
    };
  }, []);

  return (
    <div
      className={cn(
        "relative h-full min-h-0 w-full",
        isDark ? "bg-[#121316]" : "bg-white",
      )}
    >
      <Editor
        height="100%"
        width="100%"
        className="h-full w-full"
        theme={monacoTheme}
        value={content}
        onChange={(value) => {
          if (suggestionRef.current.suggestion && editorRef.current) {
            aiSuggestion?.clearSuggestion(editorRef.current);
          }
          onContentChange(value || "");
        }}
        onMount={handleEditorDidMount}
        language={
          activeFile
            ? getEditorLanguage(activeFile.fileExtension || "")
            : "plaintext"
        }
        // @ts-expect-error Monaco inlineSuggest option shape varies across versions
        options={{
          ...defaultEditorOptions,
          automaticLayout: true,
          fontSize: 14,
          lineHeight: 22,
          padding: { top: 12, bottom: 12 },
          scrollBeyondLastLine: false,
          minimap: { enabled: true, scale: 1 },
          renderLineHighlight: "line",
          inlineSuggest: { enabled: true },
        }}
      />
    </div>
  );
};

export default PlaygroundEditor;