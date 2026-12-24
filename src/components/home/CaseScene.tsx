"use client";
import { Environment, Lightformer, RoundedBox } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import {
  CanvasTexture, CatmullRomCurve3, ExtrudeGeometry, Group, NeutralToneMapping, Path, Shape, SRGBColorSpace, TubeGeometry, Vector3,
} from "three";
import { TINTS } from "../map-types";
import { between, LAST, nearness, poseAt, STOPS, type Part } from "./case-poses";

const YELLOW = "#f2a900";
const INK = "#1f3352";
const BLUE = "#0066cc";

export type CaseProps = {
  /** Scroll position in stops, 0 to 7. Written by the page, read each frame. */
  atRef: RefObject<number>;
  still: boolean;
  traveller: string | null;
  places: string[];
  ticket: { from: string; to: string; line: string; name: string };
  onPick: (stop: number) => void;
};

function outline(w: number, h: number, r: number, hole?: number) {
  const trace = (path: Shape | Path, a: number, b: number, c: number) => {
    path.moveTo(-a + c, -b).lineTo(a - c, -b).absarc(a - c, -b + c, c, -Math.PI / 2, 0, false);
    path.lineTo(a, b - c).absarc(a - c, b - c, c, 0, Math.PI / 2, false);
    path.lineTo(-a + c, b).absarc(-a + c, b - c, c, Math.PI / 2, Math.PI, false);
    path.lineTo(-a, -b + c).absarc(-a + c, -b + c, c, Math.PI, Math.PI * 1.5, false);
  };
  const shape = new Shape();
  trace(shape, w / 2, h / 2, r);
  if (hole) {
    const inner = new Path();
    trace(inner, w / 2 - hole, h / 2 - hole, r - hole);
    shape.holes.push(inner);
  }
  return shape;
}

const SIZE = { w: 2.3, h: 3.1, r: 0.36 };
const shapes = {
  wall: new ExtrudeGeometry(outline(SIZE.w, SIZE.h, SIZE.r, 0.07), { depth: 0.44, bevelEnabled: false, curveSegments: 20 }),
  plate: new ExtrudeGeometry(outline(SIZE.w - 0.2, SIZE.h - 0.2, SIZE.r - 0.1), { depth: 0.02, bevelSize: 0.1, bevelThickness: 0.1, bevelSegments: 8, curveSegments: 20 }),
  band: new ExtrudeGeometry(outline(SIZE.w + 0.03, SIZE.h + 0.03, SIZE.r, 0.1), { depth: 0.08, bevelEnabled: false, curveSegments: 20 }),
  liner: new ExtrudeGeometry(outline(SIZE.w - 0.1, SIZE.h - 0.1, SIZE.r - 0.04), { depth: 0.04, bevelEnabled: false, curveSegments: 20 }),
  tassel: new TubeGeometry(new CatmullRomCurve3([new Vector3(0, 0.1, 0), new Vector3(0.6, 0.1, 0.55), new Vector3(1.17, 0.07, 1.1), new Vector3(1.24, -0.2, 1.17), new Vector3(1.24, -0.6, 1.17)]), 40, 0.022, 8),
  wing: new ExtrudeGeometry(new Shape().moveTo(0, 0.2).lineTo(1.05, -0.22).lineTo(1.05, -0.36).lineTo(0, -0.18).closePath(), { depth: 0.035, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2 }),
};

/** Paints a texture once and again whenever its words change. */
function useArt(w: number, h: number, key: string, paint: (c: CanvasRenderingContext2D, font: (size: number, weight?: number) => string) => void) {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const family = getComputedStyle(document.body).fontFamily;
    const c = canvas.getContext("2d");
    if (c) paint(c, (size, weight = 700) => `${weight} ${size}px ${family}`);
    const t = new CanvasTexture(canvas);
    t.colorSpace = SRGBColorSpace;
    t.anisotropy = 8;
    return t;
    // The key holds every word that is painted.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [w, h, key]);
  useEffect(() => () => texture.dispose(), [texture]);
  return texture;
}

