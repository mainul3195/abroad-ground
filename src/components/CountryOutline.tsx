import "server-only";
import fs from "node:fs";
import path from "node:path";
import { outlinePath } from "@/lib/outline";
import { TINTS, type MapFile } from "./map-types";

const { shapes }: MapFile = JSON.parse(fs.readFileSync(path.join(process.cwd(), "public/map/countries.json"), "utf8"));

export function CountryOutline({ code }: { code: string }) {
  const found = shapes.find((s) => s.properties.code === code);
  const d = found && outlinePath(found, [[14, 14], [406, 346]]);
  if (!d) return null;
  return (
    <svg aria-hidden viewBox="0 0 420 372" className="outline-map h-auto w-full">
      <path d={d} transform="translate(0 12)" fill="var(--ink)" opacity="0.16" />
      <path d={d} fill={TINTS[found.properties.tint]} stroke="#fff" strokeWidth="2.5" strokeLinejoin="round" />
    </svg>
  );
}
