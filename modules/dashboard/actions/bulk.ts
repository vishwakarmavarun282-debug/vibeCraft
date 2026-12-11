"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { resolveDatabaseUserId } from "@/modules/auth/actions";

export async function bulkDeleteProjectsByIds(projectIds: string[]) {
  const userId = await resolveDatabaseUserId();
  if (!userId || projectIds.length === 0) {
    return { success: false, error: "No projects selected." };
  }

  try {
    await db.playground.deleteMany({
      where: {
        id: { in: projectIds },
        userId,
      },
    });

    revalidatePath("/dashboard");
    revalidatePath("/projects");
    revalidatePath("/repositories");
    revalidatePath("/collections");
    return { success: true };
  } catch (error) {
    console.error("Error bulk deleting projects:", error);
    return { success: false, error: "Failed to delete selected projects." };
  }
}

export interface CollectionSummary {
  id: string;
  name: string;
  projectCount: number;
}

export async function getUserCollections(): Promise<CollectionSummary[]> {
  const userId = await resolveDatabaseUserId();
  if (!userId) return [];

  try {
    const collections = await (db as unknown as {
      collection?: {
        findMany: (args: unknown) => Promise<
          Array<{
            id: string;
            name: string;
            _count?: { playgrounds?: number; items?: number };
          }>
        >;
      };
    }).collection?.findMany({
      where: { userId },
      orderBy: { updatedAt: "desc" },
      select: {
        id: true,
        name: true,
        _count: {
          select: { playgrounds: true },
        },
      },
    });

    if (!collections) return [];

    return collections.map((col) => ({
      id: col.id,
      name: col.name,
      projectCount: col._count?.playgrounds ?? col._count?.items ?? 0,
    }));
  } catch {
    return [];
  }
}

export async function addProjectsToCollection(params: {
  projectIds: string[];
  collectionId?: string;
  newCollectionName?: string;
}) {
  const userId = await resolveDatabaseUserId();
  if (!userId || params.projectIds.length === 0) {
    return { success: false, error: "Select at least one project." };
  }

  try {
    const dbAny = db as unknown as {
      collection?: {
        create: (args: unknown) => Promise<{ id: string; name: string }>;
        update: (args: unknown) => Promise<{ id: string; name: string }>;
      };
    };

    if (!dbAny.collection) {
      return {
        success: false,
        error:
          "Collection model is not configured in Prisma schema yet. Add a Collection model to store project groups.",
      };
    }

    if (params.newCollectionName?.trim()) {
      const created = await dbAny.collection.create({
        data: {
          name: params.newCollectionName.trim(),
          userId,
          playgrounds: {
            connect: params.projectIds.map((id) => ({ id })),
          },
        },
      });

      revalidatePath("/dashboard");
      revalidatePath("/projects");
      revalidatePath("/repositories");
      revalidatePath("/collections");
      return { success: true, collectionName: created.name };
    }

    if (params.collectionId) {
      const updated = await dbAny.collection.update({
        where: { id: params.collectionId },
        data: {
          playgrounds: {
            connect: params.projectIds.map((id) => ({ id })),
          },
        },
      });

      revalidatePath("/dashboard");
      revalidatePath("/projects");
      revalidatePath("/repositories");
      revalidatePath("/collections");
      return { success: true, collectionName: updated.name };
    }

    return { success: false, error: "Choose or create a collection." };
  } catch (error) {
    console.error("Error adding projects to collection:", error);
    return { success: false, error: "Failed to add projects to collection." };
  }
}