/** Shrinks the type until the words fit. */
function fit(c: CanvasRenderingContext2D, text: string, font: (s: number, w?: number) => string, size: number, max: number, weight = 700) {
  let s = size;
  do c.font = font(s, weight); while (c.measureText(text).width > max && (s -= 2) > 14);
}

function Shell() {
  return (
    <group>
      <mesh geometry={shapes.wall}><meshPhysicalMaterial color={YELLOW} roughness={0.38} clearcoat={0.6} clearcoatRoughness={0.3} /></mesh>
      <mesh geometry={shapes.plate} position-z={0.48}><meshPhysicalMaterial color={YELLOW} roughness={0.38} clearcoat={0.6} clearcoatRoughness={0.3} /></mesh>
      {[-0.84, -0.56, -0.28, 0, 0.28, 0.56, 0.84].map((x) => (
        <RoundedBox key={x} args={[0.1, 2.5, 0.07]} radius={0.034} position={[x, 0, 0.6]}><meshPhysicalMaterial color="#e39c00" roughness={0.42} clearcoat={0.5} /></RoundedBox>
      ))}
    </group>
  );
}

function Stickers({ places }: { places: string[] }) {
  const names = places.length ? places.slice(0, 4) : ["Where to?"];
  const art = useArt(700, 960, names.join("|"), (c, font) => {
    const spots = [[250, 250, -0.14], [450, 470, 0.1], [250, 670, 0.08], [460, 830, -0.1]];
    names.forEach((name, i) => {
      const [x, y, turn] = spots[i];
      c.save();
      c.translate(x, y);
      c.rotate(turn);
      fit(c, name, font, 64, 330, 800);
      const half = Math.max(110, c.measureText(name).width / 2 + 38);
      c.fillStyle = "#ffffff";
      c.beginPath(); c.roundRect(-half - 10, -72, half * 2 + 20, 144, 34); c.fill();
      c.fillStyle = [TINTS[2], TINTS[0], TINTS[3], TINTS[4]][i];
      c.beginPath(); c.roundRect(-half, -62, half * 2, 124, 26); c.fill();
      c.fillStyle = INK;
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText(name, 0, 4);
      c.restore();
    });
  });
  return <mesh position={[0, 0, 0.645]}><planeGeometry args={[2.05, 2.81]} /><meshStandardMaterial map={art} transparent alphaTest={0.4} roughness={0.6} /></mesh>;
}

