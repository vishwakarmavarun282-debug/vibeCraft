"use client";

import { useState, useCallback, useEffect } from "react";
import { toast } from "sonner";
import { TemplateFolder } from "../lib/path-to-json";
import { getPlaygroundById, SaveUpdatedCode } from "../actions";

interface PlaygroundData {
  id: string;
  title?: string;
  isGitHubRepo?: boolean;
  runtimeLabel?: string | null;
  [key: string]: unknown;
}

interface LoadPlaygroundOptions {
  silent?: boolean;
}

interface UsePlaygroundReturn {
  playgroundData: PlaygroundData | null;
  templateData: TemplateFolder | null;
  isLoading: boolean;
  error: string | null;
  loadPlayground: (options?: LoadPlaygroundOptions) => Promise<void>;
  reloadPlayground: (options?: LoadPlaygroundOptions) => Promise<void>;
  saveTemplateData: (data: TemplateFolder) => Promise<void>;
}

function normalizeTemplateFolder(
  raw: unknown,
  fallbackName = "Root",
): TemplateFolder | null {
  let parsed: unknown = raw;

  if (typeof parsed === "string") {
    try {
      parsed = JSON.parse(parsed);
    } catch {
      return null;
    }
  }

  if (!parsed || typeof parsed !== "object") {
    return null;
  }

  if (
    "folderName" in parsed &&
    typeof (parsed as { folderName?: unknown }).folderName === "string" &&
    Array.isArray((parsed as { items?: unknown }).items)
  ) {
    return parsed as TemplateFolder;
  }

  if (Array.isArray(parsed)) {
    return {
      folderName: fallbackName,
      items: parsed,
    };
  }

  if (
    "items" in parsed &&
    Array.isArray((parsed as { items?: unknown }).items)
  ) {
    return {
      folderName: fallbackName,
      items: (parsed as { items: TemplateFolder["items"] }).items,
    };
  }

  return null;
}

export const usePlayground = (id: string): UsePlaygroundReturn => {
  const [playgroundData, setPlaygroundData] = useState<PlaygroundData | null>(
    null,
  );
  const [templateData, setTemplateData] = useState<TemplateFolder | null>(
    null,
  );
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadPlayground = useCallback(
    async (options?: LoadPlaygroundOptions) => {
      if (!id) return;
      const silent = options?.silent ?? false;

      try {
        setIsLoading(true);
        setError(null);

        const data = await getPlaygroundById(id);

        if (data && typeof data === "object" && "id" in data) {
          setPlaygroundData(data as PlaygroundData);
        } else if (data && typeof data === "object") {
          setPlaygroundData({ ...(data as Record<string, unknown>), id });
        }

        const templateFiles =
          data && typeof data === "object" && "templateFiles" in data
            ? (data.templateFiles as Array<{ content?: unknown }> | undefined)
            : undefined;
        const rawContent = templateFiles?.[0]?.content;
        const savedFolder = normalizeTemplateFolder(
          rawContent,
          typeof (data as { title?: unknown })?.title === "string"
            ? (data as { title: string }).title
            : "Root",
        );

        if (savedFolder && savedFolder.items.length > 0) {
          setTemplateData(savedFolder);
          if (!silent) {
            toast.success("Playground loaded successfully");
          }
          return;
        }

        const res = await fetch(`/api/template/${id}`);
        if (!res.ok) throw new Error(`Failed to load template: ${res.status}`);

        const templatesRes = await res.json();
        if (
          templatesRes.templateJson &&
          Array.isArray(templatesRes.template)
        ) {
          setTemplateData({
            folderName: "Root",
            items: templatesRes.templateJson,
          });
        } else {
          setTemplateData(
            templatesRes.templateJson || {
              folderName: "Root",
              items: [],
            },
          );
        }
        if (!silent) {
          toast.success("Template loaded successfully");
        }
      } catch (err) {
        console.error("Error loading playground", err);
        setError("Failed to load playground data");
        toast.error("Failed to load playground data");
      } finally {
        setIsLoading(false);
      }
    },
    [id],
  );

  const saveTemplateData = useCallback(
    async (data: TemplateFolder) => {
      try {
        await SaveUpdatedCode(id, data);
        setTemplateData(data);
        toast.success("Changes saved successfully");
      } catch (err) {
        console.error("Error saving template data:", err);
        toast.error("Failed to save changes");
        throw err;
      }
    },
    [id],
  );

  useEffect(() => {
    void loadPlayground();
  }, [loadPlayground]);

  return {
    playgroundData,
    templateData,
    isLoading,
    error,
    loadPlayground,
    reloadPlayground: loadPlayground,
    saveTemplateData,
  };
};
/*
```[cite: 12]

Also make sure `getPlaygroundById` in `modules/playground/actions/index.ts` selects `isGitHubRepo: true` (and `runtimeLabel: true` if added to Prisma) so `playgroundData?.isGitHubRepo` is available on the client in `app/playground/[id]/page.tsx` to show or hide the **Sync GitHub** button[cite: 8, 12].

How would you like to proceed—wiring the **Sync GitHub** button into `app/playground/[id]/page.tsx`, or moving straight to **Step 3: Subfolder-Rooted & Monorepo Repositories**?
*/