import type { Land, Leaf, Look } from "../components/weather/look";
import type { Climate, Sight } from "./schema";

/**
 * Turns twelve months of averages into seasons people can picture, and into the scene that shows them.
 * Seasons go by temperature, not by the calendar, so "four months of winter" means the same in every city.
 */
export const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export type Season = "winter" | "mild" | "spring" | "summer" | "cool" | "autumn" | "hot" | "rainy" | "dry";

export const SEASON: Record<Season, { name: string; means: string; color: string }> = {
  winter: { name: "Winter", means: "average below 8°C", color: "#8fb4dc" },
  mild: { name: "Mild winter", means: "the coolest months, average 8 to 18°C", color: "#a9cbd8" },
  spring: { name: "Spring", means: "warming up, average 8 to 18°C", color: "#f0a8bd" },
  summer: { name: "Summer", means: "average 18 to 28°C", color: "#f6cf57" },
  cool: { name: "Cool summer", means: "the warmest months, but average below 18°C", color: "#b5d58a" },
  autumn: { name: "Autumn", means: "cooling down, average 8 to 18°C", color: "#e89a55" },
  hot: { name: "Very hot season", means: "average 28°C or more", color: "#e8694a" },
  rainy: { name: "Rainy season", means: "12 or more rainy days a month", color: "#5f94ad" },
  dry: { name: "Dry season", means: "warm, with fewer than 12 rainy days a month", color: "#ecc98a" },
};

export const means = (c: Climate) => c.hi.map((h, i) => (h + c.lo[i]) / 2);
const at = (list: number[], pick: (...n: number[]) => number) => list.indexOf(pick(...list));
const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);
const clamp = (x: number) => Math.min(1, Math.max(0, x));

/** Warm all year, or the same mild temperature all year. Rain, not heat, divides such a year. */
export function isTropical(c: Climate) {
  const m = means(c), low = Math.min(...m), high = Math.max(...m);
  return low >= 17.5 || (Math.abs(c.lat) < 24 && low >= 13 && high - low <= 8);
}

export function seasons(c: Climate): Season[] {
  const m = means(c), low = Math.min(...m), high = Math.max(...m), coldest = at(m, Math.min), warmest = at(m, Math.max);
  const tropical = isTropical(c), climb = (warmest - coldest + 12) % 12;
  return m.map((t, i) => {
    if (low >= 8 && c.wet[i] >= 12 && (tropical || t >= 18)) return "rainy";
    if (t >= 28) return "hot";
    if (tropical) return "dry";
    if (t < 8) return "winter";
    if (t >= 18) return "summer";
    if (low >= 8 && t <= low + 2.5) return "mild";
    if (high < 18 && t >= high - 2.5) return "cool";
    return (i - coldest + 12) % 12 < climb ? "spring" : "autumn";
  });
}

const monthsLong = (n: number) => `${n} ${n === 1 ? "month" : "months"}`;
const ORDER: Season[] = ["winter", "mild", "spring", "summer", "cool", "autumn", "hot", "rainy", "dry"];
/** How many months each season lasts, longest first. */
export function seasonCounts(c: Climate) {
  const all = seasons(c);
  return ORDER.map((season) => ({ season, months: all.filter((s) => s === season).length })).filter((s) => s.months).sort((a, b) => b.months - a.months);
}

const and = new Intl.ListFormat("en-GB");
const SHORT: Record<Season, string> = { winter: "winter (average below 8°C)", mild: "mild winter (8 to 18°C)", spring: "spring", summer: "summer (18 to 28°C)", cool: "cool summer (below 18°C)", autumn: "autumn", hot: "very hot weather (average 28°C or more)", rainy: "rainy season", dry: "dry season" };
const deg = (t: number) => `${Math.round(t) || 0}°C`.replace("-", "−");
const days = (n: number) => `${Math.round(n)} ${Math.round(n) === 1 ? "day" : "days"}`;

