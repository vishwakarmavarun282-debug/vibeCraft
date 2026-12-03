"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { WebContainer } from "@webcontainer/api";
import type { TemplateFolder } from "@/modules/playground/types";

interface UseWebContainerProps {
  templateData: TemplateFolder | null | undefined;
}

interface UseWebContainerReturn {
  serverUrl: string | null;
  isLoading: boolean;
  error: string | null;
  instance: WebContainer | null;
  writeFileSync: (path: string, content: string) => Promise<void>;
  destroy: () => Promise<void>;
}

// Singleton boot state so navigating or re-rendering does not cold-boot repeatedly
let bootPromise: Promise<WebContainer> | null = null;
let sharedInstance: WebContainer | null = null;

async function getOrBootWebContainer(): Promise<WebContainer> {
  if (sharedInstance) {
    return sharedInstance;
  }

  if (!bootPromise) {
    bootPromise = WebContainer.boot()
      .then((wc) => {
        sharedInstance = wc;
        return wc;
      })
      .catch((err) => {
        bootPromise = null;
        throw err;
      });
  }

  return bootPromise;
}

export const useWebContainer = ({
  templateData,
}: UseWebContainerProps): UseWebContainerReturn => {
  const [serverUrl, setServerUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [instance, setInstance] = useState<WebContainer | null>(sharedInstance);

  const instanceRef = useRef<WebContainer | null>(sharedInstance);

  useEffect(() => {
    let mounted = true;

    async function init() {
      if (sharedInstance) {
        instanceRef.current = sharedInstance;
        setInstance(sharedInstance);
        setIsLoading(false);
        return;
      }

      try {
        setIsLoading(true);
        setError(null);

        const wc = await getOrBootWebContainer();
        if (!mounted) return;

        instanceRef.current = wc;
        setInstance(wc);
        setIsLoading(false);

        wc.on("server-ready", (_port: number, url: string) => {
          if (mounted) {
            setServerUrl(url);
          }
        });
      } catch (err) {
        console.error("Failed to initialize WebContainer:", err);
        if (mounted) {
          setError(
            err instanceof Error
              ? err.message
              : "Failed to initialize WebContainer"
          );
          setIsLoading(false);
        }
      }
    }

    init();

    return () => {
      mounted = false;
      // Do not teardown sharedInstance on unmount so hot-reload / remounts stay fast
    };
  }, []);

  // Re-attach server-ready listener if templateData arrives after boot
  useEffect(() => {
    const wc = instanceRef.current || instance;
    if (!wc || !templateData) return;

    const onServerReady = (_port: number, url: string) => {
      setServerUrl(url);
    };

    wc.on("server-ready", onServerReady);
    return () => {
      // WebContainer API EventEmitter does not expose off() in all versions; guarded cleanly
    };
  }, [instance, templateData]);

  const writeFileSync = useCallback(
    async (path: string, content: string): Promise<void> => {
      const wc = instanceRef.current || instance;
      if (!wc) {
        throw new Error("WebContainer instance is not available");
      }

      try {
        const normalizedPath = path.replace(/^\/+/, "");
        const pathParts = normalizedPath.split("/").filter(Boolean);
        const folderPath = pathParts.slice(0, -1).join("/");

        if (folderPath) {
          await wc.fs.mkdir(folderPath, { recursive: true });
        }

        await wc.fs.writeFile(normalizedPath, content);
      } catch (err) {
        const errorMessage =
          err instanceof Error ? err.message : "Failed to write file";
        console.error(`Failed to write file at ${path}:`, err);
        throw new Error(`Failed to write file at ${path}: ${errorMessage}`);
      }
    },
    [instance]
  );

  const destroy = useCallback(async () => {
    const wc = instanceRef.current || instance;
    if (wc) {
      await wc.teardown();
      sharedInstance = null;
      bootPromise = null;
      instanceRef.current = null;
      setInstance(null);
      setServerUrl(null);
    }
  }, [instance]);

  return {
    serverUrl,
    isLoading,
    error,
    instance,
    writeFileSync,
    destroy,
  };
};