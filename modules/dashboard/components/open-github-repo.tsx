"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, X } from "lucide-react";
import { SiGithub } from '@icons-pack/react-simple-icons';
import { toast } from "sonner";
import { openGitHubRepositoryByUrl } from "@/modules/dashboard/actions/github";

interface OpenGitHubRepoModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialUrl?: string;
}

export function OpenGitHubRepoModal({
  isOpen,
  onClose,
  initialUrl = "",
}: OpenGitHubRepoModalProps) {
  const router = useRouter();
  const [repoUrl, setRepoUrl] = useState(initialUrl);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage(null);

    startTransition(async () => {
      const result = await openGitHubRepositoryByUrl(repoUrl);
      if (!result.success || !result.playgroundId) {
        const msg = result.error || "Unable to open repository.";
        setErrorMessage(msg);
        toast.error(msg);
        return;
      }

      toast.success("Repository loaded into IDE");
      onClose();
      router.push(`/playground/${result.playgroundId}`);
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="open-repo-modal-title"
    >
      <div className="w-full max-w-xl rounded-xl border border-border bg-card p-6 text-card-foreground shadow-2xl">
        <div className="flex items-center justify-between">
          <h2
            id="open-repo-modal-title"
            className="text-lg font-semibold uppercase tracking-wider text-muted-foreground"
          >
            Open Repository by URL
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={isPending}
            aria-label="Close modal"
            className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="my-6 flex justify-center">
          <div className="flex h-20 w-20 items-center justify-center rounded-full bg-muted">
            <SiGithub className="h-11 w-11 text-foreground" size={30} />
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <label
            htmlFor="github-repo-url-input"
            className="block text-base text-muted-foreground"
          >
            Enter the URL to your GitHub repository to import
          </label>

          <div className="flex flex-col gap-2.5 sm:flex-row">
            <input
              id="github-repo-url-input"
              type="text"
              value={repoUrl}
              onChange={(e) => setRepoUrl(e.target.value)}
              placeholder="https://github.com/owner/repo"
              disabled={isPending}
              required
              className="h-10 flex-1 rounded-md border border-input bg-background px-3 text-sm outline-none transition-colors placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
            />
            <button
              type="submit"
              disabled={isPending || !repoUrl.trim()}
              className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:pointer-events-none disabled:opacity-50"
            >
              {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{isPending ? "Opening..." : "Open repository"}</span>
            </button>
          </div>

          {errorMessage && (
            <p className="text-xs font-medium text-destructive">{errorMessage}</p>
          )}
        </form>
      </div>
    </div>
  );
}