"use client";
import { geoNaturalEarth1, geoPath } from "d3-geo";
import { useMemo } from "react";
import { EMPTY_LAND, PIN, TINTS, type MapProps } from "./map-types";

/** Drawn map for people who prefer it, and for browsers that cannot show 3D. */
export function FlatMap({ map, counts, from, targets, hovered, onHover, onPick }: MapProps) {
  const { paths, pins, sphere } = useMemo(() => {
    const projection = geoNaturalEarth1().fitSize([960, 500], { type: "Sphere" });
    const path = geoPath(projection);
    return {
      sphere: path({ type: "Sphere" }) ?? "",
      paths: map.shapes.map((s) => path(s.geometry) ?? ""),
      pins: map.small.map((code) => ({ code, at: projection([map.centres[code][1], map.centres[code][0]]) ?? [0, 0] })),
    };
  }, [map]);
  const fill = (code: string | null, tint: number) =>
    code && (code === from || targets.includes(code)) ? PIN : code && counts[code] ? TINTS[tint] : EMPTY_LAND;
  const events = (code: string | null) => ({
    onPointerEnter: () => onHover(code),
    onPointerLeave: () => onHover(null),
    onClick: () => code && onPick(code),
    className: code ? "cursor-pointer" : undefined,
  });

  return (
    <svg viewBox="0 0 960 500" role="img" aria-label="World map of study destinations. The same countries are listed below." className="h-full w-full">
      <path d={sphere} fill="#2e86a8" />
      {map.shapes.map((s, i) => (
        <path
          key={i}
          d={paths[i]}
          fill={fill(s.properties.code, s.properties.tint)}
          stroke={hovered && hovered === s.properties.code ? "#10303d" : "#ffffff"}
          strokeWidth={hovered && hovered === s.properties.code ? 1.6 : 0.5}
          {...events(s.properties.code)}
        />
      ))}
      {pins.map(({ code, at }) => (
        <circle key={code} cx={at[0]} cy={at[1]} r={hovered === code ? 5 : 3} fill={fill(code, 1)} stroke="#10303d" strokeWidth="0.6" {...events(code)} />
      ))}
    </svg>
  );
}
