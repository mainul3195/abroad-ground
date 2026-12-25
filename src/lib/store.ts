"use client";
import { useCallback, useSyncExternalStore } from "react";
import { cleanApplications, type Application } from "./tracker";

export const STAGES = ["Interested", "Preparing", "Applied", "Result received"] as const;
export type Stage = (typeof STAGES)[number];
export type Saved = Record<string, { stage: Stage; note: string }>;
export type Prefs = { passport: string | null; targets: string[]; currency: string; saved: Saved; applications: Application[] };

const KEY = "abroad-ground";
const EMPTY: Prefs = { passport: null, targets: [], currency: "USD", saved: {}, applications: [] };
const listeners = new Set<() => void>();
let cache: Prefs | null = null;

function read(): Prefs {
  if (cache) return cache;
  try {
    const kept = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    cache = { ...EMPTY, ...kept, applications: cleanApplications(kept?.applications) };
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

/** The tracker and the saved list as text, for a file the visitor keeps or moves to another device. */
export const backup = () => {
  const { saved, applications } = read();
  return JSON.stringify({ app: KEY, version: 1, saved, applications }, null, 2);
};

/** Adds a backup file to what is here. The same application is replaced; nothing is removed. Returns how many were read, or null for a wrong file. */
export function restore(file: string) {
  let data;
  try { data = JSON.parse(file); } catch { return null; }
  if (data?.app !== KEY) return null;
  const mine = read();
  const incoming = cleanApplications(data.applications);
  const ids = new Set(incoming.map((a) => a.id));
  const saved: Saved = { ...mine.saved };
  for (const [id, s] of Object.entries((data.saved ?? {}) as Record<string, Partial<Saved[string]> | null>)) {
    if (/^[a-z0-9-]+$/.test(id)) saved[id] = { stage: STAGES.find((x) => x === s?.stage) ?? "Interested", note: String(s?.note ?? "").slice(0, 5000) };
  }
  write({ ...mine, saved, applications: [...mine.applications.filter((a) => !ids.has(a.id)), ...incoming] });
  return incoming.length + Object.keys(data.saved ?? {}).length;
}

/** Changes the applications from their newest state, so two quick changes never undo each other. */
export const changeApplications = (change: (apps: Application[]) => Application[]) => write({ ...read(), applications: change(read().applications) });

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
