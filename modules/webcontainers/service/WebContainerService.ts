import { WebContainer, type FileSystemTree } from "@webcontainer/api";

type ServerReadyListener = (port: number, url: string) => void;

class WebContainerService {
  private static instance: WebContainerService | null = null;

  private webcontainerInstance: WebContainer | null = null;
  private bootPromise: Promise<WebContainer> | null = null;
  private mountPromise: Promise<void> | null = null;
  private mountedSignature: string | null = null;
  private activeUsers = 0;
  private teardownTimer: ReturnType<typeof setTimeout> | null = null;
  private serverReadyListeners = new Set<ServerReadyListener>();
  private unsubscribeNativeServerReady: (() => void) | null = null;

  private constructor() {}

  public static getInstance(): WebContainerService {
    if (!WebContainerService.instance) {
      WebContainerService.instance = new WebContainerService();
    }
    return WebContainerService.instance;
  }

  public async getWebContainer(): Promise<WebContainer> {
    if (typeof window === "undefined") {
      throw new Error("WebContainer can only be initialized in the browser.");
    }

    // Cancel pending teardown if a consumer re-attaches quickly (e.g., StrictMode / tab switch)
    if (this.teardownTimer) {
      clearTimeout(this.teardownTimer);
      this.teardownTimer = null;
    }

    this.activeUsers += 1;

    try {
      if (this.webcontainerInstance) {
        return this.webcontainerInstance;
      }

      if (!this.bootPromise) {
        this.bootPromise = WebContainer.boot()
          .then((instance) => {
            this.webcontainerInstance = instance;
            this.attachServerReadyBridge(instance);
            return instance;
          })
          .finally(() => {
            this.bootPromise = null;
          });
      }

      return await this.bootPromise;
    } catch (error) {
      this.activeUsers = Math.max(0, this.activeUsers - 1);
      throw error;
    }
  }

  private attachServerReadyBridge(instance: WebContainer): void {
    this.unsubscribeNativeServerReady?.();
    this.unsubscribeNativeServerReady = instance.on(
      "server-ready",
      (port, url) => {
        for (const listener of this.serverReadyListeners) {
          listener(port, url);
        }
      },
    );
  }

  public async mountFiles(
    files: FileSystemTree,
    options?: { force?: boolean; signature?: string },
  ): Promise<void> {
    const instance = await this.getWebContainer();
    const nextSignature =
      options?.signature ?? this.computeTreeSignature(files);

    if (
      !options?.force &&
      this.mountedSignature === nextSignature &&
      this.mountPromise
    ) {
      return this.mountPromise;
    }

    this.mountedSignature = nextSignature;
    this.mountPromise = instance.mount(files).catch((error) => {
      this.mountedSignature = null;
      this.mountPromise = null;
      throw error;
    });

    return this.mountPromise;
  }

  public async writeFile(filePath: string, content: string): Promise<void> {
    const instance = await this.getWebContainer();
    const normalizedPath = filePath.replace(/^\/+/, "");
    const lastSlash = normalizedPath.lastIndexOf("/");

    if (lastSlash > 0) {
      const dirPath = normalizedPath.slice(0, lastSlash);
      await instance.fs.mkdir(dirPath, { recursive: true });
    }

    await instance.fs.writeFile(normalizedPath, content);
  }

  public async spawn(
    command: string,
    args: string[] = [],
    options?: Parameters<WebContainer["spawn"]>[1],
  ) {
    const instance = await this.getWebContainer();
    return instance.spawn(command, args, options);
  }

  public onServerReady(callback: ServerReadyListener): () => void {
    this.serverReadyListeners.add(callback);

    // Replay the latest server URL if one is already running on the instance
    if (this.webcontainerInstance) {
      this.webcontainerInstance.on("server-ready", callback);
    }

    return () => {
      this.serverReadyListeners.delete(callback);
    };
  }

  public releaseInstance(gracePeriodMs = 250): void {
    this.activeUsers = Math.max(0, this.activeUsers - 1);

    if (this.activeUsers > 0) {
      return;
    }

    if (this.teardownTimer) {
      clearTimeout(this.teardownTimer);
    }

    // Grace period avoids tearing down and rebooting during React StrictMode double-effects
    this.teardownTimer = setTimeout(() => {
      this.teardownTimer = null;
      if (this.activeUsers <= 0) {
        this.teardown();
      }
    }, gracePeriodMs);
  }

  public teardown(): void {
    if (this.teardownTimer) {
      clearTimeout(this.teardownTimer);
      this.teardownTimer = null;
    }

    this.unsubscribeNativeServerReady?.();
    this.unsubscribeNativeServerReady = null;
    this.serverReadyListeners.clear();

    if (this.webcontainerInstance) {
      this.webcontainerInstance.teardown();
      this.webcontainerInstance = null;
    }

    this.mountPromise = null;
    this.mountedSignature = null;
    this.bootPromise = null;
    this.activeUsers = 0;
  }

  private computeTreeSignature(files: FileSystemTree): string {
    try {
      return JSON.stringify(files);
    } catch {
      return String(Date.now());
    }
  }
}

const webContainerService = WebContainerService.getInstance();
export default webContainerService;