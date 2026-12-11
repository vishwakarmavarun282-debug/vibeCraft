export interface CodeContext {
  /** 1-based line number in the document */
  line: number;
  /** 1-based column number on the line */
  column: number;
  currentLine: string;
  beforeCursor: string;
  afterCursor: string;
  indentLevel: number;
  isNewLine: boolean;
  isAfterOpenBrace: boolean;
  isInFunction: boolean;
  isInClass: boolean;
  isInComment: boolean;
  isInString: boolean;
  lastNonEmptyLine: string;
  shouldTrigger: boolean;
}

export interface AnalyzePositionOptions {
  /** Treat `line` as 1-based (default `true` to match Monaco positions). Set `false` for 0-based lines. */
  oneBasedLine?: boolean;
}

const FUNCTION_DECLARATION_REGEX =
  /^\s*(?:export\s+)?(?:default\s+)?(?:async\s+)?function\s+[\w$]*\s*\(|^\s*(?:export\s+)?(?:const|let|var)\s+[\w$]+\s*=\s*(?:async\s+)?(?:\([^)]*\)|[\w$]+)\s*=>|^\s*(?:async\s+)?[\w$]+\s*\([^)]*\)\s*\{|^\s*(?:def|fn)\s+[\w$]+\s*\(/;

const CLASS_DECLARATION_REGEX =
  /^\s*(?:export\s+)?(?:abstract\s+)?(?:class|interface|enum|struct)\s+[\w$]+/;

const TRIGGER_PATTERNS: RegExp[] = [
  /\.\s*$/, // Property / method access (e.g., obj., console.)
  /=\s*$/, // Assignment (e.g., const x =)
  /\(\s*$/, // Inside call / parameter list opening
  /,\s*$/, // After comma in argument/array/object list
  /:\s*$/, // Type annotation or object property value
  /\breturn\s*$/, // After return keyword
  /\b(?:await|new|throw|typeof|import)\s*$/, // Common expression starters
];

function stripStringsAndLineComments(text: string): string {
  let result = "";
  let quoteChar: "'" | '"' | "`" | null = null;
  let escaped = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    const next = text[i + 1];

    if (quoteChar) {
      if (escaped) {
        escaped = false;
      } else if (ch === "\\") {
        escaped = true;
      } else if (ch === quoteChar) {
        quoteChar = null;
      }
      result += " ";
      continue;
    }

    if (ch === "/" && next === "/") {
      break;
    }

    if (ch === "'" || ch === '"' || ch === "`") {
      quoteChar = ch;
      result += " ";
      continue;
    }

    result += ch;
  }

  return result;
}

function isUnclosedStringLiteral(beforeCursor: string): boolean {
  let quoteChar: "'" | '"' | "`" | null = null;
  let escaped = false;

  for (let i = 0; i < beforeCursor.length; i += 1) {
    const ch = beforeCursor[i];
    if (escaped) {
      escaped = false;
      continue;
    }
    if (ch === "\\") {
      escaped = true;
      continue;
    }
    if (quoteChar) {
      if (ch === quoteChar) {
        quoteChar = null;
      }
    } else if (ch === "'" || ch === '"' || ch === "`") {
      quoteChar = ch;
    }
  }

  return quoteChar !== null;
}

export class CodeAnalyzer {
  /**
   * Analyze the code context at a specific position.
   * Defaults to 1-based `line` and `column` to align with Monaco editor positions.
   */
  public analyzePosition(
    content: string,
    line: number,
    column: number,
    options: AnalyzePositionOptions = {},
  ): CodeContext {
    const oneBasedLine = options.oneBasedLine ?? true;
    const lines = content.split(/\r?\n/);

    const safeOneBasedLine = Math.max(
      1,
      Math.min(lines.length || 1, oneBasedLine ? Math.floor(line) : Math.floor(line) + 1),
    );
    const lineIndex = safeOneBasedLine - 1;

    const currentLine = lines[lineIndex] ?? "";
    const safeColZeroBased = Math.max(
      0,
      Math.min(currentLine.length, Math.floor(column) - 1),
    );

    const beforeCursor = currentLine.slice(0, safeColZeroBased);
    const afterCursor = currentLine.slice(safeColZeroBased);

    const indentMatch = currentLine.match(/^([ \t]*)/);
    const indentLevel = indentMatch ? indentMatch[1].length : 0;

    const isInString = isUnclosedStringLiteral(beforeCursor);
    const isInComment = !isInString && this.isInComment(beforeCursor, lines, lineIndex);
    const isNewLine = beforeCursor.trim() === "";
    const isAfterOpenBrace = !isInString && !isInComment && this.isAfterOpenBrace(lines, lineIndex);
    const isInFunction = this.isInFunction(lines, lineIndex);
    const isInClass = this.isInClass(lines, lineIndex);
    const lastNonEmptyLine = this.getLastNonEmptyLine(lines, lineIndex);

    const context: CodeContext = {
      line: safeOneBasedLine,
      column: safeColZeroBased + 1,
      currentLine,
      beforeCursor,
      afterCursor,
      indentLevel,
      isNewLine,
      isAfterOpenBrace,
      isInFunction,
      isInClass,
      isInComment,
      isInString,
      lastNonEmptyLine,
      shouldTrigger: false,
    };

    context.shouldTrigger = this.shouldTriggerSuggestion(context);
    return context;
  }

  /**
   * Determine whether inline code completion should trigger at the given context.
   */
  public shouldTriggerSuggestion(context: CodeContext): boolean {
    if (context.isInComment || context.isInString) {
      return false;
    }

    if (context.afterCursor.trim().length > 0) {
      return false;
    }

    if (context.isNewLine || context.isAfterOpenBrace) {
      return true;
    }

    const sanitizedBefore = stripStringsAndLineComments(context.beforeCursor);
    if (TRIGGER_PATTERNS.some((pattern) => pattern.test(sanitizedBefore))) {
      return true;
    }

    return this.isAfterLineComment(context.beforeCursor);
  }

  private isAfterOpenBrace(lines: string[], currentLineIndex: number): boolean {
    const currentSanitized = stripStringsAndLineComments(
      lines[currentLineIndex] ?? "",
    ).trim();
    if (currentSanitized.endsWith("{")) {
      return true;
    }

    for (let i = currentLineIndex - 1; i >= Math.max(0, currentLineIndex - 3); i -= 1) {
      const trimmed = stripStringsAndLineComments(lines[i] ?? "").trim();
      if (!trimmed) continue;
      return trimmed.endsWith("{");
    }

    return false;
  }

  private isInFunction(lines: string[], currentLineIndex: number): boolean {
    let braceBalance = 0;

    for (let i = currentLineIndex; i >= 0; i -= 1) {
      const sanitized = stripStringsAndLineComments(lines[i] ?? "");
      if (!sanitized.trim()) continue;

      const closes = (sanitized.match(/\}/g) || []).length;
      const opens = (sanitized.match(/\{/g) || []).length;

      braceBalance += closes - opens;

      if (braceBalance < 0 && FUNCTION_DECLARATION_REGEX.test(sanitized)) {
        return true;
      }

      if (braceBalance <= 0 && FUNCTION_DECLARATION_REGEX.test(sanitized)) {
        return true;
      }
    }

    return false;
  }

  private isInClass(lines: string[], currentLineIndex: number): boolean {
    for (let i = currentLineIndex; i >= 0; i -= 1) {
      const sanitized = stripStringsAndLineComments(lines[i] ?? "");
      if (CLASS_DECLARATION_REGEX.test(sanitized)) {
        return true;
      }
    }
    return false;
  }

  private isInComment(
    beforeCursor: string,
    lines: string[],
    currentLineIndex: number,
  ): boolean {
    const trimmedBefore = beforeCursor.trimStart();
    if (/^(\/\/|#|\/\*|\*)/.test(trimmedBefore)) {
      return true;
    }

    let inBlock = false;
    for (let i = 0; i <= currentLineIndex; i += 1) {
      const lineText = i === currentLineIndex ? beforeCursor : (lines[i] ?? "");
      for (let j = 0; j < lineText.length; j += 1) {
        if (!inBlock && lineText[j] === "/" && lineText[j + 1] === "*") {
          inBlock = true;
          j += 1;
        } else if (inBlock && lineText[j] === "*" && lineText[j + 1] === "/") {
          inBlock = false;
          j += 1;
        }
      }
    }

    return inBlock;
  }

  private isAfterLineComment(beforeCursor: string): boolean {
    return /\/\/\s*\S+.*$|#\s*\S+.*$/.test(beforeCursor.trim());
  }

  private getLastNonEmptyLine(lines: string[], currentLineIndex: number): string {
    for (let i = currentLineIndex - 1; i >= 0; i -= 1) {
      const trimmed = (lines[i] ?? "").trim();
      if (trimmed) return trimmed;
    }
    return "";
  }
}

export const codeAnalyzer = new CodeAnalyzer();