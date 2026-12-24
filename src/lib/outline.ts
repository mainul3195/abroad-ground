import { geoCentroid, geoMercator, geoPath } from "d3-geo";
import type { Shape } from "@/components/map-types";

/** Keeps the mainland and nearby islands, so far-off territories do not shrink the drawing. */
function mainland(shape: Shape): Shape {
  if (shape.geometry.type === "Polygon") return shape;
  const size = (ring: number[][]) => Math.abs(ring.reduce((sum, [x, y], i) => { const [a, b] = ring[(i + 1) % ring.length]; return sum + x * b - a * y; }, 0));
  const parts = shape.geometry.coordinates;
  const biggest = Math.max(...parts.map((p) => size(p[0])));
  return { ...shape, geometry: { type: "MultiPolygon", coordinates: parts.filter((p) => size(p[0]) > biggest * 0.12) } };
}

/** SVG path of one country, fitted between the two corners. */
export function outlinePath(found: Shape, corners: [[number, number], [number, number]]) {
  const shape = mainland(found);
  const [lon] = geoCentroid(shape);
  return geoPath(geoMercator().rotate([-lon, 0]).fitExtent(corners, shape)).digits(1)(shape);
}
