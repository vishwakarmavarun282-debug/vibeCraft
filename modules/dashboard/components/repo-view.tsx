"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import { ArrowUpRight, Clock, FolderGit2, Loader2, Search } from "lucide-react";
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
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-2 pb-16 pt-4 md:px-6">
      {/* Page header */}
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          Repositories
        </h1>
        <p className="text-sm text-muted-foreground">
          Import a GitHub repository or jump back into one you&apos;ve opened
          before.
        </p>
      </header>

      {/* Open repository card (mirrors the dashboard action cards) */}
      <section aria-label="Open a GitHub repository">
        <form
          onSubmit={handleOpenRepo}
          className="group/open flex flex-col gap-5 rounded-2xl border border-border/70 bg-card/40 p-5 transition-colors duration-200 focus-within:border-[#FFD700]/50 hover:border-[#FFD700]/30 sm:p-6"
        >
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-border/70 bg-muted/30">
              <FolderGit2 className="h-5 w-5 text-[#FFD700]" />
            </div>
            <div className="min-w-0">
              <h2 className="text-lg font-semibold leading-tight text-[#FFD700]">
                Open Github Repository
              </h2>
              <p className="text-sm text-muted-foreground">
                Paste a repository URL to open it in the IDE.
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              type="text"
              value={repoUrl}
              onChange={(e) => setRepoUrl(e.target.value)}
              placeholder="https://github.com/username/repository"
              disabled={isPending}
              aria-label="GitHub repository URL"
              className="h-11 w-full rounded-lg border border-border/70 bg-background/60 px-4 text-sm outline-none transition-all placeholder:text-muted-foreground focus-visible:border-[#FFD700]/60 focus-visible:ring-2 focus-visible:ring-[#FFD700]/20 disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={isPending || !repoUrl.trim()}
              className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-[#FFD700] px-5 text-sm font-semibold text-zinc-950 shadow-sm transition-all hover:bg-[#FFD700]/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD700]/50 disabled:pointer-events-none disabled:opacity-40"
            >
              {isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ArrowUpRight className="h-4 w-4" />
              )}
              <span>{isPending ? "Opening..." : "Open repository"}</span>
            </button>
          </div>

          {errorMessage && (
            <p
              role="alert"
              className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive"
            >
              {errorMessage}
            </p>
          )}
        </form>
      </section>

      {/* Recent repositories */}
      <section className="flex flex-col gap-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-baseline gap-2.5">
            <h2 className="text-xl font-semibold tracking-tight text-foreground">
              Recent repositories
            </h2>
            <span className="text-xs text-muted-foreground">
              {filteredRepositories.length}{" "}
              {filteredRepositories.length === 1 ? "repository" : "repositories"}
            </span>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search repositories..."
              aria-label="Search by name"
              className="h-10 w-full rounded-lg border border-border/70 bg-card/40 pl-9 pr-3 text-sm outline-none transition-all placeholder:text-muted-foreground focus-visible:border-[#FFD700]/60 focus-visible:ring-2 focus-visible:ring-[#FFD700]/20"
            />
          </div>
        </div>

        {filteredRepositories.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border/60 bg-card/30 px-6 py-14 text-center">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-border/70 bg-muted/30">
              <FolderGit2 className="h-5 w-5 text-muted-foreground" />
            </div>
            <p className="text-base font-semibold text-foreground">
              No repositories found
            </p>
            <p className="mt-1 max-w-xs text-sm text-muted-foreground">
              Paste a GitHub repository URL above to import one.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filteredRepositories.map((repo) => (
              <Link
                key={repo.id}
                href={`/playground/${repo.id}`}
                className="group relative flex flex-col justify-between gap-5 rounded-xl border border-border/70 bg-card/40 p-5 outline-none transition-all duration-200 hover:-translate-y-0.5 hover:border-[#FFD700]/50 hover:bg-[#FFD700]/3 hover:shadow-lg hover:shadow-black/30 focus-visible:border-[#FFD700]/60 focus-visible:ring-2 focus-visible:ring-[#FFD700]/30"
              >
                <div className="flex flex-col gap-2">
                  <div className="flex items-start justify-between gap-3">
                    <span className="truncate text-base font-semibold text-foreground transition-colors group-hover:text-[#FFD700]">
                      {repo.title}
                    </span>
                    <span className="shrink-0 rounded-full border border-[#FFD700] bg-[#E93F3F15] px-2.5 py-0.5 text-[11px] font-medium uppercase text-[#FFD700]">
                      {repo.template}
                    </span>
                  </div>
                  <p className="line-clamp-2 min-h-10 text-sm text-muted-foreground">
                    {repo.description || "No description provided."}
                  </p>
                </div>

                <div className="flex items-center justify-between border-t border-border/60 pt-3 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5" />
                    Updated {format(new Date(repo.updatedAt), "MMM d, yyyy")}
                  </span>
                  <span className="inline-flex items-center gap-1 font-medium text-[#FFD700] opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100">
                    Open
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}