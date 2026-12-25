/**
 * The packing story as numbers. `t` is the scroll position in stops, from 0 to LAST.
 * Everything here is a pure function of `t`, so scrolling back undoes each step exactly.
 */
export const STOPS = ["intro", "empty", "passport", "degree", "professor", "documents", "money", "deadline", "packed", "flight", "away"] as const;
export type Stop = (typeof STOPS)[number];
export const LAST = STOPS.length - 1;
/** The first and last stop at which an item is on show. */
export const FIRST_ITEM = 2;
export const LAST_ITEM = 7;

export type Triple = [number, number, number];
/** Position, rotation and scale. */
export type Pose = { p: Triple; r: Triple; s: number };

export const clamp = (n: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n));
const smooth = (n: number) => { const x = clamp(n); return x * x * (3 - 2 * x); };
/** Goes from 0 to 1 while `t` crosses from `a` to `b`. */
export const during = (t: number, a: number, b: number) => smooth((t - a) / (b - a));

export const zipOpen = (t: number) => during(t, 0.1, 0.5) - during(t, 7.7, 7.92);
export const lidOpen = (t: number) => during(t, 0.48, 0.86) - during(t, 7.45, 7.72);
export const handleUp = (t: number) => 1 - during(t, 0.3, 0.5) + during(t, 7.76, 7.95) - during(t, 9.08, 9.16);

/** An item comes in from the side, is shown, then goes into the case. */
export const arriving = (t: number, stop: number) => during(t, stop - 0.5, stop - 0.14);
export const stored = (t: number, stop: number) => during(t, stop + 0.18, stop + 0.45);
/** 1 while the item is held up and doing its trick. It folds itself up before it is packed. */
export const showing = (t: number, stop: number) => during(t, stop - 0.32, stop - 0.06) * (1 - during(t, stop + 0.08, stop + 0.24));

export const hatchOpen = (t: number) => during(t, 8.8, 8.94) - during(t, 9.44, 9.54);
/** The case travels from beside the plane to the ramp, up the ramp and inside. */
export const loading = (t: number) => clamp((t - 9.1) / 0.34);
/** The ramp rolls up once the plane has parked, and is gone before it moves. */
export const rampAway = (t: number) => 1 - during(t, 8.72, 8.94) + during(t, 9.44, 9.56);
/** The airport rises into view, and drops away at take-off. */
export const airport = (t: number) => during(t, 8.08, 8.5) - during(t, 9.62, 9.9);
export const climbing = (t: number) => during(t, 9.6, 9.95);

type Key = [at: number, x: number, y: number, z: number, rx: number, ry: number, rz: number, s: number];
function track(t: number, keys: Key[]): Pose {
  let i = 0;
  while (i < keys.length - 2 && t > keys[i + 1][0]) i++;
  const [a, b] = [keys[i], keys[i + 1]];
  const f = during(t, a[0], b[0]);
  const v = a.map((n, k) => n + (b[k] - n) * f);
  return { p: [v[1], v[2], v[3]], r: [v[4], v[5], v[6]], s: v[7] };
}

export const GROUND = { wide: -1.55, tall: -1.05 };
const WIDE: Key[] = [
  [0, 2.15, -0.15, 0, 0.1, -0.55, 0, 1.1], [0.42, 1.75, -0.35, 0, 0.12, -0.3, 0, 0.98], [0.6, 1.2, -0.95, -0.3, -0.2, -0.1, 0, 0.8],
  [0.86, 1.08, -0.5, 0, -0.72, 0, 0, 0.94], [1.16, 1.08, -0.5, 0, -0.72, 0, 0, 0.94],
  [1.56, 3.02, -1.44, -0.3, -0.98, 0, 0, 0.62], [7.5, 3.02, -1.44, -0.3, -0.98, 0, 0, 0.62],
  [7.9, 0, -0.95, 0, 0.08, 0.45, 0, 0.82], [8.14, 0, -0.95, 0, 0.08, 0.45, 0, 0.82],
  [8.46, 3.7, GROUND.wide + 1.93 * 0.4, 1, 0, -0.5, 0, 0.4], [10, 3.7, GROUND.wide + 1.93 * 0.4, 1, 0, -0.5, 0, 0.4],
];
const TALL: Key[] = [
  [0, 0, -1.95, 0, 0.1, -0.5, 0, 0.42], [0.46, 0, -1.9, 0, 0.12, -0.3, 0, 0.42],
  [0.6, 0.35, -0.7, 0, -0.2, -0.1, 0, 0.44], [0.86, 0.56, -0.3, 0, -0.72, 0, 0, 0.49], [1.16, 0.56, -0.3, 0, -0.72, 0, 0, 0.49],
  [1.56, 0.39, 0.72, -0.2, -0.98, 0, 0, 0.34], [2.45, 0.39, 0.72, -0.2, -0.98, 0, 0, 0.34],
  [2.75, 0.32, 0.96, -0.2, -0.98, 0, 0, 0.27], [4.5, 0.32, 0.96, -0.2, -0.98, 0, 0, 0.27],
  [4.8, 0.46, -0.66, -0.2, -0.98, 0, 0, 0.4], [5.2, 0.46, -0.66, -0.2, -0.98, 0, 0, 0.4],
  [5.6, 0.39, 0.62, -0.2, -0.98, 0, 0, 0.34], [7.5, 0.39, 0.62, -0.2, -0.98, 0, 0, 0.34],
  [7.9, 0, -0.75, 0, 0.08, 0.45, 0, 0.7], [8.14, 0, -0.75, 0, 0.08, 0.45, 0, 0.7],
  [8.46, 1.1, GROUND.tall + 1.93 * 0.17, 0.7, 0, -0.5, 0, 0.17], [10, 1.1, GROUND.tall + 1.93 * 0.17, 0.7, 0, -0.5, 0, 0.17],
];
export const casePose = (t: number, wide: boolean) => track(t, wide ? WIDE : TALL);

