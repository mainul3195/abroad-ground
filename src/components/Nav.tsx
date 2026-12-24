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
    <header className="print:hidden sticky top-0 z-50 h-14 border-b border-black/5 bg-paper/75 backdrop-blur-xl backdrop-saturate-150 [@media(prefers-reduced-transparency:reduce)]:bg-paper">
      <div className="wrap flex h-full items-center justify-between gap-x-4">
        <Link href="/" className="flex shrink-0 min-h-11 items-center gap-2.5 text-lg font-bold [font-stretch:118%]">
          {/* eslint-disable-next-line @next/next/no-img-element -- a small vector file, nothing to optimise */}
          <img src={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/icon.svg`} alt="" width={36} height={36} className="-mx-1 size-9 max-w-none" />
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
