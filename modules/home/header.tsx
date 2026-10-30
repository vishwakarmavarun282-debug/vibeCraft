
import Link from "next/link";
import Image from "next/image";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import UserButton from "../auth/components/user-button";

export function Header() {
  return (
    <>
      <div className="sticky top-0 left-0 right-0 z-50 w-full">
        <div className="w-full bg-white/80 dark:bg-black/5 backdrop-blur-xl">
          <div className="flex w-full flex-col items-center justify-center">
            <div
              className={`
                relative flex w-full items-center justify-between
                gap-3 sm:gap-4
                bg-linear-to-b
                from-white/90 via-gray-50/90 to-white/90
                dark:from-zinc-900/90 dark:via-zinc-800/90 dark:to-zinc-900/90
                shadow-[0_2px_20px_-2px_rgba(0,0,0,0.08)]
                backdrop-blur-xl
                border-x border-b
                border-[rgba(230,230,230,0.7)]
                dark:border-[rgba(70,70,70,0.7)]
                rounded-b-2xl sm:rounded-b-[28px]
                px-3 py-2.5
                sm:px-5 sm:py-3
                md:px-6
                lg:max-w-5xl
                xl:max-w-6xl
                mx-auto
                transition-all duration-300 ease-in-out
              `}
            >
              <div className="relative z-10 flex w-full items-center justify-between gap-2 sm:gap-4">
                {/* Logo Section */}
                <div className="flex min-w-0 items-center gap-2 sm:gap-4">
                  <Link
                    href="/"
                    className="
                      flex shrink-0 items-center justify-center gap-2
                      rounded-xl
                      transition-all duration-300 ease-in-out
                      hover:opacity-80
                      active:scale-[0.97]
                    "
                  >
                    <Image
                      src="/logo.svg"
                      alt="Logo"
                      height={60}
                      width={60}
                      priority
                      className="
                        h-9 w-9
                        sm:h-10 sm:w-10
                        md:h-12 md:w-12
                        lg:h-14 lg:w-14
                        object-contain
                        transition-transform duration-300
                      "
                    />

                    <span
                      className="
                        hidden sm:block
                        whitespace-nowrap
                        font-extrabold
                        text-base md:text-lg
                        tracking-tight
                        text-zinc-900 dark:text-zinc-100
                        transition-colors duration-300
                      "
                    >
                      VibeCraft
                    </span>
                  </Link>

                  {/* Desktop Divider */}
                  <span
                    className="
                      hidden sm:block
                      h-6 w-px shrink-0
                      bg-zinc-300/80 dark:bg-zinc-700/80
                    "
                  />

                  {/* Desktop Navigation */}
                  <nav
                    className="
                      hidden sm:flex
                      items-center
                      gap-3 md:gap-5 lg:gap-6
                    "
                  >
                    <Link
                      href="/docs/components/background-paths"
                      className="
                        whitespace-nowrap
                        text-sm font-medium
                        text-zinc-600 dark:text-zinc-400
                        hover:text-zinc-900 dark:hover:text-zinc-100
                        transition-colors duration-200
                      "
                    >
                      Docs
                    </Link>

                    <Link
                      href="https://codesnippetui.pro/templates?utm_source=codesnippetui.com&utm_medium=header"
                      target="_blank"
                      className="
                        flex items-center gap-1.5
                        whitespace-nowrap
                        text-sm font-medium
                        text-zinc-600 dark:text-zinc-400
                        hover:text-zinc-900 dark:hover:text-zinc-100
                        transition-colors duration-200
                      "
                    >
                      API

                      <span
                        className="
                          rounded-md
                          border border-green-500/70
                          dark:border-green-400/70
                          px-1.5 py-0.5
                          text-[10px] sm:text-xs
                          font-semibold
                          text-green-600 dark:text-green-400
                          transition-colors duration-200
                        "
                      >
                        New
                      </span>
                    </Link>
                  </nav>
                </div>

                {/* Right Side - Desktop */}
                <div
                  className="
                    hidden sm:flex
                    shrink-0
                    items-center
                    gap-2 md:gap-3
                  "
                >
                  <span
                    className="
                      h-6 w-px
                      bg-zinc-300/80 dark:bg-zinc-700/80
                    "
                  />

                  <div className="flex items-center justify-center">
                    <ThemeToggle />
                  </div>

                  <div
                    className="
                      flex items-center justify-center
                      transition-transform duration-200
                      hover:scale-[1.03]
                    "
                  >
                    <UserButton />
                  </div>
                </div>

                {/* Mobile Navigation */}
                <div
                  className="
                    flex sm:hidden
                    shrink-0
                    items-center
                    gap-2
                    xs:gap-3
                  "
                >
                  <Link
                    href="/docs/components/action-search-bar"
                    className="
                      rounded-lg
                      px-2 py-1.5
                      text-xs xs:text-sm
                      font-medium
                      text-zinc-600 dark:text-zinc-400
                      hover:text-zinc-900 dark:hover:text-zinc-100
                      transition-colors duration-200
                    "
                  >
                    Docs
                  </Link>

                  <Link
                    href="/pricing"
                    className="
                      rounded-lg
                      px-2 py-1.5
                      text-xs xs:text-sm
                      font-medium
                      text-zinc-600 dark:text-zinc-400
                      hover:text-zinc-900 dark:hover:text-zinc-100
                      transition-colors duration-200
                    "
                  >
                    API
                  </Link>

                  <div className="flex shrink-0 items-center justify-center">
                    <ThemeToggle />
                  </div>

                  <div
                    className="
                      flex shrink-0 items-center justify-center
                      transition-transform duration-200
                      hover:scale-[1.03]
                    "
                  >
                    <UserButton />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
