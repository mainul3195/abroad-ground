import "server-only";
import fs from "node:fs";
import path from "node:path";
import { geoMercator, geoPath, geoCentroid } from "d3-geo";
import { TINTS, type MapFile, type Shape } from "./map-types";

const { shapes }: MapFile = JSON.parse(fs.readFileSync(path.join(process.cwd(), "public/map/countries.json"), "utf8"));

/** Keeps the mainland and nearby islands, so far-off territories do not shrink the drawing. */
function mainland(shape: Shape): Shape {
  if (shape.geometry.type === "Polygon") return shape;
  const size = (ring: number[][]) => Math.abs(ring.reduce((sum, [x, y], i) => { const [a, b] = ring[(i + 1) % ring.length]; return sum + x * b - a * y; }, 0));
  const parts = shape.geometry.coordinates;
  const biggest = Math.max(...parts.map((p) => size(p[0])));
  return { ...shape, geometry: { type: "MultiPolygon", coordinates: parts.filter((p) => size(p[0]) > biggest * 0.12) } };
}

export function CountryOutline({ code }: { code: string }) {
  const found = shapes.find((s) => s.properties.code === code);
  if (!found) return null;
  const shape = mainland(found);
  const [lon] = geoCentroid(shape);
  const d = geoPath(geoMercator().rotate([-lon, 0]).fitExtent([[14, 14], [406, 346]], shape)).digits(1)(shape);
  if (!d) return null;
  return (
    <svg aria-hidden viewBox="0 0 420 372" className="outline-map h-auto w-full">
      <path d={d} transform="translate(0 12)" fill="var(--ink)" opacity="0.16" />
      <path d={d} fill={TINTS[found.properties.tint]} stroke="#fff" strokeWidth="2.5" strokeLinejoin="round" />
    </svg>
  );
}
