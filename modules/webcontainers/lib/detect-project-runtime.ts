import type {
  TemplateFile,
  TemplateFolder,
  TemplateItem,
} from "@/modules/playground/lib/path-to-json";

export type ProjectRuntimeMode =
  | "node-web-app"
  | "static-html"
  | "node-cli"
  | "unsupported-runtime";

export type KnownTemplateKey =
  | "REACT"
  | "NEXTJS"
  | "EXPRESS"
  | "VUE"
  | "HONO"
  | "ANGULAR"
  | "PLAIN_JS"
  | "PLAIN_TS"
  | "STATIC";

export interface ProjectRuntimeProfile {
  mode: ProjectRuntimeMode;
  frameworkLabel: string;
  startScript: string | null;
  hasPackageJson: boolean;
  hasRootIndexHtml: boolean;
  entryFilePath: string | null;
  reason?: string;
}

function formatFileName(file: TemplateFile): string {
  return file.fileExtension
    ? `${file.filename}.${file.fileExtension}`
    : file.filename;
}

function collectFiles(
  folder: TemplateFolder,
  prefix = "",
  out: Array<{ path: string; content: string }> = [],
): Array<{ path: string; content: string }> {
  for (const item of folder.items as TemplateItem[]) {
    if ("folderName" in item) {
      const nextPrefix = prefix
        ? `${prefix}/${item.folderName}`
        : item.folderName;
      collectFiles(item, nextPrefix, out);
    } else {
      const name = formatFileName(item);
      out.push({
        path: prefix ? `${prefix}/${name}` : name,
        content: item.content,
      });
    }
  }
  return out;
}

const PREFERRED_ENTRY_FILES = [
  "README.md",
  "src/App.tsx",
  "src/App.jsx",
  "src/main.tsx",
  "src/main.jsx",
  "src/index.tsx",
  "src/index.js",
  "app/page.tsx",
  "pages/index.tsx",
  "index.html",
  "src/index.ts",
  "index.ts",
  "src/index.js",
  "index.js",
  "main.py",
  "app.py",
  "main.go",
  "src/main.rs",
  "package.json",
];

function pickEntryFile(
  byLowerPath: Map<string, { path: string; content: string }>,
  files: Array<{ path: string; content: string }>,
  templateHint?: string,
): string | null {
  if (templateHint === "STATIC") {
    const htmlMatch = byLowerPath.get("index.html");
    if (htmlMatch) return htmlMatch.path;
  }

  if (templateHint === "PLAIN_TS") {
    for (const candidate of ["src/index.ts", "index.ts", "src/main.ts"]) {
      const match = byLowerPath.get(candidate.toLowerCase());
      if (match) return match.path;
    }
  }

  if (templateHint === "PLAIN_JS") {
    for (const candidate of ["src/index.js", "index.js", "src/main.js"]) {
      const match = byLowerPath.get(candidate.toLowerCase());
      if (match) return match.path;
    }
  }

  for (const candidate of PREFERRED_ENTRY_FILES) {
    const match = byLowerPath.get(candidate.toLowerCase());
    if (match) {
      return match.path;
    }
  }

  return files.length > 0 ? files[0].path : null;
}

