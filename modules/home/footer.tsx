
import Link from "next/link";

interface ProjectLink {
  href: string | null;
  text: string;
  description: string;
  icon: string;
  iconDark?: string;
  isNew?: boolean;
}

export function Footer() {
  const socialLinks = [
    {
      href: "#",
      icon: (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="currentColor"
          
          className="
            h-5 w-5
            text-zinc-500 dark:text-zinc-400
            transition-all duration-300 ease-in-out
            group-hover:text-zinc-900
            dark:group-hover:text-zinc-200
            group-hover:scale-120
          "
          aria-hidden="true"
        >
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M12 0C5.37 0 0 5.37 0 12
            c0 5.3 3.438 9.8 8.205 11.387
            .6.113.82-.258.82-.577v-2.234
            c-3.338.726-4.043-1.416-4.043-1.416
            -.546-1.387-1.333-1.756-1.333-1.756
            -1.09-.745.082-.73.082-.73
            1.205.084 1.838 1.237 1.838 1.237
            1.07 1.834 2.807 1.304 3.493.997
            .108-.775.418-1.305.762-1.604
            -2.665-.303-5.466-1.333-5.466-5.93
            0-1.31.468-2.38 1.235-3.22
            -.124-.303-.535-1.523.117-3.176
            0 0 1.008-.322 3.3 1.23
            .957-.266 1.983-.4 3.004-.405
            1.02.005 2.047.14 3.006.405
            2.29-1.552 3.296-1.23 3.296-1.23
            .653 1.653.242 2.873.118 3.176
            .77.84 1.233 1.91 1.233 3.22
            0 4.61-2.806 5.624-5.479 5.92
            .43.372.823 1.102.823 2.222v3.293
            c0 .322.216.694.825.576
            C20.565 21.795 24 17.297 24 12
            24 5.37 18.63 0 12 0Z"
          />
        </svg>
      ),
    },
  ];

  return (
    <footer
      className="
        relative w-full
        border-t border-zinc-200/80
        dark:border-zinc-800/80
        bg-white/50 dark:bg-black/5
        transition-colors duration-300
      "
    >
      <div
        className="
    mx-auto w-full max-w-7xl
    px-4 py-3
    sm:px-6 sm:py-4
    md:px-8 md:py-5
    flex flex-col
    items-center justify-center
    gap-2 sm:gap-3
    text-center
  "
      >
        {/* Social Links */}
        <div
          className="
            flex items-center justify-center
            gap-3 sm:gap-4
          "
        >
          {socialLinks.map((link, index) => (
            <Link
              key={index}
              href={link.href || "#"}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="GitHub"
              className="
                group
                flex items-center justify-center
                h-10 w-10 sm:h-11 sm:w-11
                rounded-xl
                border border-zinc-200/70
                dark:border-zinc-800/70
                bg-white/70 dark:bg-zinc-900/50
                shadow-sm
                transition-all duration-300 ease-in-out
                hover:-translate-y-1
                hover:border-zinc-300
                dark:hover:border-zinc-700
                hover:shadow-md
                active:scale-95
                focus-visible:outline-none
                focus-visible:ring-2
                focus-visible:ring-zinc-400
                focus-visible:ring-offset-2
                dark:focus-visible:ring-offset-zinc-900
              "
            >
              {link.icon}
            </Link>
          ))}
        </div>

        {/* Divider */}
        <div
          className="
            h-px w-16 sm:w-20
            bg-zinc-200 dark:bg-zinc-800
            transition-colors duration-300
          "
        />

        {/* Copyright */}
        <p
          className="
            max-w-full
            px-2
            text-xs sm:text-sm
            leading-relaxed
            text-zinc-500 dark:text-zinc-400
            transition-colors duration-300
          "
        >
         &copy; 2026 Codesnippet.
          <span className="hidden sm:inline"> </span>
          <span className="block sm:inline">
            All rights reserved.
          </span>
        </p>
      </div>
    </footer>
  );
}
