"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FolderGit2, Loader2, Search } from "lucide-react";
import { toast } from "sonner";
import {
  openGitHubRepositoryByUrl,
  type RepositoryListItem,
} from "@/modules/dashboard/actions/github";

interface RepositoriesViewProps {
  initialRepositories: RepositoryListItem[];
}

export function RepositoriesView({ initialRepositories }: RepositoriesViewProps) {
  const router = useRouter();
  const [repoUrl, setRepoUrl] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const filteredRepositories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return initialRepositories;
    return initialRepositories.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        (item.description ?? "").toLowerCase().includes(q) ||
        item.template.toLowerCase().includes(q),
    );
  }, [initialRepositories, searchQuery]);

  const handleOpenRepo = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage(null);

    startTransition(async () => {
      const result = await openGitHubRepositoryByUrl(repoUrl);
      if (!result.success || !result.playgroundId) {
        const msg = result.error || "Failed to open repository.";
        setErrorMessage(msg);
        toast.error(msg);
        return;
      }

      toast.success("Opening repository in IDE...");
      router.push(`/playground/${result.playgroundId}`);
    });
  };

  return (
    <div className="flex w-full flex-col space-y-6 px-4 py-6">
      {/* Top URL Bar */}
      <form
        onSubmit={handleOpenRepo}
        className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 sm:flex-row sm:items-center"
      >
        <div className="flex flex-1 items-center gap-3">
          <FolderGit2 className="h-5 w-5 shrink-0 text-muted-foreground" />
          <input
            type="text"
            value={repoUrl}
            onChange={(e) => setRepoUrl(e.target.value)}
            placeholder="Enter GitHub repository URL to open"
            disabled={isPending}
            className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm outline-none transition-colors placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>
        <button
          type="submit"
          disabled={isPending || !repoUrl.trim()}
          className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:pointer-events-none disabled:opacity-50"
        >
          {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
          <span>{isPending ? "Opening..." : "Open repository"}</span>
        </button>
      </form>

      {errorMessage && (
        <p className="text-xs font-medium text-destructive">{errorMessage}</p>
      )}

      {/* Header + Search by name */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-xl font-semibold tracking-tight">Recent Repositories</h1>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by name"
            aria-label="Search by name"
            className="h-9 w-full rounded-md border border-input bg-background pl-9 pr-3 text-sm outline-none transition-colors placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>
      </div>

      {/* Repository Grid */}
      {filteredRepositories.length === 0 ? (
        <div className="rounded-xl border border-dashed py-12 text-center text-sm text-muted-foreground">
          No repositories found. Paste a GitHub repository URL above to import one.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredRepositories.map((repo) => (
            <Link
              key={repo.id}
              href={`/playground/${repo.id}`}
              className="flex flex-col justify-between rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/50 hover:bg-muted/20"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate font-semibold text-foreground">
                    {repo.title}
                  </span>
                  <span className="rounded bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                    {repo.template}
                  </span>
                </div>
                {repo.description && (
                  <p className="mt-1.5 line-clamp-2 text-xs text-muted-foreground">
                    {repo.description}
                  </p>
                )}
              </div>
              <p className="mt-4 text-xs text-muted-foreground">
                Updated {new Date(repo.updatedAt).toLocaleDateString()}
              </p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}