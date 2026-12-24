"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { usePrefs } from "@/lib/store";

const LINKS = [["/find", "Find"], ["/compare", "Compare"], ["/prepare", "Prepare"], ["/saved", "Saved"]] as const;

export function Nav() {
  const path = usePathname().replace(/\/$/, "");
  const { prefs } = usePrefs();
  const saved = Object.keys(prefs.saved).length;
  return (
    <header className="relative z-30">
      <div className="wrap flex flex-wrap items-center justify-between gap-x-6 gap-y-1 py-3">
        <Link href="/" className="flex min-h-11 items-center gap-2.5 text-lg font-bold [font-stretch:118%]">
          <svg aria-hidden width="26" height="26" viewBox="0 0 26 26">
            <circle cx="13" cy="13" r="12" fill="#2e86a8" />
            <path d="M4 9c4-1 5 2 8 1s2-5 6-6a12 12 0 0 0-14 5zM10 24c0-4 3-4 4-7s5-3 10-2a12 12 0 0 1-14 9z" fill="#f1cd6c" />
          </svg>
          Abroad Ground
        </Link>
        <nav aria-label="Main">
          <ul className="-ml-2.5 flex gap-0.5 sm:ml-0 sm:gap-2">
            {LINKS.map(([href, label]) => (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={path === href ? "page" : undefined}
                  className="flex min-h-11 items-center rounded-md px-2.5 font-medium hover:bg-sunk aria-[current=page]:bg-sunk"
                >
                  {label}
                  {href === "/saved" && saved > 0 && <span className="ml-1.5">({saved})</span>}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  );
}