/** Plain sentences for the page, the search result and AI chats. Each one is true without the rest. */
export function climateAnswer(city: string, c: Climate) {
  const counts = seasonCounts(c), hot = at(c.hi, Math.max), cold = at(c.lo, Math.min), wettest = at(c.wet, Math.max), snow = sum(c.snow);
  const [only] = counts;
  const year = counts.length === 1
    ? `${city} is ${{ rainy: "rainy in every month", dry: "dry and warm all year", hot: "very hot all year" }[only.season as "rainy"] ?? `in ${SHORT[only.season]} all year`}.`
    : `A year in ${city} has ${and.format(counts.map((s) => `${monthsLong(s.months)} of ${SHORT[s.season]}`))}.`;
  return [
    year,
    `The warmest days are in ${MONTHS[hot]}, with an average high of ${deg(c.hi[hot])}, and the coldest nights in ${MONTHS[cold]}, with an average low of ${deg(c.lo[cold])}.`,
    snow >= 1 ? `Snow falls on about ${days(snow)} a year.` : Math.min(...c.lo) < 6 ? "Snow is rare." : "It almost never snows.",
    c.wet[wettest] >= 1 && `${MONTHS[wettest]} has the most rainy days, about ${Math.round(c.wet[wettest])}.`,
  ].filter(Boolean).join(" ");
}

/** What to bring, worked out only from the figures. */
export function packing(c: Climate): string[] {
  const low = Math.min(...c.lo), high = Math.max(...c.hi), snow = sum(c.snow), wet = Math.max(...c.wet), m = means(c), gap = Math.max(...c.hi.map((h, i) => h - c.lo[i]));
  return [
    low <= -10 && `Heavy winter coat, thermal layers and insulated boots. Average nights fall to ${deg(low)}.`,
    low > -10 && low <= 3 && `Warm winter coat, gloves and a hat. Average nights fall to ${deg(low)}.`,
    low > 3 && low <= 13 && `A light coat and jumpers. Average nights fall to ${deg(low)}.`,
    snow >= 15 && `Boots with good grip, for about ${days(snow)} of snow a year.`,
    wet >= 18 ? "Quick-drying clothes, sandals and a strong umbrella for the rainy months." : wet >= 9 && "A waterproof jacket or umbrella.",
    high >= 35 ? `Loose, light clothes and sun protection. Average afternoons reach ${deg(high)}.` : high >= 26 && `Light summer clothes. Average afternoons reach ${deg(high)}.`,
    high < 22 && `Few summer clothes. Even the warmest month averages only ${deg(high)} in the afternoon.`,
    gap >= 14 && low > -10 && "Layers. Afternoons are much warmer than nights.",
    Math.min(...m) >= 24 && "No winter clothes, except a light layer for strong air conditioning.",
  ].filter((x): x is string => !!x).slice(0, 5);
}

