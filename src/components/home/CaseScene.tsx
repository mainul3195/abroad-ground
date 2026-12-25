"use client";
import { Environment, Lightformer, RoundedBox } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import {
  BackSide, CanvasTexture, CatmullRomCurve3, Color, Euler, ExtrudeGeometry, Group, InstancedMesh, LatheGeometry, NeutralToneMapping, Object3D, Path, PlaneGeometry, Quaternion, Shape, SplineCurve, ShapeGeometry, SRGBColorSpace,
  TubeGeometry, Vector2, Vector3,
} from "three";
import { TINTS } from "../map-types";
import { airmail, documentSheet, fit, identityPage, INK, letterFace, ticketFace, ticketStub, visaPage, type Font, type TicketText } from "./case-art";
import { airport, arriving, casePose, clamp, climbing, during, GROUND, handleUp, hatchOpen, ITEMS, jetPose, LAST, lidOpen, loading, parked, rampAway, showing, stored, zipOpen, type ItemName, type Pose } from "./case-poses";

const YELLOW = "#f2a900";
const BLUE = "#0066cc";

export type CaseProps = {
  /** Scroll position in stops. Written by the page, read each frame. */
  atRef: RefObject<number>;
  still: boolean;
  traveller: string | null;
  places: string[];
  ticket: TicketText;
  /** What the visitor wants to research. It is written into the letter. */
  topic: string;
  /** Headings for the paper stack, back to front, and the one that is open. */
  papers: string[];
  paper: number;
  onPaper: (k: number) => void;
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
  tape: new ExtrudeGeometry(outline(SIZE.w + 0.02, SIZE.h + 0.02, SIZE.r, 0.09), { depth: 0.035, bevelEnabled: false, curveSegments: 20 }),
  liningWall: new ExtrudeGeometry(outline(SIZE.w - 0.14, SIZE.h - 0.14, SIZE.r - 0.07, 0.025), { depth: 0.4, bevelEnabled: false, curveSegments: 20 }),
  liningFloor: new ExtrudeGeometry(outline(SIZE.w - 0.15, SIZE.h - 0.15, SIZE.r - 0.07), { depth: 0.03, bevelEnabled: false, curveSegments: 20 }),
  cord: new TubeGeometry(new CatmullRomCurve3([new Vector3(0, 0.1, 0), new Vector3(0.35, 0.085, 0.42), new Vector3(0.8, 0.075, 0.7), new Vector3(1.2, 0.07, 1.17), new Vector3(1.27, 0.02, 1.24)]), 48, 0.024, 8),
  crown: new LatheGeometry([[0, -0.06], [0.84, -0.06], [0.88, -0.3], [0.95, -0.62], [0.97, -0.74], [0.93, -0.74], [0.9, -0.6], [0.8, -0.12], [0, -0.12]].map(([x, y]) => new Vector2(x, y)), 72),
  wing: new ExtrudeGeometry(new Shape().moveTo(0, 0.2).lineTo(1.05, -0.22).lineTo(1.05, -0.36).lineTo(0, -0.18).closePath(), { depth: 0.035, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2 }),
};

