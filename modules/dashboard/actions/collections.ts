"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { resolveDatabaseUserId } from "@/modules/auth/actions";
import type { CollectionSummary } from "@/modules/dashboard/actions/bulk";

const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/;

function assertObjectId(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return OBJECT_ID_REGEX.test(trimmed) ? trimmed : null;
}

export interface CollectionProjectItem {
  id: string;
  title: string;
  description: string | null;
  template: string;
  updatedAt: Date;
}

export interface CollectionDetail {
  id: string;
  name: string;
  description: string | null;
  createdAt: Date;
  updatedAt: Date;
  playgrounds: CollectionProjectItem[];
}

function revalidateCollectionPaths() {
  revalidatePath("/collections");
  revalidatePath("/dashboard");
  revalidatePath("/projects");
  revalidatePath("/repositories");
}

async function getSafeUserId(): Promise<string | null> {
  const rawId = await resolveDatabaseUserId();
  const safeId = assertObjectId(rawId);
  return safeId;
}

export async function getCollectionsWithProjects(): Promise<CollectionDetail[]> {
  try {
    const userId = await getSafeUserId();
    if (!userId) return [];

    return await db.collection.findMany({
      where: { userId },
      orderBy: { updatedAt: "desc" },
      include: {
        playgrounds: {
          orderBy: { updatedAt: "desc" },
          select: {
            id: true,
            title: true,
            description: true,
            template: true,
            updatedAt: true,
          },
        },
      },
    });
  } catch (error) {
    console.error("Error fetching collections:", error);
    return [];
  }
}

export async function getCollectionSummariesForUser(): Promise<CollectionSummary[]> {
  const collections = await getCollectionsWithProjects();
  return collections.map((col) => ({
    id: col.id,
    name: col.name,
    projectCount: col.playgrounds.length,
  }));
}

export async function createCollectionAction(data: {
  name: string;
  description?: string;
}): Promise<{
  success: boolean;
  error?: string;
  collectionId?: string;
  collection?: CollectionDetail;
}> {
  try {
    const userId = await getSafeUserId();
    if (!userId) {
      return {
        success: false,
        error: "Session user ID is invalid. Please sign out and sign in again.",
      };
    }

    const trimmedName = data.name.trim();
    if (!trimmedName) {
      return { success: false, error: "Collection name is required." };
    }

    const created = await db.collection.create({
      data: {
        name: trimmedName,
        description: data.description?.trim() || null,
        userId,
      },
      include: {
        playgrounds: {
          orderBy: { updatedAt: "desc" },
          select: {
            id: true,
            title: true,
            description: true,
            template: true,
            updatedAt: true,
          },
        },
      },
    });

    revalidateCollectionPaths();
    return {
      success: true,
      collectionId: created.id,
      collection: created,
    };
  } catch (error) {
    console.error("Error creating collection:", error);
    return { success: false, error: "Failed to create collection." };
  }
}

export async function renameCollectionAction(
  collectionId: string,
  data: { name: string; description?: string },
) {
  try {
    const userId = await getSafeUserId();
    const safeCollectionId = assertObjectId(collectionId);
    if (!userId || !safeCollectionId) {
      return { success: false, error: "Invalid request ID." };
    }

    const trimmedName = data.name.trim();
    if (!trimmedName) {
      return { success: false, error: "Collection name cannot be empty." };
    }

    await db.collection.updateMany({
      where: { id: safeCollectionId, userId },
      data: {
        name: trimmedName,
        description: data.description?.trim() || null,
      },
    });

    revalidateCollectionPaths();
    return { success: true };
  } catch (error) {
    console.error("Error updating collection:", error);
    return { success: false, error: "Failed to update collection." };
  }
}

export async function removeProjectFromCollectionAction(
  collectionId: string,
  playgroundId: string,
) {
  try {
    const userId = await getSafeUserId();
    const safeCollectionId = assertObjectId(collectionId);
    if (!userId || !safeCollectionId || !playgroundId.trim()) {
      return { success: false, error: "Invalid ID provided." };
    }

    const ownerCollection = await db.collection.findFirst({
      where: { id: safeCollectionId, userId },
      select: { id: true },
    });

    if (!ownerCollection) {
      return { success: false, error: "Collection not found." };
    }

    await db.playground.updateMany({
      where: {
        id: playgroundId.trim(),
        userId,
        collectionId: safeCollectionId,
      },
      data: {
        collectionId: null,
      },
    });

    revalidateCollectionPaths();
    return { success: true };
  } catch (error) {
    console.error("Error removing project from collection:", error);
    return { success: false, error: "Failed to remove project." };
  }
}

export async function deleteCollectionAction(collectionId: string) {
  try {
    const userId = await getSafeUserId();
    const safeCollectionId = assertObjectId(collectionId);
    if (!userId || !safeCollectionId) {
      return { success: false, error: "Invalid collection ID." };
    }

    await db.collection.deleteMany({
      where: { id: safeCollectionId, userId },
    });

    revalidateCollectionPaths();
    return { success: true };
  } catch (error) {
    console.error("Error deleting collection:", error);
    return { success: false, error: "Failed to delete collection." };
  }
}