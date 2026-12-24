"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { usePrefs } from "@/lib/store";

const LINKS = [["/find", "Find"], ["/professors", "Professors"], ["/rankings", "Rankings"], ["/compare", "Compare"], ["/prepare", "Prepare"], ["/saved", "Saved"]] as const;

export function Nav() {
  const path = usePathname().replace(/\/$/, "");
  const { prefs } = usePrefs();
  const saved = Object.keys(prefs.saved).length;
  return (
    <header className="sticky top-0 z-50 h-14 border-b border-black/5 bg-paper/75 backdrop-blur-xl backdrop-saturate-150 [@media(prefers-reduced-transparency:reduce)]:bg-paper">
      <div className="wrap flex h-full items-center justify-between gap-x-4">
        <Link href="/" className="flex min-h-11 items-center gap-2.5 text-lg font-bold [font-stretch:118%]">
          <svg aria-hidden width="26" height="26" viewBox="0 0 26 26">
            <circle cx="13" cy="13" r="12" fill="#2e86a8" />
            <path d="M4 9c4-1 5 2 8 1s2-5 6-6a12 12 0 0 0-14 5zM10 24c0-4 3-4 4-7s5-3 10-2a12 12 0 0 1-14 9z" fill="#f1cd6c" />
          </svg>
          <span className="max-[27rem]:sr-only">Abroad Ground</span>
        </Link>
        <nav aria-label="Main" className="min-w-0">
          <ul className="flex overflow-x-auto [scrollbar-width:none] sm:gap-2">
            {LINKS.map(([href, label]) => (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={path === href ? "page" : undefined}
                  className="flex min-h-10 items-center rounded-full px-3.5 font-medium hover:bg-sunk aria-[current=page]:bg-sunk max-sm:px-[0.4rem] max-sm:text-[0.9rem]"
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
