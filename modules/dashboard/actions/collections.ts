"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { currentUser } from "@/modules/auth/actions";
import type { CollectionSummary } from "@/modules/dashboard/actions/bulk";

const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/;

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

async function resolveValidUserObjectId(): Promise<string | null> {
  const user = await currentUser();
  if (!user) return null;

  if (user.id && OBJECT_ID_REGEX.test(user.id)) {
    return user.id;
  }

  if (user.email) {
    const dbUser = await db.user.findUnique({
      where: { email: user.email },
      select: { id: true },
    });
    if (dbUser?.id && OBJECT_ID_REGEX.test(dbUser.id)) {
      return dbUser.id;
    }
  }

  return null;
}

export async function getCollectionsWithProjects(): Promise<CollectionDetail[]> {
  try {
    const userId = await resolveValidUserObjectId();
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
}) {
  try {
    const userId = await resolveValidUserObjectId();
    if (!userId) {
      return { success: false, error: "You must be signed in." };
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
    });

    revalidateCollectionPaths();
    return { success: true, collectionId: created.id };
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
    const userId = await resolveValidUserObjectId();
    if (!userId) {
      return { success: false, error: "You must be signed in." };
    }

    const trimmedName = data.name.trim();
    if (!trimmedName) {
      return { success: false, error: "Collection name cannot be empty." };
    }

    await db.collection.updateMany({
      where: { id: collectionId, userId },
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
    const userId = await resolveValidUserObjectId();
    if (!userId) {
      return { success: false, error: "You must be signed in." };
    }

    const ownerCollection = await db.collection.findFirst({
      where: { id: collectionId, userId },
      select: { id: true },
    });

    if (!ownerCollection) {
      return { success: false, error: "Collection not found." };
    }

    await db.playground.updateMany({
      where: {
        id: playgroundId,
        userId,
        collectionId,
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
    const userId = await resolveValidUserObjectId();
    if (!userId) {
      return { success: false, error: "You must be signed in." };
    }

    await db.collection.deleteMany({
      where: { id: collectionId, userId },
    });

    revalidateCollectionPaths();
    return { success: true };
  } catch (error) {
    console.error("Error deleting collection:", error);
    return { success: false, error: "Failed to delete collection." };
  }
}