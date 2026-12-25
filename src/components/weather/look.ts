/** A look is everything the scene needs to draw one moment at one place. It is plain data, so it can be tested. */

export const LANDS = ["mountain", "hills", "plain", "coast", "desert", "tropic", "city"] as const;
export type Land = (typeof LANDS)[number];
/** What the trees are doing. */
export type Leaf = "bare" | "blossom" | "fresh" | "green" | "autumn" | "palm" | "dry";
export type Rgb = [number, number, number];

export type Look = {
  land: Land;
  leaf: Leaf;
  /** Colour of the flowers or autumn leaves, when they matter. */
  bloom?: "pink" | "white" | "purple" | "tulip";
  /** 0 = bare ground, 1 = deep snow. */
  snowCover: number;
  /** How green the ground is. 0 = straw, 1 = lush. */
  lush: number;
  /** Sun height: 1 = midday, 0 = on the horizon, -1 = deep night. */
  sun: number;
  cloud: number;
  fog: number;
  rain: number;
  snow: number;
  petals: number;
  leaves: number;
  dust: number;
  aurora: number;
  storm: number;
  /** 0 = still, 1 = strong wind. */
  wind: number;
  /** Warm light, for dry heat and autumn. */
  warm: number;
};

export type Sky = { top: Rgb; mid: Rgb; low: Rgb; light: Rgb; cloudLit: Rgb; cloudShade: Rgb };

const hex = (h: string): Rgb => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as Rgb;
export const mix = (a: Rgb, b: Rgb, t: number): Rgb => a.map((x, i) => x + (b[i] - x) * t) as Rgb;
const clamp = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

type Trio = [Rgb, Rgb, Rgb];
const trio = (a: string, b: string, c: string): Trio => [hex(a), hex(b), hex(c)];
const blend = (a: Trio, b: Trio, t: number): Trio => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

const CLEAR = trio("#5a9fe0", "#a3d0f2", "#e3f2fa");
const SPRING = trio("#8cbce9", "#cbdff4", "#fdeaee");
const AUTUMN = trio("#7ba9d6", "#cfdbe0", "#fbe3bd");
const HEAT = trio("#6fa9d8", "#f0d9ae", "#fbe6bd");
const GREY = trio("#9ba7b4", "#bcc6cf", "#dde3e7");
const SNOW = trio("#a6b6c8", "#cad6e2", "#f1f5f9");
const RAIN = trio("#8695a1", "#a5b1b8", "#cbd3d2");
const STORM = trio("#2c3744", "#4a5864", "#8b9896");
const DUSK = trio("#2c3868", "#94607f", "#f2a477");
const NIGHT = trio("#060b1c", "#101c3a", "#27395c");
const NIGHT_GREY = trio("#10161f", "#1b2430", "#36414e");

export function skyFor(l: Look): Sky {
  let day = CLEAR;
  if (l.leaf === "blossom") day = blend(day, SPRING, 0.85);
  day = blend(day, l.leaf === "autumn" ? AUTUMN : HEAT, l.warm);
  day = blend(day, GREY, smooth(0.45, 0.95, l.cloud));
  day = blend(day, SNOW, clamp(Math.max(l.snow, l.snowCover * 0.5)));
  day = blend(day, RAIN, clamp(l.rain * 1.1) * (1 - l.storm));
  day = blend(day, STORM, l.storm);
  const night = blend(NIGHT, NIGHT_GREY, clamp(l.cloud * 0.8 + l.rain * 0.4) * (1 - l.aurora));
  const cover = clamp(l.cloud * 0.7 + l.rain * 0.5);
  const dusk = blend(DUSK, STORM, cover * 0.75);
  const isNight = smooth(0.02, -0.3, l.sun);
  const isDusk = smooth(0.32, 0.04, l.sun) * (1 - isNight);
  const [top, mid, low] = blend(blend(day, dusk, isDusk), night, isNight);
  const dim = 1 - 0.38 * l.storm - 0.12 * l.rain;
  let light: Rgb = mix([1, 1, 1], [1.06, 0.98, 0.86], l.warm);
  light = mix(light, [0.88, 0.93, 1], Math.max(l.snow, l.cloud * 0.5) * 0.8).map((x) => x * dim) as Rgb;
  light = mix(light, [0.84, 0.68, 0.68], isDusk);
  light = mix(light, l.aurora ? [0.26, 0.44, 0.48] : [0.27, 0.34, 0.52], isNight);
  const lit = mix(mix(low, [1, 1, 1], 0.7), low, Math.max(isNight, l.storm));
  return { top, mid, low, light, cloudLit: lit, cloudShade: mix(mid, top, 0.45) };
}

const linear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
export const luminance = ([r, g, b]: Rgb) => 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
/** White or dark text, whichever reads better on this sky. */
export const inkFor = (s: Sky): "light" | "dark" => ((luminance(s.top) + luminance(s.mid)) / 2 < 0.2 ? "light" : "dark");
export const css = (c: Rgb) => `rgb(${c.map((x) => Math.round(clamp(x) * 255)).join(" ")})`;
/** The same sky as plain CSS, for the first paint and for browsers without WebGL. */
export const skyCss = (s: Sky) => `linear-gradient(${css(s.top)}, ${css(s.mid)} 45%, ${css(s.low)} 78%)`;
