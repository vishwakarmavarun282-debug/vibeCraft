"use server";

import { resolveDatabaseUserId } from "@/modules/auth/actions";
import { db } from "@/lib/db";
import { Prisma, Templates } from "@prisma/client";
import { revalidatePath } from "next/cache";

function revalidateWorkspacePaths() {
  revalidatePath("/dashboard");
  revalidatePath("/projects");
  revalidatePath("/repositories");
  revalidatePath("/collections");
}

export const createPlayground = async (data: {
  title: string;
  template: Templates;
  description: string;
}) => {
  const { template, title, description } = data;

  const userId = await resolveDatabaseUserId();
  if (!userId) return null;

  try {
    const playground = await db.playground.create({
      data: {
        title,
        description,
        template,
        isGitHubRepo: false,
        userId,
      },
    });
    revalidateWorkspacePaths();
    return playground;
  } catch (error) {
    console.log(error);
    return null;
  }
};

export const getAllPlaygroundForUser = async () => {
  const userId = await resolveDatabaseUserId();
  if (!userId) return [];

  try {
    const playground = await db.playground.findMany({
      where: {
        userId,
      },
      orderBy: {
        updatedAt: "desc",
      },
      include: {
        user: true,
      },
    });
    return playground;
  } catch (error) {
    console.log(error);
    return [];
  }
};

export const getStarterProjectsForUser = async () => {
  const userId = await resolveDatabaseUserId();
  if (!userId) return [];

  try {
    return await db.playground.findMany({
      where: {
        userId,
        NOT: {
          isGitHubRepo: true,
        },
      },
      orderBy: {
        updatedAt: "desc",
      },
      include: {
        user: true,
      },
    });
  } catch (error) {
    console.error("Error fetching starter projects:", error);
    return [];
  }
};

export const getGitHubRepositoriesForUser = async () => {
  const userId = await resolveDatabaseUserId();
  if (!userId) return [];

  try {
    return await db.playground.findMany({
      where: {
        userId,
        isGitHubRepo: true,
      },
      orderBy: {
        updatedAt: "desc",
      },
      include: {
        user: true,
      },
    });
  } catch (error) {
    console.error("Error fetching GitHub repositories:", error);
    return [];
  }
};

export const deleteProjectById = async (id: string) => {
  try {
    await db.playground.delete({
      where: { id },
    });
    revalidateWorkspacePaths();
  } catch (error) {
    console.log(error);
  }
};

export const editProjectById = async (
  id: string,
  data: { title: string; description: string },
) => {
  try {
    await db.playground.update({
      where: { id },
      data,
    });
    revalidateWorkspacePaths();
  } catch (error) {
    console.log(error);
  }
};

export const duplicateProjectById = async (id: string) => {
  try {
    const originalPlayground = await db.playground.findUnique({
      where: { id },
      include: { templateFiles: true },
    });

    if (!originalPlayground) {
      throw new Error("Original playground not found");
    }

    const firstTemplateFile = originalPlayground.templateFiles[0];

    const duplicatedPlayground = await db.playground.create({
      data: {
        title: `${originalPlayground.title} (Copy)`,
        description: originalPlayground.description,
        template: originalPlayground.template,
        isGitHubRepo: originalPlayground.isGitHubRepo,
        userId: originalPlayground.userId,
        ...(firstTemplateFile
          ? {
              templateFiles: {
                create: {
                  content: firstTemplateFile.content as Prisma.InputJsonValue,
                },
              },
            }
          : {}),
      },
    });

    revalidateWorkspacePaths();

    return duplicatedPlayground;
  } catch (error) {
    console.error("Error duplicating project:", error);
  }
};