function Passport({ traveller, cover }: { traveller: string | null; cover: RefObject<Group | null> }) {
  const front = useArt(680, 940, traveller ?? "", (c, font) => {
    c.strokeStyle = c.fillStyle = "#e8c56a";
    c.textAlign = "center";
    fit(c, traveller ?? "Your country", font, 62, 560, 760);
    c.fillText(traveller ?? "Your country", 340, 190);
    c.lineWidth = 9;
    c.beginPath(); c.arc(340, 470, 140, 0, 7); c.stroke();
    c.lineWidth = 6;
    for (const rx of [50, 105]) { c.beginPath(); c.ellipse(340, 470, rx, 140, 0, 0, 7); c.stroke(); }
    for (const y of [400, 470, 540]) { const half = Math.sqrt(140 ** 2 - (y - 470) ** 2); c.beginPath(); c.moveTo(340 - half, y); c.lineTo(340 + half, y); c.stroke(); }
    c.font = font(66, 760);
    c.fillText("Passport", 340, 790);
  });
  const page = useArt(680, 940, "page", (c, font) => {
    c.textAlign = "center";
    [["Student visa", 330, 250, -0.16, "#c2352b"], ["Entry", 230, 540, 0.12, BLUE], ["Residence permit", 390, 740, -0.07, "#2f7d4b"]].forEach(([text, x, y, turn, colour]) => {
      c.save();
      c.translate(x as number, y as number);
      c.rotate(turn as number);
      c.strokeStyle = c.fillStyle = colour as string;
      c.globalAlpha = 0.8;
      c.lineWidth = 8;
      c.font = font(50, 760);
      const half = c.measureText(text as string).width / 2 + 34;
      c.beginPath(); c.roundRect(-half, -62, half * 2, 124, 20); c.stroke();
      c.fillText(text as string, 0, 18);
      c.restore();
    });
  });
  return (
    <group>
      <RoundedBox args={[1.7, 2.35, 0.05]} radius={0.024} position-z={-0.06}><meshStandardMaterial color="#1c3f73" roughness={0.65} /></RoundedBox>
      <RoundedBox args={[1.62, 2.26, 0.09]} radius={0.02}><meshStandardMaterial color="#fbf7ec" roughness={0.9} /></RoundedBox>
      <mesh position-z={0.047}><planeGeometry args={[1.6, 2.22]} /><meshStandardMaterial map={page} transparent alphaTest={0.05} roughness={0.9} /></mesh>
      <group ref={cover} position={[-0.85, 0, 0.07]}>
        <RoundedBox args={[1.7, 2.35, 0.04]} radius={0.019} position-x={0.85}><meshStandardMaterial color="#1c3f73" roughness={0.65} /></RoundedBox>
        <mesh position={[0.85, 0, -0.022]} rotation-y={Math.PI}><planeGeometry args={[1.56, 2.2]} /><meshStandardMaterial color="#dfe8f4" roughness={0.9} /></mesh>
        <mesh position={[0.85, 0, 0.022]}><planeGeometry args={[1.7, 2.35]} /><meshStandardMaterial map={front} transparent alphaTest={0.05} metalness={0.35} roughness={0.45} /></mesh>
      </group>
    </group>
  );
}

function Cap() {
  return (
    <group>
      <RoundedBox args={[2.5, 0.09, 2.5]} radius={0.035}><meshStandardMaterial color={INK} roughness={0.75} /></RoundedBox>
      <mesh position-y={-0.36}><cylinderGeometry args={[0.86, 0.92, 0.66, 64]} /><meshStandardMaterial color="#192a45" roughness={0.8} /></mesh>
      <mesh position-y={0.07}><cylinderGeometry args={[0.09, 0.1, 0.06, 24]} /><meshStandardMaterial color={YELLOW} roughness={0.5} /></mesh>
      <mesh geometry={shapes.tassel}><meshStandardMaterial color={YELLOW} roughness={0.6} /></mesh>
      <mesh position={[1.24, -0.82, 1.17]}><cylinderGeometry args={[0.05, 0.11, 0.5, 20]} /><meshStandardMaterial color={YELLOW} roughness={0.7} /></mesh>
    </group>
  );
}

function Sheet({ title, tint }: { title: string; tint: string }) {
  const art = useArt(720, 960, title, (c, font) => {
    c.fillStyle = "#ffffff"; c.fillRect(0, 0, 720, 960);
    c.fillStyle = tint; c.fillRect(0, 0, 720, 150);
    c.fillStyle = INK; fit(c, title, font, 52, 600, 780); c.fillText(title, 60, 94);
    c.fillStyle = "#d5dae2";
    for (let i = 0; i < 11; i++) { c.beginPath(); c.roundRect(60, 220 + i * 52, [600, 570, 600, 420, 0, 600, 540, 600, 580, 600, 330][i], 18, 9); c.fill(); }
    c.fillStyle = "#c2352b"; c.globalAlpha = 0.85; c.beginPath(); c.arc(580, 850, 52, 0, 7); c.fill();
  });
  return (
    <group>
      <RoundedBox args={[1.8, 2.4, 0.025]} radius={0.012}><meshStandardMaterial color="#ffffff" roughness={0.9} /></RoundedBox>
      <mesh position-z={0.014}><planeGeometry args={[1.77, 2.36]} /><meshStandardMaterial map={art} roughness={0.9} /></mesh>
    </group>
  );
}

