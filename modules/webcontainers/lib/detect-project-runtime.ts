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
  for (const item of folder.items) {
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
  "index.ts",
  "index.js",
  "main.py",
  "app.py",
  "main.go",
  "src/main.rs",
  "package.json",
];

export function detectProjectRuntime(
  templateData: TemplateFolder,
): ProjectRuntimeProfile {
  const files = collectFiles(templateData);
  const byLowerPath = new Map(
    files.map((f) => [f.path.toLowerCase(), f]),
  );

  // Pick a sensible initial file to open automatically in the editor
  let entryFilePath: string | null = null;
  for (const candidate of PREFERRED_ENTRY_FILES) {
    const match = byLowerPath.get(candidate.toLowerCase());
    if (match) {
      entryFilePath = match.path;
      break;
    }
  }
  if (!entryFilePath && files.length > 0) {
    entryFilePath = files[0].path;
  }

  const rootPkg = byLowerPath.get("package.json");
  const rootHtml = byLowerPath.get("index.html");

  // 1. Node / JS / TS project with root package.json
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

      let frameworkLabel = "Node.js / JavaScript";
      if (deps.next) frameworkLabel = "Next.js";
      else if (deps.vite) frameworkLabel = "Vite";
      else if (deps["react-scripts"] || deps.react) frameworkLabel = "React";
      else if (deps.vue || deps.nuxt) frameworkLabel = "Vue / Nuxt";
      else if (deps["@angular/core"]) frameworkLabel = "Angular";
      else if (deps.svelte) frameworkLabel = "Svelte";
      else if (deps.express || deps.hono || deps.fastify) {
        frameworkLabel = "Node Server / API";
      }

      if (startScript) {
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
        reason:
          'This repository has a package.json without a "dev", "start", or "serve" web server script. You can edit files and run custom commands in the terminal below.',
      };
    } catch {
      return {
        mode: "node-cli",
        frameworkLabel: "JavaScript (Invalid package.json)",
        startScript: null,
        hasPackageJson: true,
        hasRootIndexHtml: Boolean(rootHtml),
        entryFilePath,
        reason:
          "Could not parse package.json. Fix any JSON syntax issues or run commands manually in the terminal.",
      };
    }
  }

  // 2. Static HTML / CSS / JS repository
  if (rootHtml) {
    return {
      mode: "static-html",
      frameworkLabel: "Static HTML / CSS / JS",
      startScript: null,
      hasPackageJson: false,
      hasRootIndexHtml: true,
      entryFilePath,
    };
  }

  // 3. Non-Node / Backend / Systems / Docs repository (Python, Go, Rust, Java, C++, etc.)
  const lowerPaths = [...byLowerPath.keys()];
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