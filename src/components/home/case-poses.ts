/** Where every part of the suitcase scene rests at each scroll stop. Kept apart from the drawing code so it can be tested. */
export const STOPS = ["intro", "apart", "passport", "degree", "documents", "money", "deadline", "packed"] as const;
export const LAST = STOPS.length - 1;

type Triple = [number, number, number];
export type Pose = { p: Triple; r: Triple; s: number };
const pose = (p: Triple, r: Triple = [0, 0, 0], s = 1): Pose => ({ p, r, s });

/** Items wait below the frame, come up for their own stop, then leave upwards. */
const item = (stop: number, packed: Pose, apart: Pose, shown: Pose): Pose[] =>
  STOPS.map((_, i) => {
    if (i === 0 || i === LAST) return packed;
    if (i === 1) return apart;
    return i === stop ? shown : { ...shown, p: [shown.p[0], shown.p[1] + (i - stop) * 6.5, shown.p[2]] };
  });
const shell = (packed: Pose, apart: Pose, away: Triple): Pose[] =>
  STOPS.map((_, i) => (i === 0 || i === LAST ? packed : i === 1 ? apart : { ...apart, p: away }));

export const POSES = {
  front: shell(pose([0, 0, 0.03]), pose([0, 0, 3.5]), [9, 0, 3.5]),
  band: shell(pose([0, 0, 0]), pose([0, 0, -2.5]), [-10, 0, -2.5]),
  back: shell(pose([0, 0, -0.03]), pose([0, 0, -3.4]), [-11, 0, -3.4]),
  handle: shell(pose([0, 0, -0.35]), pose([0, 0.35, -3.4]), [-11, 0.35, -3.4]),
  wheels: shell(pose([0, 0, 0]), pose([0, -0.35, 0]), [0, -9, 0]),
  liner: shell(pose([0, 0, -0.3], [0, 0, 0], 0.94), pose([0, 0, -1.75], [0, 0, 0], 0.94), [-9, 0, -1.75]),
  passport: item(2, pose([-0.4, 0.5, 0.2], [0, 0, 0], 0.4), pose([0, 0.25, 2.3], [0, 0, 0.06], 0.62), pose([0.65, 0, 0], [-0.08, -0.3, 0.04])),
  degree: item(3, pose([0, -0.6, 0], [Math.PI / 2, 0, 0], 0.55), pose([0, 0.3, -1], [0.5, 0.5, 0], 0.55), pose([0, 0.1, 0], [0.62, 0.6, 0])),
  documents: item(4, pose([0, 0, -0.1], [0, 0, 0], 0.7), pose([0, -0.1, 0.75], [0, 0, -0.05], 0.72), pose([0, 0, 0], [-0.06, -0.28, 0])),
  money: item(5, pose([0.5, 0.5, 0.1], [0, 0, 0], 0.4), pose([0, 0.05, -0.05], [0, 0, 0], 0.72), pose([0, 0, 0], [-0.05, -0.2, 0])),
  deadline: item(6, pose([0, -0.5, 0.3], [0, 0, 0], 0.55), pose([0, -0.35, 1.5], [0, 0, 0.1], 0.55), pose([0, 0, 0], [-0.12, -0.35, 0.05])),
} satisfies Record<string, Pose[]>;
export type Part = keyof typeof POSES;

export const clamp = (n: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n));
const smooth = (n: number) => { const x = clamp(n); return x * x * (3 - 2 * x); };

/** Splits scroll position into two neighbouring stops and how far between them we are. Objects rest near each stop. */
export function between(at: number, lead = 0) {
  const i = Math.min(LAST - 1, Math.floor(clamp(at, 0, LAST)));
  return { i, f: smooth((clamp(at, 0, LAST) - i - 0.2 - lead) / 0.52) };
}

/** Shells open before the contents move, and close after they are back. */
export function leadOf(part: Part, i: number) {
  const isShell = part === "front" || part === "back" || part === "band" || part === "handle" || part === "wheels" || part === "liner";
  if (i === LAST - 1) return isShell ? 0.18 : -0.14;
  if (i === 0) return isShell ? -0.08 : 0.1;
  return 0;
}

export function poseAt(part: Part, at: number): Pose {
  const { i } = between(at);
  const { f } = between(at, leadOf(part, i));
  const a = POSES[part][i];
  const b = POSES[part][i + 1];
  const mix = (x: Triple, y: Triple) => x.map((v, k) => v + (y[k] - v) * f) as Triple;
  return { p: mix(a.p, b.p), r: mix(a.r, b.r), s: a.s + (b.s - a.s) * f };
}

/** 1 while the stop is on show, falling to 0 half a stop away. */
export const nearness = (at: number, stop: number) => smooth(1 - (Math.abs(at - stop) - 0.2) / 0.4);
