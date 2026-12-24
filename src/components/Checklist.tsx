"use client";
import { useSyncExternalStore } from "react";

const KEY = "abroad-ground-checklist";
const listeners = new Set<() => void>();
let memory = "[]";
const read = () => { try { return localStorage.getItem(KEY) ?? memory; } catch { return memory; } };
const write = (items: string[]) => {
  memory = JSON.stringify(items);
  try {
    localStorage.setItem(KEY, memory);
  } catch {
    // Kept in memory until the tab closes.
  }
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
const parse = (s: string): string[] => { try { const v = JSON.parse(s); return Array.isArray(v) ? v : []; } catch { return []; } };

export function Checklist({ items }: { items: string[] }) {
  const done = parse(useSyncExternalStore(subscribe, read, () => "[]"));
  const count = items.filter((i) => done.includes(i)).length;
  const toggle = (item: string) => write(done.includes(item) ? done.filter((d) => d !== item) : [...done, item]);
  return (
    <>
      <p className="mb-2 text-muted" aria-live="polite">{count} of {items.length} ready</p>
      <ul>
        {items.map((item) => (
          <li key={item} className="border-t-[1.5px] border-line">
            <label className="flex min-h-12 items-center gap-3 py-2">
              <input type="checkbox" className="size-5 shrink-0 accent-[var(--sea-deep)]" checked={done.includes(item)} onChange={() => toggle(item)} />
              <span className={done.includes(item) ? "text-muted line-through" : ""}>{item}</span>
            </label>
          </li>
        ))}
      </ul>
    </>
  );
}
