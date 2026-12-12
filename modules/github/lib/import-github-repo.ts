import type {
  TemplateFile,
  TemplateFolder,
  TemplateItem,
} from "@/modules/playground/lib/path-to-json";

export interface ParsedGitHubRepo {
  owner: string;
  repo: string;
  fullName: string;
  normalizedUrl: string;
}

interface GitHubRepoResponse {
  name: string;
  full_name: string;
  description: string | null;
  default_branch: string;
  language: string | null;
  updated_at: string;
}

interface GitHubTreeItem {
  path?: string;
  mode?: string;
  type?: "blob" | "tree" | string;
  sha?: string;
  size?: number;
  url?: string;
}

interface GitHubTreeResponse {
  tree?: GitHubTreeItem[];
  truncated?: boolean;
}

interface GitHubBlobResponse {
  content?: string;
  encoding?: string;
}

const MAX_FILES_TO_IMPORT = 150;
const MAX_FILE_SIZE_BYTES = 250_000;

const IGNORED_PATH_SEGMENTS = new Set([
  ".git",
  "node_modules",
  ".next",
  "dist",
  "build",
  ".turbo",
  ".vercel",
  ".nuxt",
  ".output",
  "coverage",
  "__pycache__",
  ".venv",
  "venv",
]);

function shouldIgnoreRepoPath(filePath: string): boolean {
  const segments = filePath.split("/").filter(Boolean);
  return segments.some((seg) => IGNORED_PATH_SEGMENTS.has(seg));
}

