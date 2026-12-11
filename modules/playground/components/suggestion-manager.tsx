import type { Monaco } from "@monaco-editor/react";
import type {
  editor as MonacoEditor,
  IDisposable,
  IPosition,
  Position,
  languages,
} from "monaco-editor";

export interface EditorCursorPosition {
  line: number;
  column: number;
}

export interface SuggestionCallbacks {
  onAccept?: (editor: MonacoEditor.IStandaloneCodeEditor, monaco: Monaco) => void;
  onReject?: (editor: MonacoEditor.IStandaloneCodeEditor) => void;
  onTrigger?: (type: string, editor: MonacoEditor.IStandaloneCodeEditor) => void;
}

interface ActiveSuggestion {
  text: string;
  position: EditorCursorPosition;
  id: string;
}

function createSuggestionId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `suggestion-${crypto.randomUUID()}`;
  }
  return `suggestion-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function toLineColumn(
  pos: IPosition | null | undefined,
): EditorCursorPosition | null {
  if (!pos) return null;
  return {
    line: pos.lineNumber,
    column: pos.column,
  };
}

export class SuggestionManager {
  private editor: MonacoEditor.IStandaloneCodeEditor;
  private monaco: Monaco;
  private callbacks: SuggestionCallbacks;
  private activeSuggestion: ActiveSuggestion | null = null;
  private inlineProvider: IDisposable | null = null;
  private triggerTimer: ReturnType<typeof setTimeout> | null = null;
  private isAccepting = false;

  constructor(
    editor: MonacoEditor.IStandaloneCodeEditor,
    monaco: Monaco,
    callbacks: SuggestionCallbacks = {},
  ) {
    this.editor = editor;
    this.monaco = monaco;
    this.callbacks = callbacks;
  }

  public showSuggestion(text: string, position: EditorCursorPosition): void {
    const cleanedText = text.replace(/\r\n?/g, "\n");
    if (!cleanedText.trim()) {
      this.clearSuggestion();
      return;
    }

    this.clearSuggestion();

    this.activeSuggestion = {
      text: cleanedText,
      position,
      id: createSuggestionId(),
    };

    this.registerInlineProvider();

    this.triggerTimer = setTimeout(() => {
      this.triggerTimer = null;
      if (this.activeSuggestion) {
        this.editor.trigger("ai", "editor.action.inlineSuggest.trigger", null);
        this.callbacks.onTrigger?.("inline", this.editor);
      }
    }, 40);
  }

  public clearSuggestion(): void {
    if (this.triggerTimer) {
      clearTimeout(this.triggerTimer);
      this.triggerTimer = null;
    }

    if (this.inlineProvider) {
      this.inlineProvider.dispose();
      this.inlineProvider = null;
    }

    this.activeSuggestion = null;

    try {
      this.editor.trigger("ai", "editor.action.inlineSuggest.hide", null);
    } catch {
      // Editor may already be disposed during teardown
    }
  }

  public acceptSuggestion(): boolean {
    if (!this.activeSuggestion || this.isAccepting) {
      return false;
    }

    this.isAccepting = true;

    try {
      const suggestion = this.activeSuggestion;
      const currentPos = toLineColumn(this.editor.getPosition());

      if (!currentPos) {
        return false;
      }

      const startLine = Math.min(suggestion.position.line, currentPos.line);
      const startColumn =
        startLine === suggestion.position.line
          ? suggestion.position.column
          : currentPos.column;

      const range = new this.monaco.Range(
        startLine,
        startColumn,
        currentPos.line,
        currentPos.column,
      );

      const applied = this.editor.executeEdits("ai-suggestion-accept", [
        {
          range,
          text: suggestion.text,
          forceMoveMarkers: true,
        },
      ]);

      if (!applied) {
        return false;
      }

      const lines = suggestion.text.split("\n");
      const nextLine =
        lines.length === 1 ? startLine : startLine + lines.length - 1;
      const nextColumn =
        lines.length === 1
          ? startColumn + suggestion.text.length
          : lines[lines.length - 1].length + 1;

      this.editor.setPosition({
        lineNumber: nextLine,
        column: nextColumn,
      });
      this.editor.focus();

      this.clearSuggestion();
      this.callbacks.onAccept?.(this.editor, this.monaco);
      return true;
    } catch (error) {
      console.error("Failed to accept AI suggestion:", error);
      return false;
    } finally {
      this.isAccepting = false;
    }
  }

  public rejectSuggestion(): void {
    if (!this.activeSuggestion) return;
    this.clearSuggestion();
    this.callbacks.onReject?.(this.editor);
  }

  public hasActiveSuggestion(): boolean {
    return this.activeSuggestion !== null;
  }

  public getActiveSuggestion(): Readonly<ActiveSuggestion> | null {
    return this.activeSuggestion;
  }

  public isPositionValid(
    position: IPosition | EditorCursorPosition | null | undefined,
  ): boolean {
    if (!this.activeSuggestion || !position) return false;

    const line =
      "lineNumber" in position ? position.lineNumber : position.line;
    const column =
      "lineNumber" in position ? position.column : position.column;

    return (
      line === this.activeSuggestion.position.line &&
      column >= this.activeSuggestion.position.column &&
      column <= this.activeSuggestion.position.column + 12
    );
  }

  public isChangeFromSuggestion(
    change: { text?: string } | null | undefined,
  ): boolean {
    if (!this.activeSuggestion || typeof change?.text !== "string") {
      return false;
    }

    const normalized = change.text.replace(/\r\n?/g, "\n");
    return (
      normalized === this.activeSuggestion.text ||
      this.activeSuggestion.text.startsWith(normalized)
    );
  }

  public dispose(): void {
    this.clearSuggestion();
  }

  private registerInlineProvider(): void {
    if (!this.activeSuggestion) return;

    const language = this.getEditorLanguage();

    this.inlineProvider = this.monaco.languages.registerInlineCompletionsProvider(
      language,
      {
        provideInlineCompletions: async (
          model: MonacoEditor.ITextModel,
          position: Position,
        ) => {
          if (!this.activeSuggestion || this.isAccepting) {
            return { items: [] };
          }

          const isMatch =
            position.lineNumber === this.activeSuggestion.position.line &&
            position.column >= this.activeSuggestion.position.column &&
            position.column <= this.activeSuggestion.position.column + 8;

          if (!isMatch) {
            return { items: [] };
          }

          const prefix =
            position.column > this.activeSuggestion.position.column
              ? model.getValueInRange(
                  new this.monaco.Range(
                    this.activeSuggestion.position.line,
                    this.activeSuggestion.position.column,
                    position.lineNumber,
                    position.column,
                  ),
                )
              : "";

          const completionText =
            prefix && this.activeSuggestion.text.startsWith(prefix)
              ? this.activeSuggestion.text.slice(prefix.length)
              : this.activeSuggestion.text;

          if (!completionText) {
            return { items: [] };
          }

          const items: languages.InlineCompletion[] = [
            {
              insertText: completionText,
              range: new this.monaco.Range(
                position.lineNumber,
                position.column,
                position.lineNumber,
                position.column,
              ),
            },
          ];

          return { items };
        },
        freeInlineCompletions: () => {},
      },
    );
  }

  private getEditorLanguage(): string {
    const model = this.editor.getModel();
    return model ? model.getLanguageId() : "javascript";
  }
}