/** Height of the plane's middle above the ground, before scaling. */
const GEAR = 1.08;
export const jetScale = (wide: boolean) => (wide ? 1.12 : 0.4);
export const parked = (wide: boolean): Pose => ({
  p: [wide ? -0.55 : -0.28, (wide ? GROUND.wide : GROUND.tall) + GEAR * jetScale(wide), wide ? -1 : -0.6],
  r: [0, -0.38, 0],
  s: jetScale(wide),
});
export function jetPose(t: number, wide: boolean): Pose {
  const { p: [x, y, z], r: [, ry], s } = parked(wide);
  const k = wide ? 1 : 0.45;
  return track(t, [
    [8.18, x - 10 * k, y, z - 2.5 * k, 0, ry, 0, s], [8.8, x, y, z, 0, ry, 0, s], [9.56, x, y, z, 0, ry, 0, s],
    [9.72, x + 0.9 * k, y + 0.12 * k, z, 0, ry, 0.17, s], [9.95, x + 1.1 * k, wide ? -0.75 : -0.35, z - 1.4 * k, 0.12, ry - 0.18, 0.24, s],
    [10, x + 1.1 * k, wide ? -0.75 : -0.35, z - 1.4 * k, 0.12, ry - 0.18, 0.24, s],
  ]);
}

export type Item = { stop: number; half: "base" | "lid"; slot: Pose; wide: Pose; tall: Pose };
const pose = (p: Triple, r: Triple, s: number): Pose => ({ p, r, s });
const FLAT = Math.PI / 2;
/** Where each thing is held up, and the place it takes inside the case. The lid lies open on the left. */
export const ITEMS = {
  passport: { stop: 2, half: "lid", slot: pose([0.45, 0.72, 0.27], [0, Math.PI, 0.08], 0.46), wide: pose([3.05, 0.78, 0], [-0.3, -0.16, 0.05], 0.95), tall: pose([0.36, 1.78, 0], [-0.3, -0.16, 0.05], 0.47) },
  degree: { stop: 3, half: "base", slot: pose([-0.36, 0.78, -0.13], [FLAT, 0, 0], 0.42), wide: pose([2.45, 0.92, 0], [0.62, 0.6, 0], 0.84), tall: pose([0, 1.88, 0], [0.62, 0.6, 0], 0.4) },
  diploma: { stop: 3, half: "base", slot: pose([0.78, 0.62, -0.2], [0, 0, FLAT], 0.62), wide: pose([1.35, -0.62, 0.55], [0, 0.25, 0.24], 0.8), tall: pose([-0.78, 1.2, 0.3], [0, 0.25, 0.24], 0.36) },
  professor: { stop: 4, half: "lid", slot: pose([-0.42, 0.72, 0.27], [0, Math.PI, -0.05], 0.36), wide: pose([2.45, 0.62, 0], [-0.12, -0.28, 0.05], 1.05), tall: pose([0, 1.86, 0], [-0.12, -0.22, 0.04], 0.45) },
  documents: { stop: 5, half: "base", slot: pose([-0.28, -0.7, -0.24], [0, 0, 0.05], 0.55), wide: pose([2.4, 0.56, 0.55], [-0.16, -0.3, 0.02], 0.7), tall: pose([0, 0.82, 0.4], [-0.16, -0.3, 0.02], 0.57) },
  money: { stop: 6, half: "base", slot: pose([0.72, -0.75, -0.2], [0, 0, 0], 0.36), wide: pose([2.45, 0.92, 0], [-0.05, -0.2, 0], 0.6), tall: pose([0, 1.78, 0], [-0.05, -0.2, 0], 0.3) },
  deadline: { stop: 7, half: "lid", slot: pose([0, -0.62, 0.27], [0, Math.PI, -0.06], 0.5), wide: pose([2.4, 0.78, 0], [-0.14, -0.26, 0.06], 1.02), tall: pose([0, 1.62, 0], [-0.14, -0.26, 0.06], 0.54) },
} satisfies Record<string, Item>;
export type ItemName = keyof typeof ITEMS;
