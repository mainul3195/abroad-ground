import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { inkFor, luminance, skyFor } from "../components/weather/look";
import { climateAnswer, monthLook, nowLook, packing, seasonCounts, seasons, signature, sunHeight, weatherName } from "./climate";
import { universities, weatherAt } from "./data";

const cities = new Map(universities.map((u) => [`${u.country}/${u.city}`, { city: u.city, ...weatherAt(u) }]));
const at = (key: string) => cities.get(key)!;
const months = (key: string, season: string) => seasonCounts(at(key).climate).find((s) => s.season === season)?.months ?? 0;
const CODES = [0, 1, 2, 3, 45, 48, 51, 55, 61, 65, 66, 71, 75, 77, 80, 82, 85, 86, 95, 99];

describe("seasons", () => {
  it("fit cities people know", () => {
    expect(months("SG/Singapore", "winter")).toBe(0);
    expect(months("AE/Abu Dhabi", "hot")).toBeGreaterThanOrEqual(5);
    expect(months("FI/Oulu", "winter")).toBeGreaterThanOrEqual(7);
    expect(months("GB/Edinburgh", "summer")).toBe(0);
    expect(months("BD/Dhaka", "rainy")).toBeGreaterThanOrEqual(5);
  });
  it("turn around south of the equator", () => {
    expect(seasons(at("NZ/Christchurch").climate)[6]).toBe("winter");
    expect(seasons(at("AU/Melbourne").climate)[0]).toBe("summer");
    expect(seasons(at("GB/London").climate)[0]).toBe("winter");
    expect(seasons(at("GB/London").climate)[3]).toBe("spring");
    expect(seasons(at("GB/London").climate)[9]).toBe("autumn");
  });
  it("cover twelve months and read as clean sentences everywhere", () => {
    for (const { city, climate, sight } of cities.values()) {
      expect(seasonCounts(climate).reduce((n, s) => n + s.months, 0)).toBe(12);
      for (const text of [climateAnswer(city, climate), signature(climate, sight).why, ...packing(climate)]) {
        expect(text).toMatch(/\.$/);
        expect(text, text).not.toMatch(/undefined|null|NaN| {2}|\.\.| \.|\b1 (months|days)\b/);
      }
      expect(packing(climate).length, city).toBeGreaterThan(0);
    }
  });
});

describe("scenes", () => {
  const all = [...cities.values()].flatMap(({ city, climate, land, sight }) => [
    ...climate.hi.map((_, m) => [`${city} ${m}`, monthLook(climate, land, m, sight)] as const),
    ...CODES.flatMap((code) => [0, 12].map((hour) => [`${city} code ${code}`, nowLook(climate, land, new Date(Date.UTC(2026, 11, 25, hour)), { temperature: 5, code, wind: 20 }, sight)] as const)),
  ]);
  it("keep every value in range", () => {
    for (const [name, { land, leaf, bloom, sun, ...levels }] of all) {
      expect(Math.abs(sun), name).toBeLessThanOrEqual(1);
      for (const [key, v] of Object.entries(levels)) expect(v >= 0 && v <= 1, `${name} ${land} ${leaf} ${bloom} ${key} ${v}`).toBe(true);
    }
  });
  it("keep the heading readable: large text needs 3 to 1", () => {
    for (const [name, look] of all) {
      const sky = skyFor(look), light = inkFor(sky) === "light", glow = light ? [8 / 255, 14 / 255, 28 / 255] : [1, 1, 1];
      for (const part of [sky.top, sky.mid]) {
        // The soft glow behind the words covers at least 30 per cent.
        const back = luminance(part.map((v, i) => v * 0.7 + glow[i] * 0.3) as typeof part), ink = light ? 1 : 0.0123;
        expect((Math.max(back, ink) + 0.05) / (Math.min(back, ink) + 0.05), name).toBeGreaterThan(3);
      }
    }
  });
  it("show famous sights in their own month only", () => {
    const { climate, land, sight } = at("JP/Kyoto");
    expect(monthLook(climate, land, 3, sight).bloom).toBe("pink");
    expect(monthLook(climate, land, 6, sight).bloom).toBeUndefined();
  });
});

describe("live weather", () => {
  it("knows day from night", () => {
    const noon = new Date("2026-06-21T12:00:00Z"), midnight = new Date("2026-06-21T00:00:00Z");
    expect(sunHeight(51.5, 0, noon)).toBeCloseTo(Math.sin((61.9 * Math.PI) / 180), 1);
    expect(sunHeight(51.5, 0, midnight)).toBeLessThan(0);
    expect(sunHeight(-33.9, 151, midnight)).toBeGreaterThan(0.3);
    expect(sunHeight(65, 25.5, new Date("2026-12-21T10:00:00Z"))).toBeLessThan(0.1);
  });
  it("names every code", () => {
    expect(CODES.map((c) => weatherName(c))).not.toContain(undefined);
    expect(weatherName(66)).toBe("Freezing rain");
    expect(weatherName(95)).toBe("Thunderstorm");
  });
});