/** The scene for one month. `month` counts from 0. */
export function monthLook(c: Climate, land: Land, month: number, sight?: Sight): Look {
  const m = means(c), t = m[month], season = seasons(c)[month], snowDays = c.snow[month], wet = c.wet[month], yearly = sum(c.rain);
  const dryLand = land === "desert" || yearly < 200, coldest = Math.min(...m), rising = season === "spring" || (t < m[(month + 1) % 12] && t > m[(month + 11) % 12]);
  let leaf: Leaf = "green";
  if (land === "desert" || (land === "tropic" && coldest >= 17) || coldest >= 23) leaf = "palm";
  else if (coldest < 8) leaf = t < 6 ? "bare" : t < 14 ? (rising ? "fresh" : "autumn") : "green";
  else if (dryLand) leaf = "dry";
  // Snow stays on the ground where it keeps falling on frozen earth.
  const lying = t < 1.5 ? clamp(Math.max(snowDays / 6, t < -4 && sum(c.snow) >= 8 ? 0.9 : 0)) : clamp(snowDays / 14) * 0.5;
  const rain = snowDays > wet / 2 ? 0 : clamp((wet - 8) / 15), cloudy = clamp((c.cloud[month] - 22) / 68);
  const look: Look = {
    land, leaf, snowCover: lying < 0.2 ? 0 : lying,
    lush: dryLand ? 0.05 : t < 2 ? 0.3 : clamp(0.42 + wet / 22 - (t > 24 && wet < 4 ? 0.35 : 0)),
    sun: leaf === "bare" ? 0.5 : 0.8,
    cloud: Math.max(cloudy, rain ? 0.6 + rain * 0.4 : 0, snowDays >= 4 ? 0.65 : 0), fog: c.humid[month] > 86 && t < 12 && !snowDays ? 0.35 : rain * 0.25,
    rain, snow: clamp(snowDays / 12), petals: 0, leaves: leaf === "autumn" ? 0.7 : 0,
    dust: dryLand ? 0.8 : season === "summer" && !rain ? 0.25 : 0, aurora: 0, storm: wet >= 18 && t >= 23 ? 0.7 : 0,
    wind: clamp(c.wind[month] / 45), warm: leaf === "autumn" ? 0.75 : dryLand || t >= 28 ? 0.9 : t >= 22 ? 0.25 : 0,
  };
  if (!sight || sight.month !== month + 1) return look;
  const fair = { rain: 0, storm: 0, fog: 0, snow: 0, snowCover: 0, cloud: Math.min(look.cloud, 0.4) };
  switch (sight.scene) {
    case "cherry": return { ...look, ...fair, leaf: "blossom", bloom: "pink", petals: 1, lush: 0.8, leaves: 0, dust: 0, warm: 0 };
    case "tulip": return { ...look, ...fair, leaf: "blossom", bloom: "tulip", lush: 0.95, leaves: 0 };
    case "jacaranda": return { ...look, ...fair, leaf: "blossom", bloom: "purple", petals: 0.8, lush: 0.75, warm: 0.25 };
    case "autumn": return { ...look, ...fair, leaf: "autumn", leaves: 1, warm: 0.8 };
    case "aurora": return { ...look, ...fair, snowCover: Math.max(0.85, look.snowCover), snow: 0.12, sun: -0.9, cloud: 0.1, aurora: 1, wind: Math.min(look.wind, 0.2) };
  }
}

export type Signature = { month: number; why: string; sight?: Sight };
/** The month that best shows what is particular about a city, and why we chose it. */
export function signature(c: Climate, sight?: Sight): Signature {
  if (sight) return { month: sight.month - 1, why: `${sight.text}.`, sight };
  const all = seasons(c), m = means(c), snow = sum(c.snow), wettest = at(c.wet, Math.max), hottest = at(c.hi, Math.max), snowiest = at(c.snow, Math.max);
  if (snow >= 18) return { month: snowiest, why: `Snow falls on about ${days(snow)} a year, most often in ${MONTHS[snowiest]}.` };
  if (Math.max(...m) >= 28 && sum(c.rain) < 350) return { month: hottest, why: `Dry heat shapes the year. ${MONTHS[hottest]} afternoons average ${deg(c.hi[hottest])}.` };
  if (Math.min(...m) >= 8 && c.wet[wettest] >= 15) return { month: wettest, why: `Rain shapes the year. ${MONTHS[wettest]} has about ${Math.round(c.wet[wettest])} rainy days.` };
  const year = Math.round(sum(c.wet));
  if (year >= 115 && Math.max(...m) < 19) {
    // The wettest month outside winter, so the scene still has leaves.
    const open = m.map((t, i) => (t >= 8 ? c.wet[i] : -1)), month = at(open, Math.max);
    return { month, why: `Rain comes often in every season, on about ${year} days a year.` };
  }
  const autumn = all.flatMap((s, i) => (s === "autumn" ? [i] : []));
  if (Math.min(...m) < 8 && autumn.length) {
    const month = autumn.reduce((a, b) => (Math.abs(m[b] - 11) < Math.abs(m[a] - 11) ? b : a));
    return { month, why: `${MONTHS[month]} is autumn here, with an average high of ${deg(c.hi[month])}.` };
  }
  const afternoons = `${MONTHS[hottest]} afternoons average ${deg(c.hi[hottest])}.`;
  if (isTropical(c)) return { month: hottest, why: `It is ${Math.max(...m) < 23 ? "mild" : "warm"} all year. ${afternoons}` };
  return { month: hottest, why: `Winters are mild and summers ${c.hi[hottest] >= 30 ? "hot" : "warm"}. ${afternoons}` };
}

