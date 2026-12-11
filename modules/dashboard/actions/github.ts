"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { currentUser } from "@/modules/auth/actions";
import {
  fetchGitHubRepositorySnapshot,
  parseGitHubRepoUrl,
} from "@/modules/github/lib/import-github-repo";

export interface OpenGitHubRepoResult {
  success: boolean;
  playgroundId?: string;
  error?: string;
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
        description: snapshot.description,
        template: snapshot.template,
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