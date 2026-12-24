"use client";
import { useCallback, useSyncExternalStore } from "react";

export const STAGES = ["Interested", "Preparing", "Applied", "Result received"] as const;
export type Stage = (typeof STAGES)[number];
export type Saved = Record<string, { stage: Stage; note: string }>;
export type Prefs = { passport: string | null; targets: string[]; currency: string; saved: Saved };

const KEY = "abroad-ground";
const EMPTY: Prefs = { passport: null, targets: [], currency: "USD", saved: {} };
const listeners = new Set<() => void>();
let cache: Prefs | null = null;

function read(): Prefs {
  if (cache) return cache;
  try {
    cache = { ...EMPTY, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") };
  } catch {
    cache = EMPTY; // Private mode or damaged data: carry on without saved choices.
  }
  return cache!;
}

function write(next: Prefs) {
  cache = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Storage is full or blocked. The choice still holds until the tab closes.
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  const onStorage = (e: StorageEvent) => {
    if (e.key !== KEY) return;
    cache = null;
    listener();
  };
  listeners.add(listener);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function usePrefs() {
  const prefs = useSyncExternalStore(subscribe, read, () => EMPTY);
  const update = useCallback((change: Partial<Prefs>) => write({ ...read(), ...change }), []);
  const toggleSaved = useCallback((id: string) => {
    const saved = { ...read().saved };
    if (saved[id]) delete saved[id];
    else saved[id] = { stage: "Interested", note: "" };
    write({ ...read(), saved });
  }, []);
  return { prefs, update, toggleSaved };
}

const never = () => () => {};
const localToday = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
/** Null while the static page is being built, so an old build never claims to know today's date. */
export const useToday = () => useSyncExternalStore(never, localToday, () => null);

/** Follows a CSS media query. `initial` is used while the static page is being built. */
export function useMedia(query: string, initial: boolean) {
  const watch = useCallback(
    (changed: () => void) => {
      const media = matchMedia(query);
      media.addEventListener("change", changed);
      return () => media.removeEventListener("change", changed);
    },
    [query],
  );
  return useSyncExternalStore(watch, () => matchMedia(query).matches, () => initial);
}