const COINS = ["$", "€", "£", "¥", "₹", "₩", "₦", "৳"];
function Coin({ mark, silver }: { mark: string; silver: boolean }) {
  const art = useArt(256, 256, mark, (c, font) => {
    c.fillStyle = silver ? "#5d6672" : "#8a5a06";
    c.textAlign = "center"; c.textBaseline = "middle"; c.font = font(150, 800); c.fillText(mark, 128, 136);
  });
  const colour = silver ? "#d5dbe3" : "#f2bf45";
  return (
    <group>
      <mesh rotation-x={Math.PI / 2}><cylinderGeometry args={[0.6, 0.6, 0.1, 64]} /><meshStandardMaterial color={colour} metalness={0.65} roughness={0.3} /></mesh>
      <mesh position-z={0.05}><torusGeometry args={[0.555, 0.045, 12, 64]} /><meshStandardMaterial color={colour} metalness={0.65} roughness={0.25} /></mesh>
      <mesh position-z={0.053}><planeGeometry args={[0.85, 0.85]} /><meshStandardMaterial map={art} transparent alphaTest={0.4} roughness={0.6} /></mesh>
    </group>
  );
}

function Ticket({ from, to, line, name }: CaseProps["ticket"]) {
  const art = useArt(1200, 540, [from, to, line, name].join("|"), (c, font) => {
    c.fillStyle = "#ffffff"; c.beginPath(); c.roundRect(0, 0, 1200, 540, 44); c.fill();
    c.save(); c.clip(); c.fillStyle = BLUE; c.fillRect(0, 0, 1200, 104); c.restore();
    c.fillStyle = "#ffffff"; c.font = font(46, 720); c.fillText("Boarding pass", 54, 69);
    c.fillStyle = INK;
    fit(c, from, font, 92, 330, 800); c.fillText(from, 54, 250);
    c.textAlign = "right"; fit(c, to, font, 92, 330, 800); c.fillText(to, 850, 250); c.textAlign = "left";
    c.strokeStyle = BLUE; c.lineWidth = 6; c.setLineDash([16, 14]);
    c.beginPath(); c.moveTo(405, 220); c.quadraticCurveTo(452, 170, 500, 220); c.stroke();
    c.setLineDash([]);
    fit(c, name, font, 44, 790, 640); c.fillText(name, 54, 385);
    c.fillStyle = "#c2352b"; fit(c, line, font, 50, 790, 760); c.fillText(line, 54, 462);
    c.strokeStyle = "#c4ccd6"; c.lineWidth = 5; c.setLineDash([4, 18]); c.lineCap = "round";
    c.beginPath(); c.moveTo(910, 128); c.lineTo(910, 520); c.stroke();
    c.fillStyle = INK;
    [10, 5, 16, 5, 9, 14, 5, 5, 18, 8, 5, 12, 6].reduce((x, w) => { c.fillRect(x, 160, w, 320); return x + w + 8; }, 958);
  });
  return (
    <group>
      <RoundedBox args={[3, 1.35, 0.03]} radius={0.014}><meshStandardMaterial color="#eef1f5" roughness={0.8} /></RoundedBox>
      <mesh position-z={0.018}><planeGeometry args={[3, 1.35]} /><meshStandardMaterial map={art} transparent alphaTest={0.4} roughness={0.7} /></mesh>
    </group>
  );
}

function Plane() {
  const white = <meshPhysicalMaterial color="#ffffff" roughness={0.35} clearcoat={0.7} />;
  const blue = <meshPhysicalMaterial color={BLUE} roughness={0.4} clearcoat={0.5} />;
  return (
    <group>
      <mesh rotation-z={-Math.PI / 2}><capsuleGeometry args={[0.17, 1.35, 12, 32]} />{white}</mesh>
      <group rotation-x={Math.PI / 2} position={[0.1, -0.04, 0.02]}>
        <mesh geometry={shapes.wing} rotation-z={Math.PI / 2}>{blue}</mesh>
        <mesh geometry={shapes.wing} rotation-z={Math.PI / 2} scale-x={-1}>{blue}</mesh>
      </group>
      <group rotation-x={Math.PI / 2} position={[-0.68, 0.04, 0.01]} scale={0.42}>
        <mesh geometry={shapes.wing} rotation-z={Math.PI / 2}>{blue}</mesh>
        <mesh geometry={shapes.wing} rotation-z={Math.PI / 2} scale-x={-1}>{blue}</mesh>
      </group>
      <mesh geometry={shapes.wing} rotation-z={Math.PI / 2} position={[-0.68, 0.1, -0.01]} scale={0.45}>{blue}</mesh>
    </group>
  );
}

