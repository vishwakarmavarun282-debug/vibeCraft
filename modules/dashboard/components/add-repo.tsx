"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ArrowDown } from "lucide-react";
import Image from "next/image";
import { OpenGitHubRepoModal } from "@/modules/dashboard/components/open-github-repo";

const AddRepo = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <>
      <div
        role="button"
        tabIndex={0}
        onClick={() => setIsModalOpen(true)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setIsModalOpen(true);
          }
        }}
        className="group flex w-full cursor-pointer flex-row items-center justify-between rounded-xl border bg-card px-4 py-6 text-card-foreground shadow-sm transition-all duration-300 ease-in-out hover:border-[#FFD700] hover:bg-card/80 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD700] md:px-6 min-w-0"
      >
        <div className="flex min-w-0 flex-row items-center gap-4">
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={(e) => {
              e.stopPropagation();
              setIsModalOpen(true);
            }}
            className="flex shrink-0 items-center justify-center rounded-xl bg-background group-hover:border-yellow-500"
          >
            <ArrowDown
              size={24}
              className="text-yellow-500 transition-transform duration-300 group-hover:-translate-y-0.5"
            />
          </Button>
          <div className="flex min-w-0 flex-col">
            <h1 className="truncate text-lg font-bold text-[#FFD700] md:text-xl">
              Open Github Repository
            </h1>
            <p className="truncate text-xs text-muted-foreground md:text-sm">
              Work with your repositories
            </p>
          </div>
        </div>

        <div className="relative hidden shrink-0 overflow-hidden sm:block">
          <Image
            src="/github.svg"
            alt="Open GitHub repository"
            width={100}
            height={100}
            className="object-contain transition-transform duration-300 group-hover:scale-100"
          />
        </div>
      </div>

      <OpenGitHubRepoModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
      />
    </>
  );
};

export default AddRepo;