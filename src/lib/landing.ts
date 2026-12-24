/** When the "Smooth landing?" card may appear. Kept apart from the card so the rules can be tested. */
export const ENOUGH = 3;
export const REST_DAYS = 30;
const DAY = 86_400_000;

export const awardIn = (path: string) => path.match(/^\/opportunity\/([^/]+)/)?.[1] ?? null;
/** Pages people come back to between results. The card never appears on an award's own page. */
export const isList = (path: string) => /^\/(find|scholarships|country)(\/|$)/.test(path);

/** `rest` is what we stored last time: "never", or the time until which to stay quiet. */
export const mayLand = (path: string, opened: number, rest: string | null, now: number) =>
  isList(path) && opened >= ENOUGH && rest !== "never" && !(Number(rest) > now);
export const restUntil = (now: number) => String(now + REST_DAYS * DAY);

/** Each one closes the card. Cheerful, and never a guilt trip. */
export const ONWARD = ["Back to my dream", "Next stop: my scholarship", "Wish me luck", "Onward!", "My seat is waiting", "Keep me flying"] as const;
