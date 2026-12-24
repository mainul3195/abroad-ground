import type { MultiPolygon, Polygon } from "geojson";

export type Shape = { type: "Feature"; properties: { code: string | null; name: string; tint: number }; geometry: Polygon | MultiPolygon };
export type MapFile = { shapes: Shape[]; centres: Record<string, [number, number]>; small: string[] };
export type MapProps = {
  map: MapFile;
  counts: Record<string, number>;
  from: string | null;
  targets: string[];
  hovered: string | null;
  onHover: (code: string | null) => void;
  onPick: (code: string) => void;
};

/** Same five tints a printed political globe uses, so no two neighbours match. */
export const TINTS = ["#e9a09c", "#f1cd6c", "#93cb9f", "#b8a8da", "#eeae78"];
export const EMPTY_LAND = "#dfe8dc";
export const PIN = "#c2352b";
