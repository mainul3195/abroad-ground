"use client";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { useEffect, useMemo, useRef, useState } from "react";
import { MeshPhongMaterial, Vector3, type Object3D } from "three";
import ThreeGlobe from "three-globe";
import { EMPTY_LAND, PIN, TINTS, type MapProps, type Shape } from "./map-types";

const REST = 330;
const CLOSE = 185;

type Tagged = Object3D & { __globeObjType?: string; __data?: unknown };
type Pin = { code: string; lat: number; lng: number };

/** three-globe tags its groups with the source record; walk up from the hit mesh to find it. */
function codeFromHit(hit: Object3D): string | null {
  for (let o: Tagged | null = hit as Tagged; o; o = o.parent as Tagged | null) {
    // Each island is its own mesh, so the country record sits one level deeper.
    if (o.__globeObjType === "polygon") return (o.__data as { data: Shape }).data.properties.code;
    if (o.__globeObjType === "point") return (o.__data as Pin).code;
  }
  return null;
}

function World({ map, counts, from, targets, hovered, onHover, onPick, focus, still }: MapProps & { focus: string | null; still: boolean }) {
  const { camera, gl } = useThree();
  const controls = useRef<React.ComponentRef<typeof OrbitControls>>(null);
  const goal = useRef<{ to: Vector3; then?: () => void } | null>(null);
  const down = useRef<[number, number]>([0, 0]);
  const pieces = useRef<{ group: Object3D; reach: number }[]>([]);
  const spread = useRef(1);

  const globe = useMemo(() => {
    const g = new ThreeGlobe({ animateIn: false })
      .showAtmosphere(true)
      .atmosphereColor("#9ecfe4")
      .atmosphereAltitude(0.13)
      .globeMaterial(new MeshPhongMaterial({ color: "#2e86a8", specular: "#9fd3e6", shininess: 14 }))
      .showGraticules(true)
      // The library types coordinates as number[]; it reads real GeoJSON.
      .polygonGeoJsonGeometry((d) => (d as Shape).geometry as never)
      .polygonSideColor(() => "#5b7f6d")
      .polygonStrokeColor(() => "#ffffff")
      .polygonCapCurvatureResolution(4)
      .polygonsTransitionDuration(still ? 0 : 260)
      .pointLat("lat")
      .pointLng("lng")
      .pointRadius(0.75)
      .pointResolution(10)
      .pointsTransitionDuration(0)
      .arcColor(() => ["#ffffff", PIN])
      .arcStroke(0.7)
      .arcAltitudeAutoScale(0.42)
      .arcDashLength(still ? 1 : 0.55)
      .arcDashGap(still ? 0 : 0.12)
      .arcDashAnimateTime(still ? 0 : 2600);
    g.polygonsData(map.shapes);
    g.pointsData(map.small.map((code) => ({ code, lat: map.centres[code][0], lng: map.centres[code][1] })));
    return g;
  }, [map, still]);

  useEffect(() => () => { globe._destructor?.(); }, [globe]);

  // Land with recorded opportunities is tinted and stands proud of the sea. Chosen countries turn pin red.
  useEffect(() => {
    const chosen = new Set(targets);
    const colour = (code: string | null, tint: number) =>
      code && (code === from || chosen.has(code)) ? PIN : code && counts[code] ? TINTS[tint] : EMPTY_LAND;
    const height = (code: string | null) => {
      const base = code && counts[code] ? 0.012 + Math.min(counts[code], 8) * 0.0035 : 0.006;
      return code && code === hovered ? base + 0.035 : base;
    };
    globe
      .polygonCapColor((d) => colour((d as Shape).properties.code, (d as Shape).properties.tint))
      .polygonAltitude((d) => height((d as Shape).properties.code))
      .pointColor((d) => colour((d as Pin).code, 1))
      .pointAltitude((d) => height((d as Pin).code));
  }, [globe, counts, from, targets, hovered]);

  useEffect(() => {
    const start = from ? map.centres[from] : null;
    globe.arcsData(
      start
        ? targets.filter((t) => t !== from && map.centres[t]).map((t) => ({
            startLat: start[0], startLng: start[1], endLat: map.centres[t][0], endLng: map.centres[t][1],
          }))
        : [],
    );
  }, [globe, map, from, targets]);

  const aim = (code: string, distance: number, then?: () => void) => {
    const centre = map.centres[code];
    if (!centre) return then?.();
    const { x, y, z } = globe.getCoords(centre[0], centre[1]);
    const to = new Vector3(x, y, z).setLength(distance);
    if (still) {
      camera.position.copy(to);
      return then?.();
    }
    goal.current = { to, then };
  };

  useEffect(() => {
    if (focus) aim(focus, REST);
    // Only a new focus should move the camera.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus]);

  // Countries float apart while the globe is entering the page and settle into place as it reaches the middle.
  useFrame((_, delta) => {
    if (still) return;
    if (!pieces.current.length) {
      globe.traverse((o) => {
        const tagged = o as Tagged;
        if (tagged.__globeObjType !== "polygon") return;
        const { code, name } = (tagged.__data as { data: Shape }).data.properties;
        const seed = [...(code ?? name)].reduce((n, c) => n * 31 + c.charCodeAt(0), 7) % 97;
        pieces.current.push({ group: o, reach: 0.12 + (seed / 97) * 0.6 });
      });
      if (!pieces.current.length) return;
    }
    const box = gl.domElement.getBoundingClientRect();
    const offset = (box.top + box.height / 2) / window.innerHeight - 0.5;
    const goal = Math.min(1, Math.max(0, (Math.abs(offset) - 0.22) / 0.6));
    if (goal === 0 && spread.current === 0) return;
    spread.current += (goal - spread.current) * (1 - Math.exp(-Math.min(delta, 0.05) * 7));
    if (goal === 0 && spread.current < 0.001) spread.current = 0;
    // Shrinks as it opens, so the loose countries stay inside the frame.
    globe.scale.setScalar(1 / (1 + spread.current * 0.55));
    for (const { group, reach } of pieces.current) group.scale.setScalar(1 + spread.current * reach);
  });

  useFrame((_, delta) => {
    const g = goal.current;
    if (!g) return;
    const radius = camera.position.length();
    const k = 1 - Math.exp(-Math.min(delta, 0.05) * 5.5);
    const next = camera.position.clone().normalize().lerp(g.to.clone().normalize(), k);
    // Directly opposite points average to zero, so nudge the path sideways.
    if (next.lengthSq() < 0.01) next.add(new Vector3(0, 0.2, 0));
    camera.position.copy(next.setLength(radius + (g.to.length() - radius) * k));
    if (camera.position.distanceTo(g.to) < 3) {
      goal.current = null;
      g.then?.();
    }
  });

  return (
    <>
      <ambientLight intensity={2.1} />
      <directionalLight position={[-220, 260, 300]} intensity={1.7} />
      <primitive
        object={globe}
        onPointerMove={(e: ThreeEvent<PointerEvent>) => {
          e.stopPropagation();
          if (e.pointerType !== "touch") onHover(codeFromHit(e.object));
        }}
        onPointerOut={() => onHover(null)}
        onPointerDown={(e: ThreeEvent<PointerEvent>) => { down.current = [e.clientX, e.clientY]; }}
        onClick={(e: ThreeEvent<MouseEvent>) => {
          e.stopPropagation();
          if (Math.hypot(e.clientX - down.current[0], e.clientY - down.current[1]) > 6) return;
          const code = codeFromHit(e.object);
          if (code) aim(code, CLOSE, () => onPick(code));
        }}
      />
      <OrbitControls
        ref={controls}
        domElement={gl.domElement}
        enablePan={false}
        enableZoom={false}
        enableDamping
        rotateSpeed={0.55}
        minPolarAngle={0.35}
        maxPolarAngle={Math.PI - 0.35}
        autoRotate={!still && !hovered && !focus}
        autoRotateSpeed={0.45}
        onStart={() => { goal.current = null; }}
      />
    </>
  );
}

export default function Globe(props: MapProps & { focus: string | null; still: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const watcher = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    if (box.current) watcher.observe(box.current);
    return () => watcher.disconnect();
  }, []);

  return (
    <div ref={box} className="h-full w-full" style={{ cursor: props.hovered ? "pointer" : "grab" }}>
      <Canvas
        flat
        dpr={[1, 2]}
        frameloop={visible ? "always" : "never"}
        camera={{ fov: 42, near: 1, far: 1200, position: [180, 130, 245] }}
        style={{ touchAction: "pan-y" }}
        aria-label="Globe of study destinations. The same countries are listed below."
        role="img"
      >
        <World {...props} />
      </Canvas>
    </div>
  );
}
