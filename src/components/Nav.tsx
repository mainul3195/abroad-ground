"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { SUPPORT_URL } from "@/lib/seo";
import { usePrefs } from "@/lib/store";

const LINKS = [["/find", "Find", "Scholarships open to you"], ["/scholarships", "Scholarships", "Lists by level, country and subject"], ["/professors", "Professors", "People in your field"], ["/guides", "Guides", "Letters, money, work and tests"], ["/rankings", "Rankings", "World rankings compared"], ["/compare", "Compare", "Costs and visas by country"], ["/prepare", "Prepare", "Documents and steps, in order"], ["/tracker", "Tracker", "Your applications and deadlines"]] as const;
const MORE = [["/help", "Get help with your application"], ["/deadlines", "Deadlines by month"], ["/checklist", "Printable checklist"], ["/data", "Where this data comes from"], ["/about", "About"]] as const;

export function Nav() {
  const path = usePathname().replace(/\/$/, "");
  const { prefs } = usePrefs();
  // An award that is both saved and tracked counts once.
  const saved = prefs.applications.length + Object.keys(prefs.saved).filter((id) => !prefs.applications.some((a) => a.page === `/opportunity/${id}/`)).length;
  // The menu belongs to the page it was opened on, so moving to another page closes it.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === path;
  const button = useRef<HTMLButtonElement>(null);
  const close = () => setOpenOn(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpenOn(null);
      button.current?.focus();
    };
    const wide = matchMedia("(min-width: 64rem)");
    const onWide = () => wide.matches && setOpenOn(null);
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKey);
    wide.addEventListener("change", onWide);
    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", onKey);
      wide.removeEventListener("change", onWide);
    };
  }, [open]);

  return (
    <header
      className={`print:hidden sticky top-0 z-50 h-14 border-b border-black/5 ${open ? "bg-paper" : "bg-paper/75 backdrop-blur-xl backdrop-saturate-150 [@media(prefers-reduced-transparency:reduce)]:bg-paper"}`}
      onBlur={(e) => { if (open && e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) close(); }}
    >
      <div className="wrap flex h-full items-center justify-between gap-x-4">
        <Link href="/" onClick={close} className="flex shrink-0 min-h-11 items-center gap-2.5 text-lg font-bold [font-stretch:118%]">
          {/* eslint-disable-next-line @next/next/no-img-element -- a small vector file, nothing to optimise */}
          <img src={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/icon.svg`} alt="" width={36} height={36} className="-mx-1 size-9 max-w-none" />
          <span className="max-[22rem]:sr-only">Abroad Ground</span>
        </Link>
        <nav aria-label="Main" className="max-lg:hidden">
          <ul className="flex xl:gap-2">
            {LINKS.map(([href, label]) => (
              <li key={href}>
                <Link href={href} aria-current={path === href ? "page" : undefined} className="flex min-h-10 items-center rounded-full px-2.5 font-medium xl:px-3.5 hover:bg-sunk aria-[current=page]:bg-sunk">
                  {label}
                  {href === "/tracker" && saved > 0 && <span className="ml-1.5">({saved})</span>}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex items-center gap-1 lg:hidden">
          <Link href="/find" onClick={close} aria-current={path === "/find" ? "page" : undefined} className="flex min-h-11 items-center rounded-full px-3.5 font-semibold aria-[current=page]:bg-sunk">Find</Link>
          <button ref={button} type="button" aria-expanded={open} aria-controls="menu" onClick={() => setOpenOn(open ? null : path)} className="-mr-2 flex min-h-11 items-center gap-2 rounded-full px-3 font-semibold">
            Menu
            <svg aria-hidden width="18" height="14" viewBox="0 0 18 14" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
              <path d="M1.5 3h15" className="menu-line" style={open ? { transform: "translateY(4px) rotate(45deg)" } : undefined} />
              <path d="M1.5 11h15" className="menu-line" style={open ? { transform: "translateY(-4px) rotate(-45deg)" } : undefined} />
            </svg>
          </button>
        </div>
      </div>
      {open && (
        <nav id="menu" aria-label="Menu" className="pop absolute inset-x-0 top-full h-[calc(100dvh-3.5rem)] overflow-y-auto overscroll-contain bg-paper lg:hidden">
          <div className="wrap pb-10 pt-2">
            <ul>
              {LINKS.map(([href, label, hint]) => (
                <li key={href} className="border-b border-line">
                  <Link href={href} onClick={close} aria-current={path === href ? "page" : undefined} className="flex min-h-15 flex-wrap items-baseline justify-between gap-x-4 py-3 aria-[current=page]:text-accent">
                    <span className="text-xl font-bold [font-stretch:112%]">{label}{href === "/tracker" && saved > 0 && ` (${saved})`}</span>
                    <span className="text-[0.9375rem] text-muted">{hint}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <ul className="mt-4 grid gap-x-6 sm:grid-cols-2">
              {MORE.map(([href, label]) => <li key={href}><Link href={href} onClick={close} className="flex min-h-11 items-center font-medium">{label}</Link></li>)}
              <li><a href={SUPPORT_URL} target="_blank" rel="noreferrer" onClick={close} className="flex min-h-11 items-center font-medium">Tip the crew</a></li>
            </ul>
          </div>
        </nav>
      )}
    </header>
  );
}
