"use client";

import React, {
  useEffect,
  useRef,
  useState,
  useCallback,
  forwardRef,
  useImperativeHandle,
} from "react";
import type { WebContainer, WebContainerProcess } from "@webcontainer/api";
import { Terminal } from "@xterm/xterm";
import { FitAddon } from "@xterm/addon-fit";
import { WebLinksAddon } from "@xterm/addon-web-links";
import { SearchAddon } from "@xterm/addon-search";
import "@xterm/xterm/css/xterm.css";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Search,
  Copy,
  Trash2,
  Download,
  Terminal as TerminalIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface TerminalProps {
  webcontainerUrl?: string;
  className?: string;
  theme?: "dark" | "light";
  webContainerInstance?: WebContainer | null;
}

export interface TerminalRef {
  writeToTerminal: (data: string) => void;
  clearTerminal: () => void;
  focusTerminal: () => void;
  runCommand: (command: string) => Promise<void>;
}

// Softer, lower-contrast palette: off-white text instead of pure white,
// muted ANSI colors, and a brand-yellow cursor/selection.
const TERMINAL_THEMES = {
  dark: {
    background: "#0C0C0E",
    foreground: "#E4E4E7",
    cursor: "#FFD700",
    cursorAccent: "#0C0C0E",
    selectionBackground: "rgba(255, 215, 0, 0.22)",
    black: "#3F3F46",
    red: "#F87171",
    green: "#4ADE80",
    yellow: "#FACC15",
    blue: "#60A5FA",
    magenta: "#C084FC",
    cyan: "#22D3EE",
    white: "#E4E4E7",
    brightBlack: "#71717A",
    brightRed: "#FCA5A5",
    brightGreen: "#86EFAC",
    brightYellow: "#FDE047",
    brightBlue: "#93C5FD",
    brightMagenta: "#D8B4FE",
    brightCyan: "#67E8F9",
    brightWhite: "#FAFAFA",
  },
  light: {
    background: "#FAFAFA",
    foreground: "#27272A",
    cursor: "#CA8A04",
    cursorAccent: "#FAFAFA",
    selectionBackground: "rgba(202, 138, 4, 0.22)",
    black: "#27272A",
    red: "#DC2626",
    green: "#16A34A",
    yellow: "#CA8A04",
    blue: "#2563EB",
    magenta: "#9333EA",
    cyan: "#0891B2",
    white: "#E4E4E7",
    brightBlack: "#71717A",
    brightRed: "#EF4444",
    brightGreen: "#22C55E",
    brightYellow: "#EAB308",
    brightBlue: "#3B82F6",
    brightMagenta: "#A855F7",
    brightCyan: "#06B6D4",
    brightWhite: "#FAFAFA",
  },
};