/** Paints a texture once and again whenever its words change. */
function useArt(w: number, h: number, key: string, paint: (c: CanvasRenderingContext2D, font: Font) => void) {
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

/** The zip runs from one hinge, over the top, down the side and back to the other hinge. */
const TRACK = (() => {
  const [x, y, c] = [SIZE.w / 2 + 0.012, SIZE.h / 2 + 0.012, SIZE.r];
  const path = new Path();
  path.moveTo(-x + 0.3, y).lineTo(x - c, y).absarc(x - c, y - c, c, Math.PI / 2, 0, true);
  path.lineTo(x, -y + c).absarc(x - c, -y + c, c, 0, -Math.PI / 2, true);
  path.lineTo(-x + 0.3, -y);
  return path;
})();
const TEETH = 150;
const dummy = new Object3D();
function Teeth({ side }: { side: 1 | -1 }) {
  const mesh = useRef<InstancedMesh>(null);
  useEffect(() => {
    for (let i = 0; i < TEETH; i++) {
      // The two rows sit half a tooth apart, so they mesh when the case is shut.
      const u = (i + (side === 1 ? 0.25 : 0.75)) / TEETH;
      const at = TRACK.getPointAt(u);
      const along = TRACK.getTangentAt(u);
      dummy.position.set(at.x, at.y, side * 0.014);
      dummy.rotation.set(0, 0, Math.atan2(along.y, along.x));
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      mesh.current?.setMatrixAt(i, dummy.matrix);
    }
    if (mesh.current) mesh.current.instanceMatrix.needsUpdate = true;
  }, [side]);
  return <instancedMesh ref={mesh} args={[undefined, undefined, TEETH]}><boxGeometry args={[0.022, 0.035, 0.05]} /><meshStandardMaterial color="#d9dee5" metalness={0.75} roughness={0.28} /></instancedMesh>;
}

/** One half of the case, open towards -z, with its fabric lining. */
function Half({ side, children }: { side: 1 | -1; children?: ReactNode }) {
  const cloth = <meshStandardMaterial color="#a894d8" roughness={0.95} />;
  const dark = <meshStandardMaterial color="#2b3038" roughness={0.6} />;
  return (
    <>
      <group rotation-y={side === 1 ? 0 : Math.PI} position-z={side * 0.03}>
        <Shell />
        <mesh geometry={shapes.liningWall} position-z={0.01}>{cloth}</mesh>
        <mesh geometry={shapes.liningFloor} position-z={0.325}><meshStandardMaterial color="#c3b4e6" roughness={0.95} /></mesh>
        {side === 1 ? (
          <>
            <mesh position={[0, -0.12, 0.316]}><planeGeometry args={[1.7, 2.2]} /><meshStandardMaterial color="#b3a1df" side={BackSide} roughness={1} /></mesh>
            <mesh position={[0, 0.99, 0.31]}><boxGeometry args={[1.7, 0.045, 0.012]} />{dark}</mesh>
            <mesh position={[0.62, 0.95, 0.3]}><boxGeometry args={[0.05, 0.13, 0.014]} /><meshStandardMaterial color="#d9dee5" metalness={0.7} roughness={0.3} /></mesh>
          </>
        ) : (
          <>
            {[0.95, -0.95].map((turn) => <mesh key={turn} position-z={0.316} rotation-z={turn}><boxGeometry args={[2.75, 0.11, 0.014]} />{dark}</mesh>)}
            <mesh position-z={0.302}><boxGeometry args={[0.24, 0.17, 0.02]} /><meshStandardMaterial color="#d9dee5" metalness={0.6} roughness={0.35} /></mesh>
          </>
        )}
      </group>
      <mesh geometry={shapes.tape} position-z={side === 1 ? 0 : -0.035}>{dark}</mesh>
      <Teeth side={side} />
      {[-0.82, 0.82].map((x) => (
        <group key={x} position={[x, -1.66, side * 0.32]}>
          <RoundedBox args={[0.26, 0.18, 0.22]} radius={0.05} position-y={0.06}>{dark}</RoundedBox>
          {[-0.06, 0.06].map((o) => <mesh key={o} rotation-z={Math.PI / 2} position={[o, -0.11, 0]}><cylinderGeometry args={[0.14, 0.14, 0.07, 28]} />{dark}</mesh>)}
        </group>
      ))}
      {children}
    </>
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

const PAGE = { w: 1.62, h: 2.24, columns: 22 };
const leaves = [0, 1, 2].map(() => new PlaneGeometry(PAGE.w, PAGE.h, PAGE.columns, 1));
/**
 * Bends a page along its width. `turn` runs from 0 (lying right) to 1 (lying left).
 * The free edge trails behind while it turns, and pages rise out of the spine when the book is open.
 */
function bend(leaf: PlaneGeometry, turn: number, open: number) {
  const at = leaf.attributes.position;
  const angle = turn * Math.PI;
  const step = PAGE.w / PAGE.columns;
  let x = 0;
  let z = 0;
  for (let i = 0; i <= PAGE.columns; i++) {
    const u = i / PAGE.columns;
    at.setXYZ(i, x, PAGE.h / 2, z);
    at.setXYZ(i + PAGE.columns + 1, x, -PAGE.h / 2, z);
    const a = angle + Math.cos(angle) * 0.62 * Math.exp(-5 * u) * open - Math.sin(angle) * (u - 0.25) * 0.95;
    x += Math.cos(a) * step;
    z += Math.sin(a) * step;
  }
  at.needsUpdate = true;
  leaf.computeVertexNormals();
}

function Leaf({ k, front, back }: { k: number; front: CanvasTexture; back?: CanvasTexture }) {
  return (
    <group position-z={0.052 - k * 0.003}>
      <mesh geometry={leaves[k]}><meshStandardMaterial map={front} roughness={0.92} /></mesh>
      {back && <mesh geometry={leaves[k]}><meshStandardMaterial map={back} side={BackSide} roughness={0.92} /></mesh>}
    </group>
  );
}

function Passport({ traveller, places, cover }: { traveller: string | null; places: string[]; cover: RefObject<Group | null> }) {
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
  const words = places.join("|");
  const flyleaf = useArt(820, 1130, "flyleaf", (c, font) => visaPage(c, font, [], 5));
  // The far side of a page is seen in mirror image, so its picture is painted mirrored.
  const identity = useArt(820, 1130, `${traveller}|${words}`, (c, font) => { c.translate(820, 0); c.scale(-1, 1); identityPage(c, font, traveller, places); });
  const visas = useArt(820, 1130, `7|${words}`, (c, font) => visaPage(c, font, places, 7));
  const visasBack = useArt(820, 1130, `8|${words}`, (c, font) => { c.translate(820, 0); c.scale(-1, 1); visaPage(c, font, places, 8); });
  const last = useArt(820, 1130, `9|${words}`, (c, font) => visaPage(c, font, places.slice(1), 9));
  const leather = <meshStandardMaterial color="#1c3f73" roughness={0.62} />;
  return (
    <group>
      <RoundedBox args={[1.7, 2.35, 0.05]} radius={0.024} position-z={-0.05}>{leather}</RoundedBox>
      <RoundedBox args={[1.62, 2.24, 0.06]} radius={0.012} position={[-0.02, 0, 0.008]}><meshStandardMaterial color="#f3eddc" roughness={0.95} /></RoundedBox>
      <mesh rotation-x={0} position={[-0.86, 0, -0.005]}><cylinderGeometry args={[0.055, 0.055, 2.33, 20]} />{leather}</mesh>
      <group position-x={-0.83}>
        <Leaf k={0} front={flyleaf} back={identity} />
        <Leaf k={1} front={visas} back={visasBack} />
        <Leaf k={2} front={last} />
      </group>
      <group ref={cover} position={[-0.85, 0, 0.075]}>
        <RoundedBox args={[1.7, 2.35, 0.04]} radius={0.019} position-x={0.85}>{leather}</RoundedBox>
        <mesh position={[0.85, 0, -0.022]} rotation-y={Math.PI}><planeGeometry args={[1.6, 2.24]} /><meshStandardMaterial color="#e9e2cf" roughness={0.9} /></mesh>
        <mesh position={[0.85, 0, 0.022]}><planeGeometry args={[1.7, 2.35]} /><meshStandardMaterial map={front} transparent alphaTest={0.05} metalness={0.35} roughness={0.45} /></mesh>
      </group>
    </group>
  );
}

const STRANDS = Array.from({ length: 19 }, (_, i) => { const r = 0.016 * Math.sqrt(i); return [Math.cos(i * 2.4) * r, Math.sin(i * 2.4) * r, 0.5 + ((i * 7) % 5) * 0.012]; });
function Cap({ tassel }: { tassel: RefObject<Group | null> }) {
  const cloth = <meshStandardMaterial color={INK} roughness={0.82} />;
  const gold = <meshStandardMaterial color={YELLOW} roughness={0.55} />;
  return (
    <group>
      <RoundedBox args={[2.6, 0.075, 2.6]} radius={0.03}>{cloth}</RoundedBox>
      <RoundedBox args={[2.44, 0.03, 2.44]} radius={0.012} position-y={0.032}><meshStandardMaterial color="#27406a" roughness={0.85} /></RoundedBox>
      <mesh geometry={shapes.crown}><meshStandardMaterial color="#192a45" roughness={0.88} side={2} /></mesh>
      <mesh position-y={0.07} scale-y={0.55}><sphereGeometry args={[0.11, 28, 18]} />{gold}</mesh>
      <mesh geometry={shapes.cord}>{gold}</mesh>
      <group ref={tassel} position={[1.27, 0.02, 1.24]}>
        <mesh position-y={-0.2}><cylinderGeometry args={[0.022, 0.022, 0.4, 10]} />{gold}</mesh>
        <mesh position-y={-0.42}><sphereGeometry args={[0.075, 20, 14]} />{gold}</mesh>
        <mesh position-y={-0.5}><cylinderGeometry args={[0.07, 0.078, 0.06, 20]} /><meshStandardMaterial color="#c98700" roughness={0.5} /></mesh>
        {STRANDS.map(([x, z, h], i) => <mesh key={i} position={[x * 1.35, -0.5 - h / 2, z * 1.35]}><cylinderGeometry args={[0.012, 0.015, h, 6]} />{gold}</mesh>)}
      </group>
    </group>
  );
}

function Diploma() {
  const red = <meshStandardMaterial color="#c2352b" roughness={0.45} />;
  return (
    <group>
      <mesh rotation-z={Math.PI / 2}><cylinderGeometry args={[0.19, 0.19, 1.75, 40]} /><meshStandardMaterial color="#fbf5e4" roughness={0.9} /></mesh>
      {[-0.878, 0.878].map((x) => <mesh key={x} position-x={x} rotation-y={Math.PI / 2}><torusGeometry args={[0.105, 0.035, 10, 32]} /><meshStandardMaterial color="#e6dcc2" roughness={0.9} /></mesh>)}
      <mesh rotation-z={Math.PI / 2}><cylinderGeometry args={[0.2, 0.2, 0.17, 40]} />{red}</mesh>
      <mesh position={[0, 0, 0.22]} scale-z={0.5}><sphereGeometry args={[0.075, 20, 14]} />{red}</mesh>
      {[-1, 1].map((k) => <mesh key={k} position={[k * 0.13, 0.05, 0.22]} rotation-z={k * 0.45} scale={[1.35, 0.8, 0.5]}><torusGeometry args={[0.085, 0.026, 10, 28]} />{red}</mesh>)}
      {[-1, 1].map((k) => <mesh key={k} position={[k * 0.09, -0.24, 0.17]} rotation-z={k * 0.28}><boxGeometry args={[0.085, 0.36, 0.012]} />{red}</mesh>)}
    </group>
  );
}

const PIECES = Array.from({ length: 110 }, (_, i) => {
  const a = i * 2.39996;
  const out = 0.7 + ((i * 37) % 100) / 60;
  return { vx: Math.cos(a) * out, vy: 1.9 + ((i * 53) % 100) / 45, vz: Math.sin(a) * out * 0.7, spin: 3 + ((i * 29) % 70) / 10 };
});
/** Places every piece of confetti for a moment after the toss. No memory between frames, so it cannot drift. */
function throwConfetti(mesh: InstancedMesh, seconds: number) {
  mesh.visible = seconds > 0 && seconds < 2.6;
  if (!mesh.visible) return;
  const drag = (1 - Math.exp(-1.6 * seconds)) / 1.6;
  PIECES.forEach((p, i) => {
    dummy.position.set(p.vx * drag * 1.6, p.vy * drag * 1.5 - seconds * seconds * 0.95, p.vz * drag * 1.5);
    dummy.rotation.set(seconds * p.spin, seconds * p.spin * 0.7, i);
    dummy.scale.setScalar(clamp((2.6 - seconds) * 1.6));
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  });
  mesh.instanceMatrix.needsUpdate = true;
}

const SHEET = { w: 2.1, h: 2.5, step: 0.29, gap: 0.62 };
const PAPER_TINTS = [TINTS[3], TINTS[2], TINTS[1], TINTS[0], TINTS[4], "#a9d3ea", TINTS[2], TINTS[1]];
function Sheet({ title, k }: { title: string; k: number }) {
  const art = useArt(840, 1000, title, (c, font) => documentSheet(c, font, title, PAPER_TINTS[k % PAPER_TINTS.length], k));
  return (
    <group>
      <RoundedBox args={[SHEET.w, SHEET.h, 0.022]} radius={0.01}><meshStandardMaterial color="#ffffff" roughness={0.9} /></RoundedBox>
      <mesh position-z={0.0125}><planeGeometry args={[SHEET.w - 0.02, SHEET.h - 0.02]} /><meshStandardMaterial map={art} roughness={0.9} /></mesh>
    </group>
  );
}

const ENVELOPE = { w: 2.3, h: 1.5, v: 0.78, flap: 0.92 };
/** A flat shape whose picture covers it from edge to edge. */
function cutout(points: [number, number][], w: number, h: number) {
  const face = new ShapeGeometry(new Shape(points.map(([x, y]) => new Vector2(x, y))));
  const { position, uv } = face.attributes;
  for (let i = 0; i < position.count; i++) uv.setXY(i, position.getX(i) / w + 0.5, position.getY(i) / h + 0.5);
  return face;
}
const envelopeFront = (() => { const [x, y] = [ENVELOPE.w / 2, ENVELOPE.h / 2]; return cutout([[-x, -y], [x, -y], [x, y], [0, y - ENVELOPE.v], [-x, y]], ENVELOPE.w, ENVELOPE.h); })();
const envelopeFlap = cutout([[-ENVELOPE.w / 2, 0], [0, -ENVELOPE.flap], [ENVELOPE.w / 2, 0]], ENVELOPE.w, ENVELOPE.h);

/** An airmail envelope. The flap opens backwards and the letter slides out. */
function Envelope({ topic, flap, letter }: { topic: string; flap: RefObject<Group | null>; letter: RefObject<Group | null> }) {
  const front = useArt(1150, 750, "airmail", (c) => airmail(c, 1150, 750, "#fff8ea"));
  const words = useArt(1000, 700, topic, (c, font) => letterFace(c, font, topic));
  const seal = useArt(256, 256, "seal", (c, font) => { c.fillStyle = "#ffffff"; c.textAlign = "center"; c.textBaseline = "middle"; c.font = font(170, 700); c.fillText("@", 128, 122); });
  return (
    <group>
      <RoundedBox args={[ENVELOPE.w, ENVELOPE.h, 0.02]} radius={0.009} position-z={-0.04}><meshStandardMaterial color="#8fb4dc" roughness={0.9} /></RoundedBox>
      <group ref={letter}>
        <RoundedBox args={[2.06, 1.42, 0.014]} radius={0.006}><meshStandardMaterial color="#ffffff" roughness={0.9} /></RoundedBox>
        <mesh position-z={0.009}><planeGeometry args={[2.04, 1.4]} /><meshStandardMaterial map={words} roughness={0.9} /></mesh>
      </group>
      <mesh geometry={envelopeFront} position-z={0.035}><meshStandardMaterial map={front} side={2} roughness={0.88} /></mesh>
      <group ref={flap} position={[0, ENVELOPE.h / 2, -0.028]}>
        <mesh geometry={envelopeFlap}><meshStandardMaterial color="#f3e7cd" side={2} roughness={0.9} /></mesh>
        <mesh geometry={envelopeFlap} position-z={-0.004} scale={0.94}><meshStandardMaterial color="#8fb4dc" side={BackSide} roughness={0.9} /></mesh>
        <group position={[0, -0.74, 0.012]}>
          <mesh rotation-x={Math.PI / 2}><cylinderGeometry args={[0.17, 0.17, 0.03, 40]} /><meshStandardMaterial color="#c2352b" roughness={0.45} /></mesh>
          <mesh position-z={0.017}><planeGeometry args={[0.24, 0.24]} /><meshStandardMaterial map={seal} transparent alphaTest={0.3} roughness={0.6} /></mesh>
        </group>
      </group>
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

/** A card with rounded corners and a half-circle bitten out where the stub tears off. */
function card(w: number, h: number, tornSide: 1 | -1) {
  const [x, y, r, n] = [w / 2, h / 2, 0.1, 0.075];
  const s = new Shape();
  if (tornSide === 1) {
    s.moveTo(-x + r, -y).lineTo(x - n, -y).absarc(x, -y, n, Math.PI, Math.PI / 2, true).lineTo(x, y - n).absarc(x, y, n, Math.PI * 1.5, Math.PI, true);
    s.lineTo(-x + r, y).absarc(-x + r, y - r, r, Math.PI / 2, Math.PI, false).lineTo(-x, -y + r).absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5, false);
  } else {
    s.moveTo(x - r, y).lineTo(-x + n, y).absarc(-x, y, n, 0, -Math.PI / 2, true).lineTo(-x, -y + n).absarc(-x, -y, n, Math.PI / 2, 0, true);
    s.lineTo(x - r, -y).absarc(x - r, -y + r, r, -Math.PI / 2, 0, false).lineTo(x, y - r).absarc(x - r, y - r, r, 0, Math.PI / 2, false);
  }
  const face = new ShapeGeometry(s, 16);
  const { position, uv } = face.attributes;
  for (let i = 0; i < position.count; i++) uv.setXY(i, position.getX(i) / w + 0.5, position.getY(i) / h + 0.5);
  return { body: new ExtrudeGeometry(s, { depth: 0.022, bevelEnabled: false, curveSegments: 16 }), face };
}
const PASS = { main: 2.48, stub: 0.96, h: 1.6 };
const cards = { main: card(PASS.main, PASS.h, 1), stub: card(PASS.stub, PASS.h, -1) };

function Ticket({ ticket, stub }: { ticket: TicketText; stub: RefObject<Group | null> }) {
  const key = Object.values(ticket).join("|");
  const main = useArt(1240, 800, key, (c, font) => ticketFace(c, font, ticket));
  const side = useArt(480, 800, key, (c, font) => ticketStub(c, font, ticket));
  const edge = <meshStandardMaterial color="#efe9dc" roughness={0.85} />;
  return (
    <group position-x={-PASS.stub / 2}>
      <mesh geometry={cards.main.body} position-z={-0.022}>{edge}</mesh>
      <mesh geometry={cards.main.face} position-z={0.002}><meshPhysicalMaterial map={main} roughness={0.55} clearcoat={0.35} clearcoatRoughness={0.4} /></mesh>
      <mesh position={[0, 0.525, 0.004]}><planeGeometry args={[PASS.main, 0.022]} /><meshPhysicalMaterial color="#f0c869" metalness={0.85} roughness={0.22} iridescence={1} iridescenceIOR={1.7} /></mesh>
      <group ref={stub} position-x={PASS.main / 2}>
        <group position-x={PASS.stub / 2}>
          <mesh geometry={cards.stub.body} position-z={-0.022}>{edge}</mesh>
          <mesh geometry={cards.stub.face} position-z={0.002}><meshPhysicalMaterial map={side} roughness={0.55} clearcoat={0.35} clearcoatRoughness={0.4} /></mesh>
        </group>
      </group>
    </group>
  );
}

/** A dotted trail that thins out behind the small plane as both circle the ticket. */
const TRAIL = Array.from({ length: 26 }, (_, i) => ({ a: -0.3 - i * 0.075, size: 0.021 * (1 - i / 27) }));
const ORBIT = 2.05;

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

const JET = { r: 0.62, door: 0.72, wide: 1.02 };
/** Outline of the body from tail to nose: distance from the middle line, then position along it. */
const jetLine = new SplineCurve([[0, -3.08], [0.1, -3.02], [0.25, -2.72], [0.42, -2.2], [0.56, -1.6], [0.62, -1.05], [0.62, -0.2], [0.62, 0.7], [0.62, 1.5], [0.58, 1.98], [0.48, 2.34], [0.33, 2.6], [0.16, 2.74], [0, 2.78]].map(([x, y]) => new Vector2(x, y)))
  .getPoints(150).map((p) => p.set(Math.max(0, p.x), p.y));
const jetBody = new LatheGeometry(jetLine, 64);
/** Cockpit glass: pieces of the same outline, a hair larger, either side of the top. */
const cockpit = [[0.04, 0.5], [0.57, 0.42]].flatMap(([from, size]) => [-Math.PI / 2 + from, -Math.PI / 2 - from - size].map((start) =>
  new LatheGeometry(jetLine.filter((p) => p.y > 2.02 && p.y < 2.36).map((p) => new Vector2(p.x + 0.006, p.y)), 12, start, size)));
const jetWing = new ExtrudeGeometry(new Shape().moveTo(0.75, 0).lineTo(-0.35, 2.7).lineTo(-0.72, 2.7).lineTo(-0.6, 0).closePath(), { depth: 0.06, bevelSize: 0.03, bevelThickness: 0.025, bevelSegments: 3 });
const jetFin = new ExtrudeGeometry(new Shape().moveTo(0.62, 0).lineTo(-0.42, 1.35).lineTo(-0.85, 1.35).lineTo(-0.6, 0).closePath(), { depth: 0.06, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 3 });
/** Everything on the skin of the plane is a strip of a slightly larger cylinder. Angle 0 faces the viewer, positive goes down. */
const Skin = ({ r, from, size, length, children }: { r: number; from: number; size: number; length: number; children: ReactNode }) => (
  <mesh rotation-z={-Math.PI / 2}><cylinderGeometry args={[r, r, length, 24, 1, true, from, size]} />{children}</mesh>
);

function Jet({ hatch, gear }: { hatch: RefObject<Group | null>; gear: RefObject<Group | null> }) {
  const name = useArt(200, 1500, "name", (c, font) => { c.translate(100, 750); c.rotate(-Math.PI / 2); c.fillStyle = BLUE; c.textAlign = "center"; c.textBaseline = "middle"; c.font = font(150, 780); c.fillText("Abroad Ground", 0, 6); });
  const white = <meshPhysicalMaterial color="#ffffff" roughness={0.34} clearcoat={0.7} clearcoatRoughness={0.25} />;
  const blue = <meshPhysicalMaterial color={BLUE} roughness={0.38} clearcoat={0.5} />;
  const glass = <meshStandardMaterial color="#223049" roughness={0.15} metalness={0.3} />;
  const dark = <meshStandardMaterial color="#2b3038" roughness={0.7} />;
  return (
    <group>
      <mesh geometry={jetBody} rotation-z={-Math.PI / 2}>{white}</mesh>
      <group position-x={0.35}><Skin r={JET.r * 1.004} from={-0.92} size={0.34} length={1.65}><meshStandardMaterial map={name} transparent alphaTest={0.3} roughness={0.5} /></Skin></group>
      {Array.from({ length: 15 }, (_, i) => <RoundedBox key={i} args={[0.085, 0.13, 0.03]} radius={0.014} position={[1.5 - i * 0.2, 0.165, 0.592]} rotation-x={-0.27}>{glass}</RoundedBox>)}
      {cockpit.map((pane, i) => <mesh key={i} geometry={pane} rotation-z={-Math.PI / 2}>{glass}</mesh>)}
      {[1, -1].map((side) => (
        <group key={side}>
          <mesh geometry={jetWing} position={[-0.5, -0.3, side * 0.42]} rotation-x={side * 1.47} scale-z={1}>{white}</mesh>
          <group position={[-0.32, -0.72, side * 1.25]} rotation-z={Math.PI / 2}>
            <mesh><cylinderGeometry args={[0.2, 0.25, 0.85, 36]} />{blue}</mesh>
            <mesh position-y={-0.43}><cylinderGeometry args={[0.215, 0.215, 0.02, 36]} />{dark}</mesh>
            <mesh position-y={-0.42} rotation-x={Math.PI / 2}><torusGeometry args={[0.232, 0.025, 12, 40]} /><meshStandardMaterial color="#d9dee5" metalness={0.8} roughness={0.25} /></mesh>
          </group>
          <mesh geometry={jetWing} position={[-2.35, 0.1, side * 0.2]} rotation-x={side * 1.5} scale={0.42}>{white}</mesh>
        </group>
      ))}
      <mesh geometry={jetFin} position={[-2.2, 0.36, -0.03]}>{blue}</mesh>
      <group position-x={JET.door}>
        <Skin r={JET.r * 1.006} from={0.02} size={0.98} length={JET.wide}><meshStandardMaterial color="#1b2331" roughness={1} /></Skin>
        <group ref={hatch} position-z={JET.r * 1.012}>
          <group position-z={-JET.r * 1.012}><Skin r={JET.r * 1.016} from={0} size={1.02} length={JET.wide + 0.05}><meshPhysicalMaterial color="#e3ebf5" roughness={0.4} side={2} /></Skin></group>
        </group>
      </group>
      <group ref={gear}>
        {[[1.9, 0], [-0.75, 0.42], [-0.75, -0.42]].map(([x, z]) => (
          <group key={`${x}${z}`} position={[x, -0.5, z]}>
            <mesh position-y={-0.2}><cylinderGeometry args={[0.035, 0.035, 0.44, 12]} /><meshStandardMaterial color="#aeb7c2" metalness={0.7} roughness={0.35} /></mesh>
            {[-0.075, 0.075].map((o) => <mesh key={o} position={[0, -0.42, o]} rotation-x={Math.PI / 2}><cylinderGeometry args={[0.16, 0.16, 0.09, 28]} />{dark}</mesh>)}
          </group>
        ))}
      </group>
    </group>
  );
}

/** Bottom and top of the loading ramp, measured from the middle of the parked plane. */
const RAMP = { low: new Vector3(JET.door, -0.9, 2.75), high: new Vector3(JET.door, -0.42, 0.66) };
function Ramp() {
  const run = RAMP.high.z - RAMP.low.z;
  const rise = RAMP.high.y - RAMP.low.y;
  const angle = Math.atan2(rise, -run);
  const dark = <meshStandardMaterial color="#2b3038" roughness={0.75} />;
  return (
    <group position={[JET.door, (RAMP.low.y + RAMP.high.y) / 2 - 0.09, (RAMP.low.z + RAMP.high.z) / 2]}>
      <group rotation-x={angle}>
        <mesh><boxGeometry args={[0.78, 0.05, Math.hypot(run, rise)]} />{dark}</mesh>
        {[-0.42, 0.42].map((x) => <RoundedBox key={x} args={[0.07, 0.13, Math.hypot(run, rise) + 0.05]} radius={0.03} position-x={x}><meshStandardMaterial color={YELLOW} roughness={0.5} /></RoundedBox>)}
        {Array.from({ length: 11 }, (_, i) => <mesh key={i} position={[0, 0.03, -0.95 + i * 0.19]} rotation-z={Math.PI / 2}><cylinderGeometry args={[0.022, 0.022, 0.74, 10]} /><meshStandardMaterial color="#8d97a5" metalness={0.5} roughness={0.4} /></mesh>)}
      </group>
      {[-0.5, 0.55].map((z) => <mesh key={z} position={[0, z < 0 ? -0.22 : -0.27, z]} rotation-z={Math.PI / 2}><cylinderGeometry args={[0.14, 0.14, 0.86, 24]} />{dark}</mesh>)}
    </group>
  );
}

const CLOUDS = [[-3.6, -1.7, -2, 0.8], [3.9, -2.1, -1, 1], [0.6, -2.6, 1, 0.75], [6.6, 0.2, -5, 1.1], [-6.5, 0.9, -5, 1], [9.5, -1.6, -2, 0.9]];
const Cloud = () => (
  <group scale-y={0.72}>
    {[[0, 0, 0.62], [0.62, -0.08, 0.46], [-0.64, -0.1, 0.44], [0.25, 0.28, 0.42], [-0.28, 0.22, 0.38], [1.02, -0.18, 0.28], [-1.02, -0.2, 0.26]].map(([x, y, size]) => (
      <mesh key={x} position={[x, y, 0]}><sphereGeometry args={[size, 28, 20]} /><meshStandardMaterial color="#ffffff" roughness={1} emissive="#cfe0f2" emissiveIntensity={0.35} /></mesh>
    ))}
  </group>
);

/** Things the objects remember between frames: time, the toss, the turned page, the torn stub, the swinging tassel. */
type Life = { time: number; tossed: number; near: boolean; sent: number; leaf: number; leafGoal: number; tear: number; tearGoal: number; hang: Vector3; swing: Vector3; open: number[] };
const DOWN = new Vector3(0, -1, 0);
const UP = new Vector3(0, 1, 0);
/** How the tassel lies when the cap is packed. */
const FOLDED = new Vector3(-0.8, 0.02, -0.6).normalize();
const scratch = { q: new Quaternion(), v: new Vector3() };

const euler = new Euler();
type Placed = { p: Vector3; q: Quaternion; s: number };
const placed = (): Placed => ({ p: new Vector3(), q: new Quaternion(), s: 1 });
const place = ({ p, r, s }: Pose, out: Placed) => { out.p.set(...p); out.q.setFromEuler(euler.set(...r)); out.s = s; return out; };
/** Puts `child`, given relative to `parent`, into the parent's surroundings. */
const inside = (parent: Placed, child: Placed) => { child.p.multiplyScalar(parent.s).applyQuaternion(parent.q).add(parent.p); child.q.premultiply(parent.q); child.s *= parent.s; return child; };
const work = { box: placed(), lid: placed(), slot: placed(), shown: placed(), jet: placed(), low: placed(), high: placed() };
const setTo = (g: Object3D, { p, q, s }: Placed) => { g.position.copy(p); g.quaternion.copy(q); g.scale.setScalar(Math.max(0.0001, s)); };
const NAMES = Object.keys(ITEMS) as ItemName[];

function Scene({ atRef, still, traveller, places, ticket, topic, papers, paper, onPaper, onPick }: CaseProps) {
  const rig = useRef<Group>(null);
  const luggage = useRef<Group>(null);
  const lid = useRef<Group>(null);
  const handle = useRef<Group>(null);
  const slider = useRef<Group>(null);
  const tab = useRef<Group>(null);
  const items = useRef<Partial<Record<ItemName, Group | null>>>({});
  const cover = useRef<Group>(null);
  const envelope = useRef<Group>(null);
  const flap = useRef<Group>(null);
  const letter = useRef<Group>(null);
  const sheets = useRef<(Group | null)[]>([]);
  const coins = useRef<(Group | null)[]>([]);
  const capBody = useRef<Group>(null);
  const tassel = useRef<Group>(null);
  const confetti = useRef<InstancedMesh>(null);
  const stub = useRef<Group>(null);
  const orbit = useRef<Group>(null);
  const jet = useRef<Group>(null);
  const hatch = useRef<Group>(null);
  const gear = useRef<Group>(null);
  const apron = useRef<Group>(null);
  const ramp = useRef<Group>(null);
  const clouds = useRef<(Group | null)[]>([]);
  const shadow = useRef<Group>(null);
  const life = useRef<Life>({ time: 0, tossed: -9, near: false, sent: -9, leaf: 0, leafGoal: 0, tear: 0, tearGoal: 0, hang: new Vector3(0, -1, 0), swing: new Vector3(), open: [] });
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
  }, [invalidate, wide, traveller, places, ticket, topic, paper]);

  useEffect(() => {
    PIECES.forEach((_, i) => confetti.current?.setColorAt(i, new Color([...TINTS, "#c2352b", BLUE][i % 7])));
    if (confetti.current?.instanceColor) confetti.current.instanceColor.needsUpdate = true;
  }, []);

  useFrame(({ pointer, gl }, delta) => {
    if (!rig.current || !luggage.current) return;
    const goal = still ? Math.round(atRef.current) : atRef.current;
    const dt = Math.min(delta, 0.05);
    const ease = still ? 1 : 1 - Math.exp(-dt * 10);
    now.current = now.current === null ? goal : now.current + (goal - now.current) * ease;
    if (Math.abs(goal - now.current) < 0.0004) now.current = goal;
    const t = now.current;
    if (!still) {
      tilt.current.x += (pointer.y * -0.05 - tilt.current.x) * ease * 0.5;
      tilt.current.y += (pointer.x * 0.1 - tilt.current.y) * ease * 0.5;
    }
    rig.current.rotation.set(0.04 + tilt.current.x, tilt.current.y, 0);

    // Objects on show keep moving gently. Out of view, or with reduced motion on, nothing runs.
    const me = life.current;
    const live = !still && ((t > 1.5 && t < 7.6) || t > 8.4) && gl.domElement.getBoundingClientRect().bottom > 0;
    if (live) me.time += dt;
    const time = me.time;
    const settle = still ? 1 : 1 - Math.exp(-dt * 6);

    // The case, its zip and its lid.
    const box = place(casePose(t, wide), work.box);
    const zip = zipOpen(t);
    const open = lidOpen(t);
    if (lid.current) lid.current.rotation.y = -open * 3.02;
    if (handle.current) {
      // The rods shorten as the grip comes down, so nothing pokes into the open case.
      const up = handleUp(t);
      handle.current.position.y = 1.67 + up * 0.55;
      handle.current.children[0].scale.y = 0.2 + up * 0.8;
    }
    if (slider.current) {
      const u = clamp(zip, 0.004, 0.996);
      const at = TRACK.getPointAt(u);
      const along = TRACK.getTangentAt(u);
      slider.current.position.set(at.x, at.y, 0);
      slider.current.rotation.z = Math.atan2(along.y, along.x);
      // The tab lags behind while the slider runs.
      if (tab.current) tab.current.rotation.z = -Math.sin(zip * Math.PI) * 0.7 * Math.sign(3 - t);
    }

    const pose = place(parked(wide), work.jet);
    const load = loading(t);
    if (load > 0) {
      // Across the apron to the foot of the ramp, up the ramp, then through the hatch.
      const lie = (at: Vector3, out: Placed) => { out.p.copy(at); out.q.setFromEuler(euler.set(-Math.PI / 2 + 0.22, 0, 0)); out.s = 0.29; return inside(pose, out); };
      const low = lie(RAMP.low, work.low);
      const high = lie(RAMP.high, work.high);
      const a = during(load, 0, 0.45);
      const b = during(load, 0.4, 1);
      box.p.lerp(low.p, a).lerp(high.p, b);
      box.p.y += Math.sin(a * Math.PI) * 0.22 * pose.s;
      box.q.slerp(low.q, a);
      box.s += (low.s - box.s) * a;
      if (b > 0.55) box.p.addScaledVector(scratch.v.set(0, 0.1, -0.95).applyQuaternion(pose.q), pose.s * ((b - 0.55) / 0.45));
    }
    setTo(luggage.current, box);
    luggage.current.visible = load < 0.985;

    // The lid swings on its left edge, and anything packed in it goes along.
    work.lid.p.set(-SIZE.w / 2, 0, 0).add(scratch.v.set(SIZE.w / 2, 0, 0).applyAxisAngle(UP, -open * 3.02));
    work.lid.q.setFromAxisAngle(UP, -open * 3.02);
    work.lid.s = 1;
    inside(box, work.lid);
    for (const name of NAMES) {
      const group = items.current[name];
      if (!group) continue;
      const item = ITEMS[name];
      const into = stored(t, item.stop);
      const come = arriving(t, item.stop);
      group.visible = come > 0 && (into < 1 || open > 0.015);
      if (!group.visible) continue;
      const shown = place(wide ? item.wide : item.tall, work.shown);
      const show = showing(t, item.stop);
      if (!still) shown.q.premultiply(scratch.q.setFromAxisAngle(UP, (t - item.stop) * 0.7 * show + (1 - come) * 1.4));
      shown.p.x += (1 - come) * (wide ? 5.5 : 2.6);
      const slot = inside(item.half === "lid" ? work.lid : box, place(item.slot, work.slot));
      shown.p.lerp(slot.p, into);
      shown.p.y += Math.sin(into * Math.PI) * (wide ? 0.45 : 0.2);
      shown.p.z += Math.sin(into * Math.PI) * 0.7;
      shown.q.slerp(slot.q, into);
      shown.s += (slot.s - shown.s) * into;
      setTo(group, shown);
    }

    const read = showing(t, ITEMS.passport.stop);
    if (cover.current) {
      cover.current.rotation.y = -3.02 * read;
      if (read < 0.05) me.leafGoal = 0;
      me.leaf += (me.leafGoal - me.leaf) * settle * 0.7;
      const flutter = live ? Math.max(0, Math.sin(time * 0.9)) ** 3 * 0.075 * read : 0;
      bend(leaves[0], clamp((read - 0.25) / 0.7) * 0.985, read);
      bend(leaves[1], (me.leaf * 0.965 + flutter * (1 - 2 * me.leaf)) * read, read);
      bend(leaves[2], 0, read);
    }

    const worn = showing(t, ITEMS.degree.stop);
    const arrived = worn > 0.8;
    if (arrived && !me.near && !still) me.tossed = time;
    me.near = arrived;
    if (capBody.current) {
      const u = clamp((time - me.tossed) / 1.45);
      const air = still ? 0 : 4 * u * (1 - u) * worn;
      const spin = still ? 0 : u * u * (3 - 2 * u) * Math.PI * 2;
      capBody.current.position.set(0, air * 0.62 + Math.sin(time * 1.4) * 0.05 * worn, 0);
      capBody.current.rotation.set(-spin + Math.sin(time * 1.1) * 0.05 * worn, Math.sin(time * 0.6) * 0.3 * worn + air * 0.7, Math.sin(time * 0.85) * 0.05 * worn);
    }
    if (confetti.current) throwConfetti(confetti.current, still || !arrived ? 0 : time - me.tossed - 0.42);
    if (tassel.current?.parent) {
      // Gravity seen from the cap: the tassel is pulled there, overshoots and calms down. Packed, it lies along the board.
      tassel.current.parent.getWorldQuaternion(scratch.q).invert();
      scratch.v.copy(DOWN).applyQuaternion(scratch.q).lerp(FOLDED, 1 - worn).normalize();
      if (still || worn < 0.98) { me.hang.copy(scratch.v); me.swing.set(0, 0, 0); }
      else {
        me.swing.addScaledVector(scratch.v.sub(me.hang), dt * 46).multiplyScalar(Math.exp(-dt * 2.6));
        me.hang.addScaledVector(me.swing, dt).normalize();
      }
      tassel.current.quaternion.setFromUnitVectors(DOWN, me.hang);
    }

    const written = showing(t, ITEMS.professor.stop);
    if (envelope.current && flap.current && letter.current) {
      // The flap opens first, then the letter comes out. A click sends it in and out once more.
      const lift = clamp((written - 0.45) / 0.55) * (1 - 0.8 * Math.sin(clamp((time - me.sent) / 1.3) * Math.PI));
      envelope.current.position.y = Math.sin(time * 1.2) * 0.05 * written - 0.38 * written;
      envelope.current.rotation.z = Math.sin(time * 0.8) * 0.025 * written;
      flap.current.rotation.x = -0.075 - clamp(written / 0.5) * 3.2;
      letter.current.position.y = -0.02 + lift * 1.02;
      letter.current.visible = written > 0.2;
    }

    const fan = showing(t, ITEMS.documents.stop);
    const count = sheets.current.length;
    let below = 0;
    // Room taken by the open sheet, eased, so the stack stays centred.
    const opened = me.open.slice(0, count - 1).reduce((n, o) => n + o, 0) * SHEET.gap;
    sheets.current.forEach((g, k) => {
      if (!g) return;
      const want = k === paper ? 1 : 0;
      const o = (me.open[k] = (me.open[k] ?? want) + (want - (me.open[k] ?? want)) * settle);
      // Each sheet sweeps out on its own curl, one after another, then settles into the stack.
      const e = clamp(fan * 1.75 - (k / count) * 0.75);
      const sweep = Math.sin(e * Math.PI);
      const side = k % 2 ? 1 : -1;
      const top = ((count - 1) * SHEET.step + opened) / 2 - k * SHEET.step - below;
      g.position.set(sweep * side * 1.05 + o * 0.13 * e, top * e + Math.sin(time * 1.3 + k * 0.55) * 0.018 * e + sweep * 0.3, (k - count / 2) * (0.026 + 0.075 * e) + sweep * (0.5 + k * 0.05));
      g.rotation.set(sweep * 0.5, sweep * side * 1.5 + o * 0.05 * e, sweep * side * -0.35);
      if (k !== count - 1) below += o * SHEET.gap;
    });

    const scatter = showing(t, ITEMS.money.stop);
    coins.current.forEach((g, k) => {
      if (!g) return;
      const angle = (k / COINS.length) * Math.PI * 2 + (t - ITEMS.money.stop) * 0.9 + time * 0.16;
      g.position.set(Math.cos(angle) * 1.72 * scatter, Math.sin(angle) * 1.72 * scatter, (k - 3.5) * 0.11 * (1 - scatter));
      g.rotation.set(0, Math.sin(angle * 2) * 0.5 * scatter, 0);
    });

    const torn = showing(t, ITEMS.deadline.stop);
    me.tear += (me.tearGoal - me.tear) * settle;
    if (torn < 0.05) me.tearGoal = 0;
    if (stub.current) {
      const loose = torn * (0.35 + me.tear * 0.65);
      stub.current.position.x = PASS.main / 2 + loose * 0.13;
      stub.current.rotation.set(0, -loose * 0.42 + Math.sin(time * 1.1) * 0.05 * torn, -loose * 0.13);
    }
    if (orbit.current) {
      orbit.current.visible = torn > 0.01;
      orbit.current.scale.setScalar(Math.max(0.001, torn));
      orbit.current.children[0].rotation.y = -(still ? 0.6 : time * 0.75);
    }

    // The airport, the plane and the sky.
    const here = airport(t);
    const up = climbing(t);
    const ground = wide ? GROUND.wide : GROUND.tall;
    if (apron.current) {
      apron.current.visible = here > 0.001;
      apron.current.position.y = ground - (1 - here) * 4;
    }
    if (ramp.current) setTo(ramp.current, place(parked(wide), work.low));
    if (ramp.current) {
      ramp.current.position.y -= ground;
      ramp.current.position.z += rampAway(t) * 6;
      ramp.current.visible = rampAway(t) < 0.99;
    }
    if (jet.current) {
      const flying = place(jetPose(t, wide), work.jet);
      flying.p.y += Math.sin(time * 1.1) * 0.05 * up;
      setTo(jet.current, flying);
      jet.current.visible = t > 8.18;
    }
    if (hatch.current) hatch.current.rotation.x = -2.15 * hatchOpen(t);
    if (gear.current) { gear.current.scale.y = Math.max(0.001, 1 - during(t, 9.76, 9.92)); gear.current.visible = t < 9.92; }
    clouds.current.forEach((g, k) => {
      if (!g) return;
      const [x, y, z, size] = CLOUDS[k];
      const span = wide ? 17 : 9;
      const drift = (((x * (wide ? 1 : 0.5) - (t - LAST) * 7 - time * 0.35 + span / 2) % span) + span) % span - span / 2;
      g.visible = up > 0.01;
      g.position.set(drift, y * (wide ? 1 : 0.75) - (1 - up) * 4, z);
      g.scale.setScalar(size * (wide ? 1 : 0.5));
    });

    if (shadow.current) {
      const flat = Math.min(1, Math.abs(casePose(t, wide).r[0]) / 0.7);
      shadow.current.visible = load < 0.05;
      shadow.current.position.set(box.p.x - (SIZE.w / 2) * box.s * open, box.p.y - (1.93 - flat * 0.85) * box.s, box.p.z - 0.2);
      shadow.current.scale.set(box.s * (1 + open * 0.55), box.s, box.s);
    }
    if (live || Math.abs(goal - t) > 0 || Math.abs(pointer.x * 0.1 - tilt.current.y) > 0.002) invalidate();
  });

  /** A second click on the object already on show makes it do something. */
  const play = (name: ItemName) => {
    const me = life.current;
    if (name === "passport") me.leafGoal = me.leafGoal ? 0 : 1;
    if (name === "degree" && !still && me.time - me.tossed > 1.4) me.tossed = me.time;
    if (name === "professor" && !still && me.time - me.sent > 1.3) me.sent = me.time;
    if (name === "deadline") me.tearGoal = me.tearGoal ? 0 : 1;
    invalidate();
  };
  const item = (name: ItemName, children: ReactNode) => (
    <group
      ref={(g) => { items.current[name] = g; }}
      onClick={(e) => { e.stopPropagation(); if (Math.round(atRef.current) === ITEMS[name].stop) play(name); else onPick(ITEMS[name].stop); }}
      onPointerOver={() => setHot(true)}
      onPointerOut={() => setHot(false)}
    >
      {children}
    </group>
  );
  useEffect(() => {
    document.body.style.cursor = hot ? "pointer" : "";
    return () => { document.body.style.cursor = ""; };
  }, [hot]);

  const steel = <meshStandardMaterial color="#aeb7c2" metalness={0.8} roughness={0.3} />;
  const rubber = <meshStandardMaterial color="#2b3038" roughness={0.6} />;
  return (
    <>
      <ambientLight intensity={0.25} />
      <directionalLight castShadow position={[-4, 6, 8]} intensity={1.5} shadow-mapSize={[2048, 2048]} shadow-radius={6} shadow-bias={-0.0006} shadow-normalBias={0.03}>
        <orthographicCamera attach="shadow-camera" args={[-7, 7, 6, -6, 1, 26]} />
      </directionalLight>
      <Environment resolution={128} frames={1} environmentIntensity={0.8}>
        <color attach="background" args={["#dfe5ec"]} />
        <Lightformer intensity={2.6} position={[0, 5, 3]} scale={[9, 3, 1]} rotation-x={Math.PI / 2} />
        <Lightformer intensity={2} position={[-6, 1, 3]} scale={[2, 7, 1]} rotation-y={Math.PI / 2} />
        <Lightformer intensity={1.1} position={[6, 0, 2]} scale={[2, 6, 1]} rotation-y={-Math.PI / 2} />
      </Environment>
      <group ref={rig}>
        <group ref={shadow}><mesh rotation-x={-Math.PI / 2.25}><planeGeometry args={[4.6, 2.6]} /><meshBasicMaterial map={blob} transparent depthWrite={false} toneMapped={false} /></mesh></group>
        <group ref={luggage}>
          <Half side={-1}>
            <group ref={slider}>
              <RoundedBox args={[0.2, 0.09, 0.15]} radius={0.03} position-y={0.03}><meshStandardMaterial color="#c9d0d9" metalness={0.85} roughness={0.22} /></RoundedBox>
              <group ref={tab} position-y={0.07}>
                <mesh position-y={0.07}><torusGeometry args={[0.055, 0.016, 10, 24]} />{steel}</mesh>
                <RoundedBox args={[0.1, 0.3, 0.035]} radius={0.016} position-y={0.26}><meshStandardMaterial color="#c2352b" roughness={0.5} /></RoundedBox>
              </group>
            </group>
            <group position-z={-0.35}>
              <group ref={handle}>
                <group>{[-0.42, 0.42].map((x) => <mesh key={x} position={[x, -0.35, 0]}><cylinderGeometry args={[0.035, 0.035, 0.7, 16]} />{steel}</mesh>)}</group>
                <RoundedBox args={[1.08, 0.17, 0.17]} radius={0.075}>{rubber}</RoundedBox>
              </group>
            </group>
          </Half>
          <group ref={lid} position-x={-SIZE.w / 2}><group position-x={SIZE.w / 2}><Half side={1}><group position-z={0.03}><Stickers places={places} /></group></Half></group></group>
        </group>
        {item("passport", <Passport traveller={traveller} places={places} cover={cover} />)}
        {item("degree", <group ref={capBody}><Cap tassel={tassel} /></group>)}
        {item("diploma", <Diploma />)}
        {item("professor", <group ref={envelope}><Envelope topic={topic} flap={flap} letter={letter} /></group>)}
        {item("documents", papers.map((title, k) => (
          <group key={title} ref={(g) => { sheets.current[k] = g; }} onClick={(e) => { if (Math.round(atRef.current) !== ITEMS.documents.stop) return; e.stopPropagation(); onPaper(k); }}><Sheet title={title} k={k} /></group>
        )))}
        {item("money", COINS.map((mark, k) => <group key={mark} ref={(g) => { coins.current[k] = g; }}><Coin mark={mark} silver={k % 3 === 1} /></group>))}
        {item("deadline", (
          <>
            <Ticket ticket={ticket} stub={stub} />
            <group ref={orbit} rotation={[0.42, 0, 0.2]}>
              <group>
                <group position-x={ORBIT} rotation-y={Math.PI / 2} scale={0.36}><Plane /></group>
                {TRAIL.map(({ a, size }) => <mesh key={a} position={[Math.cos(a) * ORBIT, 0, Math.sin(a) * ORBIT]}><sphereGeometry args={[size, 8, 6]} /><meshBasicMaterial color="#8391a8" /></mesh>)}
              </group>
            </group>
          </>
        ))}
        <group position={wide ? ITEMS.degree.wide.p : ITEMS.degree.tall.p} scale={wide ? 1 : 0.5}>
          <instancedMesh ref={confetti} args={[undefined, undefined, PIECES.length]} visible={false} frustumCulled={false}><planeGeometry args={[0.1, 0.065]} /><meshStandardMaterial side={2} roughness={0.6} /></instancedMesh>
        </group>
        <group ref={jet}><Jet hatch={hatch} gear={gear} /></group>
        <group ref={apron}>
          <mesh rotation-x={-Math.PI / 2} position={[0, -0.01, 0]}><planeGeometry args={[60, 14]} /><meshStandardMaterial color="#b4bfcc" roughness={1} /></mesh>
          {Array.from({ length: 13 }, (_, i) => <mesh key={i} rotation-x={-Math.PI / 2} position={[-12 + i * 2, 0, -3.4]}><planeGeometry args={[1.1, 0.13]} /><meshStandardMaterial color="#ffffff" roughness={1} /></mesh>)}
          <mesh rotation-x={-Math.PI / 2} position={[0, 0, 2.6]}><planeGeometry args={[60, 0.09]} /><meshStandardMaterial color="#f2c23e" roughness={1} /></mesh>
          <group ref={ramp}><Ramp /></group>
        </group>
        {CLOUDS.map((_, k) => <group key={k} ref={(g) => { clouds.current[k] = g; }}><Cloud /></group>)}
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