type Spot = { x: number; y: number; s: number; yaw: number };
/** Where the whole scene sits. Text takes the left on wide screens and the bottom on tall ones. */
function stage(i: number, wide: boolean): Spot {
  if (i === 0) return wide ? { x: 2.05, y: -0.2, s: 1.12, yaw: -0.55 } : { x: 0, y: -1.95, s: 0.42, yaw: -0.5 };
  if (i === 1) return wide ? { x: -0.1, y: -0.5, s: 0.78, yaw: 0.98 } : { x: 0, y: -0.1, s: 0.33, yaw: 0.98 };
  if (i === LAST) return wide ? { x: 0, y: -0.98, s: 0.84, yaw: 0.45 } : { x: 0, y: -0.75, s: 0.7, yaw: 0.45 };
  return wide ? { x: 1.95, y: 0, s: 1.05, yaw: 0 } : { x: 0, y: 1.42, s: 0.54, yaw: 0 };
}

function Scene({ atRef, still, traveller, places, ticket, onPick }: CaseProps) {
  const rig = useRef<Group>(null);
  const parts = useRef<Partial<Record<Part, Group | null>>>({});
  const cover = useRef<Group>(null);
  const sheets = useRef<(Group | null)[]>([]);
  const coins = useRef<(Group | null)[]>([]);
  const plane = useRef<Group>(null);
  const shadow = useRef<Group>(null);
  const now = useRef<number | null>(null);
  const tilt = useRef({ x: 0, y: 0 });
  const [hot, setHot] = useState(false);
  const wide = useThree((s) => s.size.width > s.size.height * 1.05);
  const invalidate = useThree((s) => s.invalidate);

  const blob = useArt(256, 256, "shadow", (c) => {
    const g = c.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, "rgba(29,29,31,0.34)"); g.addColorStop(0.5, "rgba(29,29,31,0.12)"); g.addColorStop(1, "rgba(29,29,31,0)");
    c.fillStyle = g; c.fillRect(0, 0, 256, 256);
  });

  useEffect(() => {
    rig.current?.traverse((o) => { o.castShadow = o.receiveShadow = true; });
    invalidate();
  }, [invalidate, wide, traveller, places, ticket]);

  useFrame(({ pointer }, delta) => {
    if (!rig.current) return;
    const goal = still ? Math.round(atRef.current) : atRef.current;
    const dt = Math.min(delta, 0.05);
    const ease = still ? 1 : 1 - Math.exp(-dt * 10);
    now.current = now.current === null ? goal : now.current + (goal - now.current) * ease;
    const t = now.current;
    if (!still) {
      tilt.current.x += (pointer.y * -0.07 - tilt.current.x) * ease * 0.5;
      tilt.current.y += (pointer.x * 0.16 - tilt.current.y) * ease * 0.5;
    }

    const { i, f } = between(t);
    const a = stage(i, wide);
    const b = stage(i + 1, wide);
    const mix = (key: keyof Spot) => a[key] + (b[key] - a[key]) * f;
    rig.current.position.set(mix("x"), mix("y"), 0);
    rig.current.scale.setScalar(mix("s"));
    rig.current.rotation.set(0.1 + tilt.current.x, mix("yaw") + tilt.current.y, 0);

    for (const [name, group] of Object.entries(parts.current) as [Part, Group | null][]) {
      if (!group) continue;
      const { p, r, s } = poseAt(name, t);
      const stop = STOPS.indexOf(name as (typeof STOPS)[number]);
      // The item on show keeps turning a little as you scroll past it.
      const turn = stop > 1 && !still ? (t - stop) * nearness(t, stop) * 0.75 : 0;
      group.position.set(...p);
      group.rotation.set(r[0], r[1] + turn, r[2]);
      group.scale.setScalar(s);
      group.visible = Math.abs(p[1]) < 5.5 && Math.abs(p[0]) < 8.9;
    }
    if (cover.current) cover.current.rotation.y = -2.35 * nearness(t, 2);
    const fan = nearness(t, 4);
    sheets.current.forEach((g, k) => g && (g.position.set((k - 1) * 0.42 * fan, -Math.abs(k - 1) * 0.1 * fan, (1 - k) * (0.04 + 0.12 * fan)), (g.rotation.z = (1 - k) * 0.17 * fan)));
    const scatter = nearness(t, 5);
    coins.current.forEach((g, k) => {
      if (!g) return;
      const angle = (k / COINS.length) * Math.PI * 2 + (t - 5) * 0.9;
      g.position.set(Math.cos(angle) * 1.32 * scatter, Math.sin(angle) * 1.32 * scatter, (k - 3.5) * 0.11 * (1 - scatter));
      g.rotation.set(0, Math.sin(angle * 2) * 0.5 * scatter, 0);
    });
    if (plane.current) {
      const early = nearness(t, 0);
      const flight = Math.min(1, Math.max(0, (t - 6.55) / 0.45));
      const out = wide ? 1 : 0.42;
      plane.current.visible = early > 0.01 || flight > 0.01;
      if (flight > 0) {
        plane.current.position.set((-6.5 + flight * 9.2) * out, wide ? 0.55 + flight * 0.75 : 0.35 + flight * 0.25, 0.6);
        plane.current.rotation.set(0.35, -0.35, 0.16);
      } else {
        plane.current.position.set(wide ? 3.95 + (1 - early) * 4 : 0.95 + (1 - early) * 2, wide ? 1.75 + (1 - early) : -1.35, 0.4);
        plane.current.rotation.set(0.4, -0.45, 0.28);
      }
      plane.current.scale.setScalar(wide ? 0.72 : 0.4);
    }
    if (shadow.current) {
      const k = Math.max(nearness(t, 0), nearness(t, LAST));
      shadow.current.position.set(mix("x"), mix("y") - 1.93 * mix("s"), 0);
      shadow.current.scale.setScalar(Math.max(0.001, k * mix("s")));
    }
    if (Math.abs(goal - t) > 0.0005 || Math.abs(pointer.x * 0.16 - tilt.current.y) > 0.002) invalidate();
  });

  const part = (name: Part, children: ReactNode) => {
    const stop = STOPS.indexOf(name as (typeof STOPS)[number]);
    const live = stop > 1;
    return (
      <group
        ref={(g) => { parts.current[name] = g; }}
        onClick={live ? (e) => { e.stopPropagation(); onPick(stop); } : undefined}
        onPointerOver={live ? () => setHot(true) : undefined}
        onPointerOut={live ? () => setHot(false) : undefined}
      >
        {children}
      </group>
    );
  };
  useEffect(() => {
    document.body.style.cursor = hot ? "pointer" : "";
    return () => { document.body.style.cursor = ""; };
  }, [hot]);

  const steel = <meshStandardMaterial color="#aeb7c2" metalness={0.8} roughness={0.3} />;
  const rubber = <meshStandardMaterial color="#2b3038" roughness={0.6} />;
  return (
    <>
      <ambientLight intensity={0.25} />
      <directionalLight castShadow position={[-4, 6, 8]} intensity={1.5} shadow-mapSize={[1024, 1024]} shadow-radius={6} shadow-bias={-0.0006} shadow-normalBias={0.03}>
        <orthographicCamera attach="shadow-camera" args={[-6, 6, 5, -5, 1, 24]} />
      </directionalLight>
      <Environment resolution={128} frames={1} environmentIntensity={0.8}>
        <color attach="background" args={["#dfe5ec"]} />
        <Lightformer intensity={2.6} position={[0, 5, 3]} scale={[9, 3, 1]} rotation-x={Math.PI / 2} />
        <Lightformer intensity={2} position={[-6, 1, 3]} scale={[2, 7, 1]} rotation-y={Math.PI / 2} />
        <Lightformer intensity={1.1} position={[6, 0, 2]} scale={[2, 6, 1]} rotation-y={-Math.PI / 2} />
      </Environment>
      <group ref={shadow}><mesh rotation-x={-Math.PI / 2.25}><planeGeometry args={[4.6, 2.6]} /><meshBasicMaterial map={blob} transparent depthWrite={false} toneMapped={false} /></mesh></group>
      <group ref={plane}><Plane /></group>
      <group ref={rig}>
        {part("front", <><Shell /><Stickers places={places} /></>)}
        {part("back", <group rotation-y={Math.PI}><Shell /></group>)}
        {part("band", <mesh geometry={shapes.band} position-z={-0.04}>{rubber}</mesh>)}
        {part("handle", (
          <>
            {[-0.42, 0.42].map((x) => <mesh key={x} position={[x, 1.75, 0]}><cylinderGeometry args={[0.035, 0.035, 0.9, 16]} />{steel}</mesh>)}
            <RoundedBox args={[1.08, 0.17, 0.17]} radius={0.075} position-y={2.22}>{rubber}</RoundedBox>
          </>
        ))}
        {part("wheels", [[-0.82, 0.32], [0.82, 0.32], [-0.82, -0.32], [0.82, -0.32]].map(([x, z]) => (
          <group key={`${x}${z}`} position={[x, -1.66, z]}>
            <RoundedBox args={[0.26, 0.18, 0.22]} radius={0.05} position-y={0.06}>{rubber}</RoundedBox>
            {[-0.06, 0.06].map((o) => <mesh key={o} rotation-z={Math.PI / 2} position={[o, -0.11, 0]}><cylinderGeometry args={[0.14, 0.14, 0.07, 28]} />{rubber}</mesh>)}
          </group>
        )))}
        {part("liner", (
          <>
            <mesh geometry={shapes.liner}><meshStandardMaterial color={TINTS[3]} roughness={0.95} /></mesh>
            {[0.92, -0.92].map((r) => <mesh key={r} position-z={0.06} rotation-z={r}><boxGeometry args={[2.9, 0.12, 0.02]} />{rubber}</mesh>)}
          </>
        ))}
        {part("passport", <Passport traveller={traveller} cover={cover} />)}
        {part("degree", <Cap />)}
        {part("documents", [["Statement of purpose", TINTS[2]], ["Transcript", TINTS[1]], ["Recommendation", TINTS[0]]].map(([title, tint], k) => (
          <group key={title} ref={(g) => { sheets.current[k] = g; }}><Sheet title={title} tint={tint} /></group>
        )))}
        {part("money", COINS.map((mark, k) => <group key={mark} ref={(g) => { coins.current[k] = g; }}><Coin mark={mark} silver={k % 3 === 1} /></group>))}
        {part("deadline", <Ticket {...ticket} />)}
      </group>
    </>
  );
}

export default function CaseScene(props: CaseProps & { wakeRef: RefObject<(() => void) | null> }) {
  const { wakeRef, ...rest } = props;
  return (
    <Canvas
      dpr={[1, 2]}
      shadows="percentage"
      frameloop="demand"
      camera={{ fov: 30, near: 0.5, far: 60, position: [0, 0, 11] }}
      onCreated={({ gl, invalidate }) => {
        gl.toneMapping = NeutralToneMapping;
        wakeRef.current = () => invalidate();
      }}
      onPointerMove={() => wakeRef.current?.()}
      style={{ touchAction: "pan-y" }}
      aria-hidden
    >
      <Scene {...rest} />
    </Canvas>
  );
}
