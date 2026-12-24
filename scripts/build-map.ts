/** Builds public/map/countries.json: country shapes with ISO codes and a tint that differs from each neighbour. */
import fs from "node:fs";
import path from "node:path";
import { geoArea, geoCentroid } from "d3-geo";
import { feature, neighbors } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import { numericToAlpha2, PLACES } from "../src/lib/places";

const root = path.join(import.meta.dirname, "..");
type World = Topology<{ countries: GeometryCollection<{ name: string }> }>;
const read = (r: string): World => JSON.parse(fs.readFileSync(path.join(root, "node_modules/world-atlas", `countries-${r}.json`), "utf8"));
type Geom = World["objects"]["countries"]["geometries"][number];
const nameOf = (g: Geom) => (g.properties as { name?: string } | undefined)?.name ?? "";
const codeOf = (g: Geom) =>
  nameOf(g) === "Kosovo" ? "XK" : g.id ? (numericToAlpha2(String(g.id)) ?? null) : null;

const low = read("110m");
const geoms = low.objects.countries.geometries;
const touching = neighbors(geoms);
const tints: number[] = [];
geoms.forEach((_, i) => {
  const used = new Set(touching[i].map((n) => tints[n]).filter((t) => t !== undefined));
  let t = i % 5;
  for (let k = 0; k < 5 && used.has(t); k++) t = (t + 1) % 5;
  tints[i] = t;
});
const round = (v: unknown): unknown => (Array.isArray(v) ? v.map(round) : typeof v === "number" ? Math.round(v * 100) / 100 : v);
const shapes = feature(low, low.objects.countries).features.map((f, i) => ({
  type: "Feature",
  properties: { code: codeOf(geoms[i]), name: nameOf(geoms[i]), tint: tints[i] },
  geometry: { type: f.geometry.type, coordinates: round((f.geometry as { coordinates: unknown }).coordinates) },
}));

// Centres come from the detailed file, using the largest piece, so islands and city-states get a pin.
const high = read("50m");
const centres: Record<string, [number, number]> = {};
feature(high, high.objects.countries).features.forEach((f, i) => {
  const code = codeOf(high.objects.countries.geometries[i]);
  if (!code) return;
  const parts = f.geometry.type === "MultiPolygon" ? f.geometry.coordinates.map((c) => ({ type: "Polygon" as const, coordinates: c })) : [f.geometry];
  const largest = parts.reduce((a, b) => (geoArea(b as never) > geoArea(a as never) ? b : a));
  const [lng, lat] = geoCentroid(largest as never);
  centres[code] = [Math.round(lat * 100) / 100, Math.round(lng * 100) / 100];
});
centres.TV ??= [-8.52, 179.2];
const drawn = new Set(shapes.map((s) => s.properties.code));
const missing = PLACES.filter((p) => !centres[p.code]).map((p) => p.code);
fs.mkdirSync(path.join(root, "public/map"), { recursive: true });
fs.writeFileSync(path.join(root, "public/map/countries.json"), JSON.stringify({ shapes, centres, small: PLACES.filter((p) => !drawn.has(p.code) && centres[p.code]).map((p) => p.code) }));
console.log({ shapes: shapes.length, centres: Object.keys(centres).length, missing });
