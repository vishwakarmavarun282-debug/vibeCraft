"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import type { Monaco } from "@monaco-editor/react";
import type * as monacoEditor from "monaco-editor";

type StandaloneCodeEditor =
  | monacoEditor.editor.IStandaloneCodeEditor
  | null
  | undefined;

interface AISuggestionsState {
  suggestion: string | null;
  isLoading: boolean;
  position: { line: number; column: number } | null;
  decoration: string[];
  isEnabled: boolean;
}

interface UseAISuggestionsReturn extends AISuggestionsState {
  toggleEnabled: () => void;
  fetchSuggestion: (
    type: string,
    editor: StandaloneCodeEditor,
    fileName?: string,
  ) => Promise<void>;
  acceptSuggestion: (
    editor: StandaloneCodeEditor,
    monaco: Monaco | null | undefined,
  ) => void;
  rejectSuggestion: (editor: StandaloneCodeEditor) => void;
  clearSuggestion: (editor: StandaloneCodeEditor) => void;
}

export const useAISuggestions = (): UseAISuggestionsReturn => {
  const [state, setState] = useState<AISuggestionsState>({
    suggestion: null,
    isLoading: false,
    position: null,
    decoration: [],
    isEnabled: true,
  });

  const stateRef = useRef(state);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  const toggleEnabled = useCallback(() => {
    setState((prev) => ({ ...prev, isEnabled: !prev.isEnabled }));
  }, []);

  const fetchSuggestion = useCallback(
    async (type: string, editor: StandaloneCodeEditor, fileName?: string) => {
      const currentState = stateRef.current;

      if (!currentState.isEnabled) {
        console.warn("AI suggestions are disabled.");
        return;
      }

      if (!editor) {
        console.warn("Editor instance is not available.");
        return;
      }

      const model = editor.getModel();
      const cursorPosition = editor.getPosition();

      if (!model || !cursorPosition) {
        console.warn("Editor model or cursor position is not available.");
        return;
      }

      const targetLine = cursorPosition.lineNumber;
      const targetColumn = cursorPosition.column;

      setState((prev) => ({ ...prev, isLoading: true }));

      try {
        const payload = {
          fileContent: model.getValue(),
          cursorLine: targetLine - 1,
          cursorColumn: targetColumn - 1,
          suggestionType: type,
          ...(fileName ? { fileName } : {}),
        };

        const response = await fetch("/api/code-suggestion", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        if (!response.ok) {
          throw new Error(`API responded with status ${response.status}`);
        }

        const data: { suggestion?: unknown } = await response.json();
        const rawSuggestion = data.suggestion;
        if (typeof rawSuggestion === "string" && rawSuggestion.trim()) {
          const suggestionText = rawSuggestion.trim();
          setState((prev) => ({
            ...prev,
            suggestion: suggestionText,
            position: {
              line: targetLine,
              column: targetColumn,
            },
            isLoading: false,
          }));
        } else {
          console.warn("No suggestion received from API.");
          setState((prev) => ({ ...prev, isLoading: false }));
        }
      } catch (error) {
        console.error("Error fetching code suggestion:", error);
        setState((prev) => ({ ...prev, isLoading: false }));
      }
    },
    [],
  );

  const acceptSuggestion = useCallback(
    (editor: StandaloneCodeEditor, monaco: Monaco | null | undefined) => {
      const currentState = stateRef.current;
      if (
        !currentState.suggestion ||
        !currentState.position ||
        !editor ||
        !monaco
      ) {
        return;
      }

      const { line, column } = currentState.position;
      const sanitizedSuggestion = currentState.suggestion.replace(
        /^\d+:\s*/gm,
        "",
      );

      editor.executeEdits("ai-suggestion-accept", [
        {
          range: new monaco.Range(line, column, line, column),
          text: sanitizedSuggestion,
          forceMoveMarkers: true,
        },
      ]);

      if (currentState.decoration.length > 0) {
        editor.deltaDecorations(currentState.decoration, []);
      }

      setState((prev) => ({
        ...prev,
        suggestion: null,
        position: null,
        decoration: [],
      }));
    },
    [],
  );

  const dismissSuggestion = useCallback((editor: StandaloneCodeEditor) => {
    const currentDecoration = stateRef.current.decoration;
    if (editor && currentDecoration.length > 0) {
      editor.deltaDecorations(currentDecoration, []);
    }

    setState((prev) => ({
      ...prev,
      suggestion: null,
      position: null,
      decoration: [],
    }));
  }, []);

  return {
    ...state,
    toggleEnabled,
    fetchSuggestion,
    acceptSuggestion,
    rejectSuggestion: dismissSuggestion,
    clearSuggestion: dismissSuggestion,
  };
};
/*
1. Keeps track of ai suggestion state (suggestionText , position , loading state etc.)
2. Provides functions to :
   - Toggle on/off
   - fetches a suggestion from api
   - accept or reject
   - clear

   suggestion: the ai generated code
   isLoading: ai request is still pending
   position: {line 0 , col:0}
   decoration: visual markers for suggestion display
   isEnabled
*/
