"use client";

import React, { useRef, useEffect } from "react";
import Editor, { type Monaco } from "@monaco-editor/react";
import { useTheme } from "next-themes";
import type { TemplateFile } from "../lib/path-to-json";
import {
  configureMonaco,
  defaultEditorOptions,
  getEditorLanguage,
} from "@/modules/playground/lib/editor-config";

interface PlaygroundEditorProps {
  activeFile: TemplateFile | undefined;
  content: string;
  onContentChange: (value: string) => void;
}

const PlaygroundEditor = ({
  activeFile,
  content,
  onContentChange,
}: PlaygroundEditorProps) => {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme !== "light";
  const monacoTheme = isDark ? "vibecode-dark" : "vibecode-light";

  const editorRef = useRef<any>(null);
  const monacoRef = useRef<Monaco | null>(null);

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

  const handleEditorDidMount = (editor: any, monaco: Monaco) => {
    editorRef.current = editor;
    monacoRef.current = monaco;

    configureMonaco(monaco);
    registerThemes(monaco);
    monaco.editor.setTheme(monacoTheme);
    updateEditorLanguage();
    editor.layout();
  };

  const updateEditorLanguage = () => {
    if (!activeFile || !monacoRef.current || !editorRef.current) return;
    const model = editorRef.current.getModel();
    if (!model) return;

    const language = getEditorLanguage(activeFile.fileExtension || "");
    try {
      monacoRef.current.editor.setModelLanguage(model, language);
    } catch (error) {
      console.warn("Failed to set editor language:", error);
    }
  };

  useEffect(() => {
    updateEditorLanguage();
  }, [activeFile]);

  useEffect(() => {
    if (monacoRef.current) {
      monacoRef.current.editor.setTheme(monacoTheme);
    }
  }, [monacoTheme]);

  return (
    <div
      className={`relative h-full min-h-0 w-full ${
        isDark ? "bg-[#121316]" : "bg-white"
      }`}
    >
      <Editor
        height="100%"
        width="100%"
        className="h-full w-full"
        theme={monacoTheme}
        value={content}
        onChange={(value) => onContentChange(value || "")}
        onMount={handleEditorDidMount}
        language={
          activeFile
            ? getEditorLanguage(activeFile.fileExtension || "")
            : "plaintext"
        }
        // @ts-ignore
        options={{
          ...defaultEditorOptions,
          automaticLayout: true,
          fontSize: 14,
          lineHeight: 22,
          padding: { top: 12, bottom: 12 },
          scrollBeyondLastLine: false,
          minimap: { enabled: true, scale: 1 },
          renderLineHighlight: "line",
        }}
      />
    </div>
  );
};

export default PlaygroundEditor;