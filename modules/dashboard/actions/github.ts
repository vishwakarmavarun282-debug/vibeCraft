"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { currentUser } from "@/modules/auth/actions";
import {
  fetchGitHubRepositorySnapshot,
  parseGitHubRepoUrl,
} from "@/modules/github/lib/import-github-repo";
import { detectProjectRuntime } from "@/modules/webcontainers/lib/detect-project-runtime";

export interface OpenGitHubRepoResult {
  success: boolean;
  playgroundId?: string;
  error?: string;
}

function withCanonicalRepoUrl(
  description: string | null | undefined,
  normalizedUrl: string,
): string {
  const cleaned = (description ?? "").trim();
  if (!cleaned) return `Imported from ${normalizedUrl}`;
  if (cleaned.toLowerCase().includes(normalizedUrl.toLowerCase())) {
    return cleaned;
  }
  return `${cleaned} (${normalizedUrl})`;
}

export async function openGitHubRepositoryByUrl(
  repoUrl: string,
): Promise<OpenGitHubRepoResult> {
  try {
    const user = await currentUser();
    if (!user?.id) {
      return {
        success: false,
        error: "You must be signed in to open a repository.",
      };
    }

    const parsed = parseGitHubRepoUrl(repoUrl);
    if (!parsed) {
      return {
        success: false,
        error:
          "Please enter a valid GitHub repository URL (e.g. https://github.com/owner/repo).",
      };
    }

    const snapshot = await fetchGitHubRepositorySnapshot(parsed);

    const detectedRuntime = detectProjectRuntime(snapshot.templateFolder);

    if (!snapshot.templateFolder.items.length) {
      return {
        success: false,
        error:
          "No files were imported from that repository. Check that the repository is public and non-empty, or set GITHUB_TOKEN in .env if GitHub rate-limited the request.",
      };
    }

    const created = await db.playground.create({
      data: {
        title: snapshot.title,
        description: withCanonicalRepoUrl(
          snapshot.description,
          parsed.normalizedUrl,
        ),
        template: snapshot.template,
        runtimeLabel: detectedRuntime.frameworkLabel,
        isGitHubRepo: true,
        userId: user.id,
        templateFiles: {
          create: {
            content: JSON.parse(JSON.stringify(snapshot.templateFolder)),
          },
        },
      },
      select: {
        id: true,
      },
    });

    revalidatePath("/dashboard");
    revalidatePath("/repositories");
    revalidatePath("/projects");

    return {
      success: true,
      playgroundId: created.id,
    };
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Something went wrong while opening the GitHub repository.";
    return {
      success: false,
      error: message,
    };
  }
}

function extractGitHubRepoSource(
  description: string | null,
  fallbackFolderName?: string,
) {
  if (description) {
    const urlMatch =
      /https?:\/\/(?:www\.)?github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+/i.exec(
        description,
      );
    if (urlMatch) {
      const parsed = parseGitHubRepoUrl(urlMatch[0]);
      if (parsed) return parsed;
    }

    const slugMatch = /\b([A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+)\b/.exec(
      description,
    );
    if (slugMatch) {
      const parsed = parseGitHubRepoUrl(slugMatch[1]);
      if (parsed) return parsed;
    }

    const parsedDirect = parseGitHubRepoUrl(description);
    if (parsedDirect) return parsedDirect;
  }

  if (fallbackFolderName) {
    const tokens = fallbackFolderName.split("/").filter(Boolean);
    if (tokens.length >= 2) {
      return parseGitHubRepoUrl(
        `${tokens[tokens.length - 2]}/${tokens[tokens.length - 1]}`,
      );
    }
  }

  return null;
}

export interface SyncGitHubRepoResult {
  success: boolean;
  error?: string;
}

export async function syncGitHubRepositoryById(
  playgroundId: string,
): Promise<SyncGitHubRepoResult> {
  try {
    const user = await currentUser();
    if (!user?.id) {
      return {
        success: false,
        error: "You must be signed in to sync a GitHub repository.",
      };
    }

    const existing = await db.playground.findFirst({
      where: {
        id: playgroundId,
        userId: user.id,
      },
      select: {
        id: true,
        title: true,
        description: true,
        isGitHubRepo: true,
        templateFiles: {
          select: {
            content: true,
          },
        },
      },
    });

    if (!existing) {
      return {
        success: false,
        error: "Project not found or you do not have permission to sync it.",
      };
    }

    if (!existing.isGitHubRepo) {
      return {
        success: false,
        error: "Only GitHub-imported projects can be synced from GitHub.",
      };
    }

    let folderName = existing.title;
    const rawFileContent = existing.templateFiles[0]?.content;
    if (rawFileContent) {
      try {
        const parsedContent =
          typeof rawFileContent === "string"
            ? JSON.parse(rawFileContent)
            : rawFileContent;
        if (
          parsedContent &&
          typeof parsedContent === "object" &&
          "folderName" in parsedContent &&
          typeof (parsedContent as { folderName?: unknown }).folderName ===
            "string"
        ) {
          folderName = (parsedContent as { folderName: string }).folderName;
        }
      } catch (error) {
        console.error("Error parsing the repo :", error);
      }
    }

    const parsedRepo = extractGitHubRepoSource(existing.description, folderName);
    if (!parsedRepo) {
      return {
        success: false,
        error:
          "Could not determine the GitHub repository URL for this project. Try re-importing it from the dashboard.",
      };
    }

    const snapshot = await fetchGitHubRepositorySnapshot(parsedRepo);
    if (!snapshot.templateFolder.items.length) {
      return {
        success: false,
        error: "No files were returned from GitHub during sync.",
      };
    }

    const detectedRuntime = detectProjectRuntime(snapshot.templateFolder);
    const serializedFolder = JSON.stringify(snapshot.templateFolder);

    await db.$transaction([
      db.playground.update({
        where: { id: existing.id },
        data: {
          title: snapshot.title,
          description: withCanonicalRepoUrl(
            snapshot.description,
            parsedRepo.normalizedUrl,
          ),
          template: snapshot.template,
          runtimeLabel: detectedRuntime.frameworkLabel,
          updatedAt: new Date(),
        },
      }),
      db.templateFile.upsert({
        where: { playgroundId: existing.id },
        update: { content: serializedFolder },
        create: {
          playgroundId: existing.id,
          content: serializedFolder,
        },
      }),
    ]);

    revalidatePath(`/playground/${existing.id}`);
    revalidatePath("/dashboard");
    revalidatePath("/projects");
    revalidatePath("/repositories");

    return { success: true };
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Failed to pull latest changes from GitHub.";
    return {
      success: false,
      error: message,
    };
  }
}

export interface RepositoryListItem {
  id: string;
  title: string;
  description: string | null;
  template: string;
  updatedAt: Date;
}

export async function getUserRepositories(): Promise<RepositoryListItem[]> {
  try {
    const user = await currentUser();
    if (!user?.id) return [];

    return await db.playground.findMany({
      where: {
        userId: user.id,
        isGitHubRepo: true,
      },
      orderBy: { updatedAt: "desc" },
      select: {
        id: true,
        title: true,
        description: true,
        template: true,
        updatedAt: true,
      },
    });
  } catch (error) {
    console.error("Failed to fetch user repositories:", error);
    return [];
  }
}