export function detectProjectRuntime(
  templateData: TemplateFolder,
  templateHint?: KnownTemplateKey | string,
): ProjectRuntimeProfile {
  const files = collectFiles(templateData);
  const byLowerPath = new Map(files.map((f) => [f.path.toLowerCase(), f]));
  const lowerPaths = [...byLowerPath.keys()];

  const entryFilePath = pickEntryFile(byLowerPath, files, templateHint);
  const rootPkg = byLowerPath.get("package.json");
  const rootHtml = byLowerPath.get("index.html");

  // 1. Explicit STATIC template or HTML/CSS/JS project without package.json
  if (templateHint === "STATIC" || (!rootPkg && rootHtml)) {
    return {
      mode: "static-html",
      frameworkLabel: "STATIC",
      startScript: null,
      hasPackageJson: Boolean(rootPkg),
      hasRootIndexHtml: Boolean(rootHtml),
      entryFilePath,
      reason: !rootHtml
        ? "Static project has no root index.html yet. Add an index.html file to preview in the browser."
        : undefined,
    };
  }

  // 2. Node / JS / TS project with root package.json
  if (rootPkg) {
    try {
      const parsed = JSON.parse(rootPkg.content) as {
        scripts?: Record<string, string>;
        dependencies?: Record<string, string>;
        devDependencies?: Record<string, string>;
      };

      const scripts = parsed.scripts ?? {};
      const deps = {
        ...(parsed.dependencies ?? {}),
        ...(parsed.devDependencies ?? {}),
      };

      const startScript = scripts.dev
        ? "dev"
        : scripts.start
          ? "start"
          : scripts.serve
            ? "serve"
            : scripts.preview
              ? "preview"
              : null;

      const hasTypeScript =
        Boolean(deps.typescript) ||
        Boolean(byLowerPath.get("tsconfig.json")) ||
        lowerPaths.some((p) => p.endsWith(".ts") || p.endsWith(".tsx"));

      let frameworkLabel =
        templateHint === "PLAIN_TS" || hasTypeScript
          ? "Plain TypeScript"
          : "Plain JavaScript";

      if (deps.next) frameworkLabel = "Next.js";
      else if (deps.vite) frameworkLabel = "Vite";
      else if (deps["react-scripts"] || deps.react) frameworkLabel = "React";
      else if (deps.vue || deps.nuxt) frameworkLabel = "Vue / Nuxt";
      else if (deps["@angular/core"]) frameworkLabel = "Angular";
      else if (deps.svelte) frameworkLabel = "Svelte";
      else if (deps.express || deps.hono || deps.fastify) {
        frameworkLabel = "Node Server / API";
      } else if (templateHint === "PLAIN_JS") {
        frameworkLabel = "Plain JavaScript";
      } else if (templateHint === "PLAIN_TS") {
        frameworkLabel = "Plain TypeScript";
      }

      const isTerminalOnlyTemplate =
        templateHint === "PLAIN_JS" || templateHint === "PLAIN_TS";

      const isBrowserOrServerFramework = Boolean(
        deps.next ||
          deps.vite ||
          deps["react-scripts"] ||
          deps.react ||
          deps.vue ||
          deps.nuxt ||
          deps["@angular/core"] ||
          deps.svelte ||
          deps.express ||
          deps.hono ||
          deps.fastify,
      );

      if (startScript && !isTerminalOnlyTemplate && isBrowserOrServerFramework) {
        return {
          mode: "node-web-app",
          frameworkLabel,
          startScript,
          hasPackageJson: true,
          hasRootIndexHtml: Boolean(rootHtml),
          entryFilePath,
        };
      }

      return {
        mode: "node-cli",
        frameworkLabel,
        startScript: null,
        hasPackageJson: true,
        hasRootIndexHtml: Boolean(rootHtml),
        entryFilePath,
        reason: isTerminalOnlyTemplate
          ? `${frameworkLabel} project runs in the terminal. Edit your files and run commands directly in the terminal.`
          : 'This project has a package.json without a "dev", "start", "serve", or "preview" script. You can edit files and run commands directly in the terminal.',
      };
    } catch {
      return {
        mode: "node-cli",
        frameworkLabel:
          templateHint === "PLAIN_TS"
            ? "Plain TypeScript (Invalid package.json)"
            : "JavaScript (Invalid package.json)",
        startScript: null,
        hasPackageJson: true,
        hasRootIndexHtml: Boolean(rootHtml),
        entryFilePath,
        reason:
          "Could not parse package.json. Fix any JSON syntax issues or run commands manually in the terminal.",
      };
    }
  }

  // 3. Standalone Plain TS / Plain JS files without package.json or root index.html
  if (templateHint === "PLAIN_TS" || lowerPaths.some((p) => p.endsWith(".ts"))) {
    return {
      mode: "node-cli",
      frameworkLabel: "Plain TypeScript",
      startScript: null,
      hasPackageJson: false,
      hasRootIndexHtml: Boolean(rootHtml),
      entryFilePath,
      reason:
        "Plain TypeScript project detected. Run your TypeScript file or add a package.json script to execute it in the terminal.",
    };
  }

  if (templateHint === "PLAIN_JS" || lowerPaths.some((p) => p.endsWith(".js"))) {
    return {
      mode: "node-cli",
      frameworkLabel: "Plain JavaScript",
      startScript: null,
      hasPackageJson: false,
      hasRootIndexHtml: Boolean(rootHtml),
      entryFilePath,
      reason:
        'Plain JavaScript project detected. Run "node <file>.js" in the terminal or add a start script in package.json.',
    };
  }

  // 4. Non-Node / Backend / Systems / Docs repository
  let frameworkLabel = "Non-Web / Custom Repository";
  if (
    lowerPaths.some(
      (p) =>
        p === "requirements.txt" ||
        p === "pyproject.toml" ||
        p.endsWith(".py"),
    )
  ) {
    frameworkLabel = "Python";
  } else if (lowerPaths.some((p) => p === "go.mod" || p.endsWith(".go"))) {
    frameworkLabel = "Go";
  } else if (lowerPaths.some((p) => p === "cargo.toml" || p.endsWith(".rs"))) {
    frameworkLabel = "Rust";
  } else if (
    lowerPaths.some(
      (p) => p === "pom.xml" || p === "build.gradle" || p.endsWith(".java"),
    )
  ) {
    frameworkLabel = "Java";
  }

  return {
    mode: "unsupported-runtime",
    frameworkLabel,
    startScript: null,
    hasPackageJson: false,
    hasRootIndexHtml: false,
    entryFilePath,
    reason: `Detected ${frameworkLabel}. Browser WebContainer runs Node.js & static web apps—all files are loaded in the editor for browsing and editing.`,
  };
}