/** Height of the sun: 1 = overhead, 0 = on the horizon, −1 = deep night. */
export function sunHeight(lat: number, lon: number, when: Date) {
  const day = (when.getTime() - Date.UTC(when.getUTCFullYear(), 0, 1)) / 864e5, rad = Math.PI / 180;
  const g = ((2 * Math.PI) / 365) * (day - 0.5);
  const tilt = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g);
  const drift = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const minutes = when.getUTCHours() * 60 + when.getUTCMinutes() + drift + 4 * lon, turn = (minutes / 4 - 180) * rad;
  return Math.sin(lat * rad) * Math.sin(tilt) + Math.cos(lat * rad) * Math.cos(tilt) * Math.cos(turn);
}

/** A few words for what the scene shows. */
export function sceneName(l: Look) {
  if (l.aurora > 0.5) return "Northern lights";
  if (l.bloom === "pink") return "Cherry blossom";
  if (l.bloom === "purple") return "Jacaranda in flower";
  if (l.bloom === "tulip") return "Tulip fields";
  if (l.snow > 0.3) return "Snowfall";
  if (l.snowCover >= 0.4) return "Snow on the ground";
  if (l.storm > 0.3) return "Heavy rain and storms";
  if (l.rain > 0.45) return "Rainy season";
  if (l.leaf === "autumn") return "Autumn leaves";
  if (l.leaf === "bare") return l.cloud > 0.55 ? "Grey and cold" : "Cold and bare";
  if (l.rain > 0.1) return "Frequent rain";
  if (l.leaf === "fresh") return "Spring leaves";
  if (l.warm >= 0.9) return "Dry heat";
  return l.cloud > 0.65 ? "Mild and cloudy" : l.warm > 0.2 ? "Warm and sunny" : "Mild and bright";
}

export type Now = { temperature: number; code: number; wind: number };
/** Names for the weather codes that Open-Meteo sends (WMO code table 4677). */
export function weatherName(code: number, night = false) {
  if (code === 0) return night ? "Clear night" : "Clear sky";
  if (code === 1) return "Mostly clear";
  if (code === 2) return "Partly cloudy";
  if (code === 3) return "Cloudy";
  if (code <= 48) return "Fog";
  if (code <= 57) return "Drizzle";
  if (code === 66 || code === 67) return "Freezing rain";
  if (code <= 65) return code === 65 ? "Heavy rain" : "Rain";
  if (code <= 77) return code === 75 ? "Heavy snow" : "Snow";
  if (code <= 82) return "Rain showers";
  if (code <= 86) return "Snow showers";
  return "Thunderstorm";
}

/** The live scene: this month's trees and ground, under the sky that is there now. */
export function nowLook(c: Climate, land: Land, when: Date, now: Now, sight?: Sight): Look {
  const month = when.getUTCMonth(), usual = monthLook(c, land, month, sight?.scene === "aurora" ? undefined : sight), { code } = now;
  const heavy = [55, 65, 67, 75, 82, 86, 99].includes(code) ? 1 : [51, 56, 61, 66, 71, 77, 80, 85].includes(code) ? 0.4 : 0.7;
  const snowing = (code >= 71 && code <= 77) || code === 85 || code === 86, raining = !snowing && code >= 51, storm = code >= 95;
  const snowCover = snowing ? Math.max(usual.snowCover, 0.7) : now.temperature > 6 ? 0 : usual.snowCover;
  return {
    ...usual, snowCover, sun: Math.max(-1, Math.min(1, sunHeight(c.lat, c.lon, when) * 1.35)),
    cloud: storm || raining || snowing ? 0.95 : [0.03, 0.2, 0.5, 0.9][code] ?? 0.7, fog: code === 45 || code === 48 ? 0.95 : raining ? heavy * 0.25 : 0,
    rain: raining ? heavy : 0, snow: snowing ? heavy : 0, storm: storm ? 0.9 : 0, wind: clamp(now.wind / 45),
    petals: raining || snowing ? usual.petals * 0.4 : usual.petals, leaves: usual.leaves, dust: raining || snowing ? 0 : usual.dust, aurora: 0,
  };
}