export function parseGitHubRepoUrl(rawInput: string): ParsedGitHubRepo | null {
  const trimmed = rawInput.trim().replace(/\.git$/i, "").replace(/\/+$/, "");
  if (!trimmed) return null;

  // Match "owner/repo" shorthand
  const shorthandMatch = /^([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)$/.exec(trimmed);
  if (shorthandMatch) {
    const [, owner, repo] = shorthandMatch;
    return {
      owner,
      repo,
      fullName: `${owner}/${repo}`,
      normalizedUrl: `https://github.com/${owner}/${repo}`,
    };
  }

  // Match full GitHub URL
  try {
    const url = new URL(trimmed);
    const hostname = url.hostname.toLowerCase();
    if (hostname !== "github.com" && hostname !== "www.github.com") {
      return null;
    }

    const parts = url.pathname.split("/").filter(Boolean);
    if (parts.length < 2) return null;

    const owner = parts[0];
    const repo = parts[1].replace(/\.git$/i, "");
    if (!owner || !repo) return null;

    return {
      owner,
      repo,
      fullName: `${owner}/${repo}`,
      normalizedUrl: `https://github.com/${owner}/${repo}`,
    };
  } catch {
    return null;
  }
}

function splitFileNameAndExt(fileName: string): {
  filename: string;
  fileExtension: string;
} {
  const lastDot = fileName.lastIndexOf(".");
  if (lastDot <= 0) {
    return { filename: fileName, fileExtension: "" };
  }
  return {
    filename: fileName.slice(0, lastDot),
    fileExtension: fileName.slice(lastDot + 1),
  };
}

function insertFileIntoTree(
  rootItems: TemplateItem[],
  filePath: string,
  content: string,
): void {
  const segments = filePath.split("/").filter(Boolean);
  if (segments.length === 0) return;

  const fileName = segments[segments.length - 1];
  const folderSegments = segments.slice(0, -1);
  const { filename, fileExtension } = splitFileNameAndExt(fileName);

  let currentItems = rootItems;

  for (const folderName of folderSegments) {
    let existingFolder = currentItems.find(
      (entry): entry is TemplateFolder =>
        "folderName" in entry && entry.folderName === folderName,
    );

    if (!existingFolder) {
      existingFolder = {
        folderName,
        items: [],
      };
      currentItems.push(existingFolder);
    }

    currentItems = existingFolder.items;
  }

  const templateFile: TemplateFile = {
    filename,
    fileExtension,
    content,
  };

  currentItems.push(templateFile);
}

function decodeBase64Utf8(base64Content: string): string {
  const cleaned = base64Content.replace(/\n/g, "");
  return Buffer.from(cleaned, "base64").toString("utf-8");
}

function inferTemplateFromRepo(
  language: string | null,
  paths: string[],
  rootPackageJsonContent?: string,
): "REACT" | "NEXTJS" | "EXPRESS" | "VUE" | "HONO" | "ANGULAR" {
  const lowerPaths = paths.map((p) => p.toLowerCase());

  if (rootPackageJsonContent) {
    try {
      const pkg = JSON.parse(rootPackageJsonContent) as {
        dependencies?: Record<string, string>;
        devDependencies?: Record<string, string>;
      };
      const deps = {
        ...(pkg.dependencies ?? {}),
        ...(pkg.devDependencies ?? {}),
      };
      if (deps.next) return "NEXTJS";
      if (deps["@angular/core"]) return "ANGULAR";
      if (deps.vue || deps.nuxt) return "VUE";
      if (deps.hono) return "HONO";
      if (deps.express) return "EXPRESS";
      if (deps.react || deps.vite) return "REACT";
    } catch {
      // Fall back to file-path detection
    }
  }

  if (
    lowerPaths.some(
      (p) =>
        p === "next.config.ts" ||
        p === "next.config.mjs" ||
        p === "next.config.js",
    )
  ) {
    return "NEXTJS";
  }
  if (lowerPaths.some((p) => p === "angular.json")) {
    return "ANGULAR";
  }
  if (lowerPaths.some((p) => p.endsWith(".vue"))) {
    return "VUE";
  }

  switch (language?.toLowerCase()) {
    case "typescript":
    case "javascript":
    default:
      return "REACT";
  }
}

export async function fetchGitHubRepositorySnapshot(parsed: ParsedGitHubRepo): Promise<{
  title: string;
  description: string;
  template: "REACT" | "NEXTJS" | "EXPRESS" | "VUE" | "HONO" | "ANGULAR";
  templateFolder: TemplateFolder;
  updatedAt: string;
}> {
  const headers: HeadersInit = {
    Accept: "application/vnd.github+json",
    "User-Agent": "VibeCraft-Playground",
  };

  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }

  const repoRes = await fetch(
    `https://api.github.com/repos/${parsed.owner}/${parsed.repo}`,
    { headers, cache: "no-store" },
  );

  if (!repoRes.ok) {
    if (repoRes.status === 404) {
      throw new Error(
        `Repository "${parsed.fullName}" was not found or is private without access.`,
      );
    }
    throw new Error(`Failed to fetch repository metadata (${repoRes.status}).`);
  }

  const repoData = (await repoRes.json()) as GitHubRepoResponse;
  const branch = repoData.default_branch || "main";

  const treeRes = await fetch(
    `https://api.github.com/repos/${parsed.owner}/${parsed.repo}/git/trees/${encodeURIComponent(branch)}?recursive=1`,
    { headers, cache: "no-store" },
  );

  if (!treeRes.ok) {
    throw new Error(`Failed to load repository file tree (${treeRes.status}).`);
  }

  const treeData = (await treeRes.json()) as GitHubTreeResponse;
  const blobs = (treeData.tree ?? [])
    .filter(
      (
        item,
      ): item is Required<Pick<GitHubTreeItem, "path" | "type" | "sha">> &
        GitHubTreeItem =>
        item.type === "blob" &&
        typeof item.path === "string" &&
        typeof item.sha === "string" &&
        !shouldIgnoreRepoPath(item.path) &&
        (item.size ?? 0) <= MAX_FILE_SIZE_BYTES,
    )
    .slice(0, MAX_FILES_TO_IMPORT);

  const rootItems: TemplateItem[] = [];
  const importedPaths: string[] = [];
  let rootPackageJsonContent: string | undefined;

  // Fetch file contents in small concurrent batches
  const batchSize = 10;
  for (let i = 0; i < blobs.length; i += batchSize) {
    const batch = blobs.slice(i, i + batchSize);
    await Promise.all(
      batch.map(async (blob) => {
        try {
          const blobRes = await fetch(
            `https://api.github.com/repos/${parsed.owner}/${parsed.repo}/git/blobs/${blob.sha}`,
            { headers, cache: "no-store" },
          );
          if (!blobRes.ok) return;

          const blobJson = (await blobRes.json()) as GitHubBlobResponse;
          if (!blobJson.content) return;

          const decoded =
            blobJson.encoding === "base64"
              ? decodeBase64Utf8(blobJson.content)
              : blobJson.content;

          // Skip binary files containing null bytes
          if (decoded.includes("\u0000")) return;

          if (blob.path.toLowerCase() === "package.json") {
            rootPackageJsonContent = decoded;
          }

          insertFileIntoTree(rootItems, blob.path, decoded);
          importedPaths.push(blob.path);
        } catch {
          // Ignore individual unreadable blobs
        }
      }),
    );
  }

  return {
    title: repoData.name || parsed.repo,
    description:
      repoData.description || `Imported from ${parsed.normalizedUrl}`,
    template: inferTemplateFromRepo(
      repoData.language,
      importedPaths,
      rootPackageJsonContent,
    ),
    templateFolder: {
      folderName: repoData.name || parsed.repo,
      items: rootItems,
    },
    updatedAt: repoData.updated_at,
  };
}