const TerminalComponent = forwardRef<TerminalRef, TerminalProps>(
  ({ className, theme = "dark", webContainerInstance }, ref) => {
    const terminalRef = useRef<HTMLDivElement>(null);
    const term = useRef<Terminal | null>(null);
    const fitAddon = useRef<FitAddon | null>(null);
    const searchAddon = useRef<SearchAddon | null>(null);
    const [searchTerm, setSearchTerm] = useState("");
    const [showSearch, setShowSearch] = useState(false);

    // Command line state
    const currentLine = useRef<string>("");
    const cursorPosition = useRef<number>(0);
    const commandHistory = useRef<string[]>([]);
    const historyIndex = useRef<number>(-1);
    const currentProcess = useRef<WebContainerProcess | null>(null);

    const isConnected = Boolean(webContainerInstance);
    const isDark = theme === "dark";

    const writePrompt = useCallback(() => {
      if (term.current) {
        term.current.write("\r\n$ ");
        currentLine.current = "";
        cursorPosition.current = 0;
      }
    }, []);

    const clearTerminal = useCallback(() => {
      if (term.current) {
        term.current.clear();
        term.current.writeln("🚀  WebContainer Terminal");
        writePrompt();
      }
    }, [writePrompt]);


    const executeCommand = useCallback(
      async (command: string) => {
        if (!webContainerInstance || !term.current) return;

        const trimmed = command.trim();
        if (
          trimmed &&
          commandHistory.current[commandHistory.current.length - 1] !== command
        ) {
          commandHistory.current.push(command);
        }
        historyIndex.current = -1;

        try {
          if (trimmed === "clear") {
            term.current.clear();
            writePrompt();
            return;
          }

          if (trimmed === "history") {
            commandHistory.current.forEach((cmd, index) => {
              term.current?.writeln(`  ${index + 1}  ${cmd}`);
            });
            writePrompt();
            return;
          }

          if (trimmed === "help") {
            term.current.writeln("\r\nAvailable built-in commands: clear, history, help");
            term.current.writeln("Other commands are executed inside the WebContainer.");
            writePrompt();
            return;
          }

          if (!trimmed) {
            writePrompt();
            return;
          }

          const parts = trimmed.split(/\s+/);
          const cmd = parts[0];
          const args = parts.slice(1);

          term.current.writeln("");
          const process = await webContainerInstance.spawn(cmd, args, {
            terminal: {
              cols: term.current.cols,
              rows: term.current.rows,
            },
          });

          currentProcess.current = process;

          void process.output.pipeTo(
            new WritableStream({
              write(data) {
                term.current?.write(data);
              },
            }),
          );

          await process.exit;
          currentProcess.current = null;
          writePrompt();
        } catch {
          if (term.current) {
            term.current.writeln(`\r\nCommand not found: ${command}`);
            writePrompt();
          }
          currentProcess.current = null;
        }
      },
      [webContainerInstance, writePrompt],
    );

    useImperativeHandle(
  ref,
  () => ({
    writeToTerminal: (data: string) => {
      term.current?.write(data);
    },
    clearTerminal: () => {
      clearTerminal();
    },
    focusTerminal: () => {
      term.current?.focus();
    },
    runCommand: async (command: string) => {
      if (!term.current) return;
      currentLine.current = "";
      cursorPosition.current = 0;
      term.current.write(`\r$ ${command}`);
      await executeCommand(command);
    },
  }),
  [clearTerminal, executeCommand],
);

    const handleTerminalInput = useCallback(
      (data: string) => {
        if (!term.current) return;

        switch (data) {
          case "\r": {
            void executeCommand(currentLine.current);
            break;
          }

          case "\u007F": {
            if (cursorPosition.current > 0) {
              currentLine.current =
                currentLine.current.slice(0, cursorPosition.current - 1) +
                currentLine.current.slice(cursorPosition.current);
              cursorPosition.current--;
              term.current.write("\b \b");
            }
            break;
          }

          case "\u0003": {
            if (currentProcess.current) {
              currentProcess.current.kill();
              currentProcess.current = null;
            }
            term.current.writeln("^C");
            writePrompt();
            break;
          }

          case "\u001b[A": {
            if (commandHistory.current.length > 0) {
              if (historyIndex.current === -1) {
                historyIndex.current = commandHistory.current.length - 1;
              } else if (historyIndex.current > 0) {
                historyIndex.current--;
              }

              const historyCommand =
                commandHistory.current[historyIndex.current];
              term.current.write(
                `\r$ ${" ".repeat(currentLine.current.length)}\r$ `,
              );
              term.current.write(historyCommand);
              currentLine.current = historyCommand;
              cursorPosition.current = historyCommand.length;
            }
            break;
          }

          case "\u001b[B": {
            if (historyIndex.current !== -1) {
              if (historyIndex.current < commandHistory.current.length - 1) {
                historyIndex.current++;
                const historyCommand =
                  commandHistory.current[historyIndex.current];
                term.current.write(
                  `\r$ ${" ".repeat(currentLine.current.length)}\r$ `,
                );
                term.current.write(historyCommand);
                currentLine.current = historyCommand;
                cursorPosition.current = historyCommand.length;
              } else {
                historyIndex.current = -1;
                term.current.write(
                  `\r$ ${" ".repeat(currentLine.current.length)}\r$ `,
                );
                currentLine.current = "";
                cursorPosition.current = 0;
              }
            }
            break;
          }

          default: {
            if (data >= " " || data === "\t") {
              currentLine.current =
                currentLine.current.slice(0, cursorPosition.current) +
                data +
                currentLine.current.slice(cursorPosition.current);
              cursorPosition.current++;
              term.current.write(data);
            }
            break;
          }
        }
      },
      [executeCommand, writePrompt],
    );

    const initializeTerminal = useCallback(() => {
      if (!terminalRef.current || term.current) return;

      const terminal = new Terminal({
        cursorBlink: true,
        cursorStyle: "bar",
        cursorWidth: 2,
        fontFamily:
          '"Fira Code", "JetBrains Mono", "Cascadia Code", "SF Mono", "Consolas", monospace',
        fontSize: 14,
        // Slightly heavier strokes than the default 400 for easier reading
        fontWeight: "500",
        fontWeightBold: "700",
        lineHeight: 1.35,
        letterSpacing: 0,
        theme: TERMINAL_THEMES[theme],
        allowTransparency: false,
        convertEol: true,
        scrollback: 1000,
        tabStopWidth: 4,
      });

      const fitAddonInstance = new FitAddon();
      const webLinksAddon = new WebLinksAddon();
      const searchAddonInstance = new SearchAddon();

      terminal.loadAddon(fitAddonInstance);
      terminal.loadAddon(webLinksAddon);
      terminal.loadAddon(searchAddonInstance);

      terminal.open(terminalRef.current);

      fitAddon.current = fitAddonInstance;
      searchAddon.current = searchAddonInstance;
      term.current = terminal;

      terminal.onData(handleTerminalInput);

      const fitTimer = setTimeout(() => {
        fitAddonInstance.fit();
      }, 100);

      terminal.writeln("🚀  WebContainer Terminal");
      terminal.writeln("Type 'help' for available commands");
      writePrompt();

      return () => clearTimeout(fitTimer);
    }, [theme, handleTerminalInput, writePrompt]);

    const copyTerminalContent = useCallback(async () => {
      if (!term.current) return;
      const content = term.current.getSelection();
      if (!content || typeof navigator === "undefined" || !navigator.clipboard) {
        return;
      }

      try {
        await navigator.clipboard.writeText(content);
      } catch (error) {
        console.error("Failed to copy to clipboard:", error);
      }
    }, []);

    const downloadTerminalLog = useCallback(() => {
      if (!term.current) return;
      const buffer = term.current.buffer.active;
      let content = "";

      for (let i = 0; i < buffer.length; i++) {
        const line = buffer.getLine(i);
        if (line) {
          content += `${line.translateToString(true)}\n`;
        }
      }

      const blob = new Blob([content], { type: "text/plain" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `terminal-log-${new Date().toISOString().slice(0, 19)}.txt`;
      anchor.click();
      URL.revokeObjectURL(url);
    }, []);

    const searchInTerminal = useCallback((query: string) => {
      if (searchAddon.current && query) {
        searchAddon.current.findNext(query);
      }
    }, []);

    useEffect(() => {
      const cleanupFitTimer = initializeTerminal();
      let resizeTimer: ReturnType<typeof setTimeout> | null = null;

      const resizeObserver = new ResizeObserver(() => {
        if (resizeTimer) clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => {
          fitAddon.current?.fit();
        }, 100);
      });

      if (terminalRef.current) {
        resizeObserver.observe(terminalRef.current);
      }

      return () => {
        cleanupFitTimer?.();
        if (resizeTimer) clearTimeout(resizeTimer);
        resizeObserver.disconnect();
        if (currentProcess.current) {
          currentProcess.current.kill();
          currentProcess.current = null;
        }
        if (term.current) {
          term.current.dispose();
          term.current = null;
        }
      };
    }, [initializeTerminal]);

    useEffect(() => {
      if (webContainerInstance && term.current) {
        term.current.writeln("\r\n✅  Connected to WebContainer");
        writePrompt();
      }
    }, [webContainerInstance, writePrompt]);

    // Shared icon-button look for the toolbar
    const iconButtonClass = cn(
      "h-7 w-7 rounded-md p-0 transition-colors",
      isDark
        ? "text-zinc-400 hover:bg-white/10 hover:text-zinc-100"
        : "text-zinc-500 hover:bg-black/5 hover:text-zinc-900",
    );

    return (
      <div
        className={cn(
          "flex h-full flex-col overflow-hidden rounded-xl border shadow-sm",
          isDark ? "border-white/10" : "border-black/10",
          className,
        )}
        style={{ background: TERMINAL_THEMES[theme].background }}
      >
        {/* Header */}
        <div
          className={cn(
            "flex h-11 shrink-0 items-center justify-between gap-3 border-b px-3.5",
            isDark ? "border-white/6 bg-white/3" : "border-black/6 bg-black/2",
          )}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <div
              className={cn(
                "flex h-6 w-6 shrink-0 items-center justify-center rounded-md",
                isDark ? "bg-[#FFD700]/10 text-[#FFD700]" : "bg-yellow-600/10 text-yellow-700",
              )}
            >
              <TerminalIcon className="h-3.5 w-3.5" />
            </div>
            <span
              className={cn(
                "truncate text-[13px] font-medium",
                isDark ? "text-zinc-200" : "text-zinc-800",
              )}
            >
              Terminal
            </span>

            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium",
                isConnected
                  ? isDark
                    ? "bg-emerald-500/10 text-emerald-400"
                    : "bg-emerald-600/10 text-emerald-700"
                  : isDark
                    ? "bg-white/5 text-zinc-400"
                    : "bg-black/5 text-zinc-500",
              )}
            >
              <span
                className={cn(
                  "h-1.5 w-1.5 rounded-full",
                  isConnected ? "bg-emerald-400" : "animate-pulse bg-amber-400",
                )}
              />
              {isConnected ? "Connected" : "Connecting..."}
            </span>
          </div>

          <div className="flex items-center gap-0.5">
            {showSearch && (
              <Input
                autoFocus
                placeholder="Search output..."
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  searchInTerminal(e.target.value);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") searchInTerminal(searchTerm);
                  if (e.key === "Escape") setShowSearch(false);
                }}
                className={cn(
                  "mr-1 h-7 w-44 rounded-md border-0 px-2.5 text-xs shadow-none focus-visible:ring-1 focus-visible:ring-[#FFD700]/50",
                  isDark
                    ? "bg-white/5 text-zinc-200 placeholder:text-zinc-500"
                    : "bg-black/5 text-zinc-800 placeholder:text-zinc-500",
                )}
              />
            )}

            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setShowSearch((prev) => !prev)}
              aria-label="Toggle terminal search"
              aria-pressed={showSearch}
              className={cn(
                iconButtonClass,
                showSearch && (isDark ? "bg-white/10 text-[#FFD700]" : "bg-black/5 text-yellow-700"),
              )}
            >
              <Search className="h-3.5 w-3.5" />
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={copyTerminalContent}
              aria-label="Copy selected terminal output"
              className={iconButtonClass}
            >
              <Copy className="h-3.5 w-3.5" />
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={downloadTerminalLog}
              aria-label="Download terminal log"
              className={iconButtonClass}
            >
              <Download className="h-3.5 w-3.5" />
            </Button>

            <div
              className={cn(
                "mx-1 h-4 w-px",
                isDark ? "bg-white/10" : "bg-black/10",
              )}
            />

            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={clearTerminal}
              aria-label="Clear terminal"
              className={cn(
                iconButtonClass,
                "hover:bg-red-500/10 hover:text-red-400",
              )}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>

        {/* Terminal surface */}
        <div className="relative flex-1">
          <div
            ref={terminalRef}
            className={cn(
              "absolute inset-0 px-3.5 py-3",
              // Slim, unobtrusive scrollbar
              "[&_.xterm-viewport]:scrollbar-thin",
              "[&_.xterm-viewport::-webkit-scrollbar]:w-2",
              "[&_.xterm-viewport::-webkit-scrollbar-track]:bg-transparent",
              "[&_.xterm-viewport::-webkit-scrollbar-thumb]:rounded-full",
              isDark
                ? "[&_.xterm-viewport]:[scrollbar-color:rgba(255,255,255,0.15)_transparent] [&_.xterm-viewport::-webkit-scrollbar-thumb]:bg-white/15 hover:[&_.xterm-viewport::-webkit-scrollbar-thumb]:bg-white/25"
                : "[&_.xterm-viewport]:[scrollbar-color:rgba(0,0,0,0.2)_transparent] [&_.xterm-viewport::-webkit-scrollbar-thumb]:bg-black/20 hover:[&_.xterm-viewport::-webkit-scrollbar-thumb]:bg-black/30",
            )}
            style={{
              background: TERMINAL_THEMES[theme].background,
            }}
          />
        </div>
      </div>
    );
  },
);

TerminalComponent.displayName = "TerminalComponent";

export default TerminalComponent;