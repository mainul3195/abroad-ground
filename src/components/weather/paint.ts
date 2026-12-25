import type { Look, Rgb } from "./look";
import { mix } from "./look";

/**
 * Paints the land once per look on three see-through layers: far, middle and near.
 * The shader lights them, adds haze and moves them. Units are a 1600 x 900 picture.
 */
export const W = 1600;
export const H = 900;
export const HORIZON = 560;

type Ctx = CanvasRenderingContext2D;
type Rand = () => number;
export type Layers = { far: HTMLCanvasElement; mid: HTMLCanvasElement; near: HTMLCanvasElement; lights: HTMLCanvasElement };

export function random(seed: number): Rand {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const hex = (h: string): Rgb => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as Rgb;
const css = (c: Rgb, a = 1) => `rgb(${c.map((x) => Math.round(Math.min(1, Math.max(0, x)) * 255)).join(" ")} / ${a})`;
const WHITE: Rgb = [0.97, 0.985, 1];
const shade = (c: Rgb, t: number): Rgb => (t < 0 ? mix(c, [0.05, 0.07, 0.14], -t) : mix(c, [1, 0.99, 0.94], t));

/** Smooth 1D noise, -1 to 1. */
function wave(seed: number) {
  const at = (i: number) => random((i * 374761393 + seed * 668265263) | 0)() * 2 - 1;
  return (x: number) => {
    const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
    return at(i) * (1 - u) + at(i + 1) * u;
  };
}
type Line = (x: number) => number;
const rolling = (base: number, amp: number, len: number, seed: number): Line => {
  const n = wave(seed);
  return (x) => base - amp * (0.65 * n(x / len) + 0.25 * n((x / len) * 2.3 + 9) + 0.1 * n((x / len) * 6 + 40));
};
const jagged = (base: number, amp: number, len: number, seed: number): Line => {
  const n = wave(seed);
  return (x) => {
    let y = 0, a = 1, l = len, total = 0;
    for (let i = 0; i < 6; i++) { y += a * (1 - Math.abs(n(x / l + i * 17))) ** 1.6; total += a; a *= 0.45; l *= 0.47; }
    return base - amp * (y / total);
  };
};

function land(ctx: Ctx, line: Line, top: Rgb, bottom: Rgb, until = H) {
  let min = H;
  ctx.beginPath();
  ctx.moveTo(-10, until);
  for (let x = -10; x <= W + 10; x += 4) { const y = line(x); min = Math.min(min, y); ctx.lineTo(x, y); }
  ctx.lineTo(W + 10, until);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, min, 0, until);
  g.addColorStop(0, css(top));
  g.addColorStop(1, css(bottom));
  ctx.fillStyle = g;
  ctx.fill();
}

type Palette = { grass: Rgb; grassLow: Rgb; leafs: Rgb[]; trunk: Rgb; rock: Rgb; stone: Rgb; roof: Rgb };
function palette(l: Look): Palette {
  const straw = hex("#c9a862"), green = hex("#6f9f4c"), sand = hex("#dcb679");
  let grass = mix(straw, green, l.lush);
  if (l.land === "desert") grass = mix(sand, hex("#b9a35f"), l.lush * 0.5);
  if (l.leaf === "autumn") grass = mix(grass, hex("#b98b45"), 0.4);
  if (l.leaf === "bare") grass = mix(grass, hex("#94875f"), 0.55);
  grass = mix(grass, WHITE, l.snowCover * 0.94);
  const flowers: Record<string, string[]> = {
    pink: ["#c9718f", "#eea3bb", "#f8c6d5", "#fff0f4"], white: ["#b9b9a6", "#e4e4d6", "#f6f6ee", "#ffffff"],
    purple: ["#6a4aa8", "#8b68cc", "#ab8ce4", "#d2bff6"], tulip: ["#4f7d3b", "#6d9d4c", "#8fbd63", "#b9da8a"],
  };
  const sets: Record<Look["leaf"], string[]> = {
    bare: ["#7a6a55", "#8b7a63", "#9b8a72", "#a99a84"], blossom: flowers[l.bloom ?? "pink"],
    fresh: ["#4f8a3a", "#74ad4a", "#9ccb62", "#cbe68d"], green: ["#2c5e34", "#40803f", "#5c9e4d", "#8cc068"],
    autumn: ["#8e2f1c", "#c9502a", "#e88a2e", "#f7c04a"], palm: ["#25603a", "#3a8447", "#5ba552", "#98cf6e"], dry: ["#6d6a3c", "#8c8748", "#a9a35a", "#c9c47c"],
  };
  return {
    grass, grassLow: shade(grass, l.snowCover > 0.5 ? -0.12 : -0.3), leafs: sets[l.leaf].map(hex), trunk: hex(l.leaf === "palm" ? "#8d7459" : "#54423a"),
    rock: l.land === "desert" ? hex("#b97f55") : hex("#7386a0"), stone: hex(l.land === "desert" || l.land === "tropic" ? "#ead7b8" : "#d9c3a5"), roof: hex(l.land === "desert" ? "#c08a5e" : "#7d5148"),
  };
}

/** Soft dabs of leaves or flowers. Dark ones low, light ones towards the sun. */
function canopy(ctx: Ctx, r: Rand, x: number, y: number, rx: number, ry: number, colours: Rgb[], count: number, dab: number, snow = 0) {
  for (let i = 0; i < count; i++) {
    const t = i / count, a = r() * Math.PI * 2, d = Math.sqrt(r());
    const px = Math.cos(a) * d, py = Math.sin(a) * d;
    const lit = (-px * 0.35 - py * 0.75) * 0.5 + 0.5;
    const c = colours[Math.min(colours.length - 1, Math.floor((lit * 0.72 + r() * 0.38) * colours.length * (0.55 + t * 0.5)))];
    ctx.fillStyle = css(snow > 0 && lit > 0.62 && r() < snow ? WHITE : c, 0.82);
    ctx.beginPath();
    ctx.ellipse(x + px * rx, y + py * ry, dab * (0.6 + r() * 0.9), dab * (0.4 + r() * 0.5), r() * 3, 0, 7);
    ctx.fill();
  }
}

type Limb = { x: number; y: number; a: number; w: number; x2: number; y2: number; depth: number };
function grow(r: Rand, x: number, y: number, angle: number, length: number, width: number, depth: number, out: Limb[], tips: [number, number, number][]) {
  const bend = angle + (r() - 0.5) * (depth === 7 ? 0 : 0.34);
  const x2 = x + Math.cos(bend) * length, y2 = y + Math.sin(bend) * length;
  out.push({ x, y, a: bend, w: width, x2, y2, depth });
  if (depth <= 2) tips.push([x2, y2, depth]);
  if (depth === 0) return;
  const forks = depth > 5 ? 3 : depth > 3 ? 2 : 2 + Math.round(r() * 0.8);
  for (let i = 0; i < forks; i++) {
    const side = forks === 1 ? 0 : (i / (forks - 1)) * 2 - 1;
    grow(r, x2, y2, bend + side * (0.3 + r() * 0.34) - Math.cos(bend) * 0.06, length * (depth === 7 ? 0.62 : 0.72 + r() * 0.16), width * (0.6 + r() * 0.08), depth - 1, out, tips);
  }
}

function limbs(ctx: Ctx, list: Limb[], trunk: Rgb, snow: number) {
  ctx.lineCap = "round";
  for (const [dx, dw, c, a] of [[0, 1, shade(trunk, -0.25), 1], [-0.18, 0.6, trunk, 1], [-0.3, 0.2, shade(trunk, 0.32), 0.7]] as const) {
    ctx.strokeStyle = css(c, a);
    for (const l of list) {
      ctx.lineWidth = Math.max(0.7, l.w * dw);
      ctx.beginPath();
      ctx.moveTo(l.x + l.w * dx, l.y);
      ctx.quadraticCurveTo((l.x + l.x2) / 2 + l.w * dx - 2, (l.y + l.y2) / 2 + 3, l.x2 + l.w * dx * 0.7, l.y2);
      ctx.stroke();
    }
  }
  if (snow < 0.15) return;
  ctx.strokeStyle = css(WHITE, 0.95);
  for (const l of list) {
    const flat = Math.abs(Math.cos(l.a));
    if (flat < 0.35) continue;
    ctx.lineWidth = Math.max(0.9, l.w * 0.42 * snow * flat + 0.7);
    ctx.beginPath();
    ctx.moveTo(l.x, l.y - l.w * 0.42);
    ctx.quadraticCurveTo((l.x + l.x2) / 2 - 2, (l.y + l.y2) / 2 + 3 - l.w * 0.42, l.x2, l.y2 - l.w * 0.3);
    ctx.stroke();
  }
}

function bigTree(ctx: Ctx, r: Rand, x: number, y: number, size: number, l: Look, p: Palette) {
  const list: Limb[] = [], tips: [number, number, number][] = [];
  grow(r, x, y - size * 0.02, -Math.PI / 2, size * 0.24, size * 0.062, 7, list, tips);
  // Roots spread into the ground, with a shadow beside them.
  const wide = size * 0.031, shadow = ctx.createRadialGradient(0, 0, 0, 0, 0, size * 0.42);
  shadow.addColorStop(0, "rgb(20 30 50 / 0.34)"); shadow.addColorStop(1, "rgb(20 30 50 / 0)");
  ctx.save(); ctx.translate(x - size * 0.09, y + 10); ctx.scale(1, 0.13); ctx.fillStyle = shadow; ctx.fillRect(-size, -size, size * 2, size * 2); ctx.restore();
  for (const [k, c] of [[1, shade(p.trunk, -0.25)], [0.62, p.trunk]] as const) {
    ctx.fillStyle = css(c);
    ctx.beginPath(); ctx.moveTo(x - wide * k * 0.9, y - size * 0.09);
    ctx.bezierCurveTo(x - wide * k, y - size * 0.03, x - wide * 1.6 * k, y + 2, x - wide * 3 * k, y + 9);
    ctx.quadraticCurveTo(x - wide * k, y + 5, x - wide * 0.3, y + 13); ctx.quadraticCurveTo(x + wide * k, y + 4, x + wide * 2.7 * k, y + 10);
    ctx.bezierCurveTo(x + wide * 1.4 * k, y, x + wide * k, y - size * 0.03, x + wide * 0.9 * k, y - size * 0.09); ctx.fill();
  }
  limbs(ctx, list, p.trunk, l.snowCover);
  if (l.leaf === "bare") return;
  const thick = l.leaf === "fresh" ? 13 : l.leaf === "autumn" ? 17 : 22;
  for (const pass of [0, 1]) for (const [tx, ty, d] of tips) {
    if (d === 2 && pass === 1) continue;
    const spread = size * (0.036 + r() * 0.028);
    canopy(ctx, r, tx, ty + (pass ? -spread * 0.25 : spread * 0.2), spread * 1.35, spread, pass ? p.leafs.slice(1) : p.leafs.slice(0, 3), Math.round(thick * (pass ? 0.9 : 1)), size * 0.0062);
  }
}

function smallTree(ctx: Ctx, r: Rand, x: number, y: number, size: number, l: Look, p: Palette) {
  ctx.lineCap = "round";
  ctx.strokeStyle = css(shade(p.trunk, -0.1));
  ctx.lineWidth = size * 0.07;
  ctx.beginPath(); ctx.moveTo(x, y + 2); ctx.lineTo(x + size * 0.02, y - size * 0.5); ctx.stroke();
  if (l.leaf === "bare") {
    const list: Limb[] = [];
    grow(r, x, y - size * 0.3, -Math.PI / 2, size * 0.24, size * 0.05, 4, list, []);
    limbs(ctx, list, p.trunk, l.snowCover);
    return;
  }
  for (const [ox, oy, s] of [[-0.18, -0.55, 0.26], [0.2, -0.58, 0.27], [0, -0.78, 0.3]]) canopy(ctx, r, x + ox * size, y + oy * size, s * size, s * size * 0.86, p.leafs, 95, size * 0.034);
}

function conifer(ctx: Ctx, r: Rand, x: number, y: number, size: number, snow: number) {
  const dark = hex("#24473c"), light = hex("#4d7d5c");
  ctx.fillStyle = "#4a3a31";
  ctx.fillRect(x - size * 0.025, y - size * 0.1, size * 0.05, size * 0.12);
  for (let i = 0; i < 7; i++) {
    const t = i / 7, top = y - size * (0.36 + t * 0.64) , half = size * 0.23 * (1 - t * 0.86), drop = size * 0.23;
    ctx.fillStyle = css(mix(dark, light, t * 0.6 + r() * 0.15));
    ctx.beginPath();
    ctx.moveTo(x, top);
    ctx.quadraticCurveTo(x + half * 0.3, top + drop * 0.6, x + half, top + drop);
    for (let k = 1; k <= 6; k++) ctx.lineTo(x + half - (half * 2 * k) / 6, top + drop * (k % 2 ? 0.84 : 1.02));
    ctx.quadraticCurveTo(x - half * 0.3, top + drop * 0.6, x, top);
    ctx.fill();
    if (snow > 0.1) {
      ctx.strokeStyle = css(WHITE, 0.55 + snow * 0.4);
      ctx.lineWidth = size * 0.035 * snow;
      ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(x - half * 0.86, top + drop * 0.86); ctx.quadraticCurveTo(x - half * 0.28, top + drop * 0.5, x, top + drop * 0.06); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x + half * 0.2, top + drop * 0.6); ctx.lineTo(x + half * 0.72, top + drop * 0.84); ctx.stroke();
    }
  }
}

function palm(ctx: Ctx, r: Rand, x: number, y: number, size: number, lean: number, p: Palette) {
  const tx = x + lean * size, ty = y - size;
  ctx.lineCap = "round";
  for (let i = 0; i < 26; i++) {
    const t = i / 26, q = t * t;
    ctx.strokeStyle = css(shade(p.trunk, i % 2 ? 0.12 : -0.18));
    ctx.lineWidth = size * (0.045 - t * 0.018);
    ctx.beginPath();
    ctx.moveTo(x + (tx - x) * q, y - size * t);
    ctx.lineTo(x + (tx - x) * ((i + 1) / 26) ** 2, y - size * ((i + 1) / 26));
    ctx.stroke();
  }
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + r() * 0.3, len = size * (0.36 + r() * 0.14), dx = Math.cos(a) * len, rise = Math.sin(a) * len * 0.42 - len * 0.16;
    const colour = p.leafs[i % 3], mx = tx + dx * 0.55, my = ty + rise - len * 0.2, ex = tx + dx, ey = ty + rise + len * 0.5;
    ctx.strokeStyle = css(shade(colour, -0.12)); ctx.lineWidth = size * 0.009;
    ctx.beginPath(); ctx.moveTo(tx, ty); ctx.quadraticCurveTo(mx, my, ex, ey); ctx.stroke();
    ctx.lineWidth = Math.max(0.8, size * 0.0042);
    for (let k = 2; k < 58; k++) {
      const t = k / 58, u = 1 - t;
      const bx = u * u * tx + 2 * u * t * mx + t * t * ex, by = u * u * ty + 2 * u * t * my + t * t * ey, leaf = size * 0.074 * Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.12)) + 2;
      ctx.strokeStyle = css(p.leafs[(k + i) % 3 + (r() < 0.2 ? 1 : 0)], 0.95);
      for (const side of [-1, 1]) { ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + Math.sign(dx || 1) * leaf * 0.5 + side * leaf * 0.2, by + leaf * (side > 0 ? 0.95 : 0.55)); ctx.stroke(); }
    }
  }
}

/** The campus: a hall with a clock tower. Its windows glow in the dark. */
function campus(ctx: Ctx, glow: Ctx, x: number, y: number, s: number, l: Look, p: Palette) {
  const wall = p.stone, dark = shade(wall, -0.24), snow = l.snowCover, warm = "#ffd27a";
  const box = (bx: number, by: number, w: number, h: number) => {
    const g = ctx.createLinearGradient(bx, 0, bx + w, 0);
    g.addColorStop(0, css(shade(wall, 0.18))); g.addColorStop(1, css(dark));
    ctx.fillStyle = g; ctx.fillRect(bx, by, w, h);
  };
  const windows = (bx: number, by: number, cols: number, rows: number, dx: number, dy: number, w: number, h: number) => {
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) for (const c of [ctx, glow]) {
      c.fillStyle = c === ctx ? css(hex("#4a5a72")) : (i * 7 + j * 3) % 5 ? warm : "#ffb95c";
      c.beginPath(); c.roundRect(bx + i * dx, by + j * dy, w, h, [w / 2, w / 2, 0, 0]); c.fill();
    }
  };
  const roof = (points: [number, number][]) => {
    ctx.fillStyle = css(mix(p.roof, WHITE, snow * 0.92));
    ctx.beginPath(); points.forEach(([a, b], i) => (i ? ctx.lineTo(a, b) : ctx.moveTo(a, b))); ctx.closePath(); ctx.fill();
  };
  for (const side of [-1, 1]) {
    const bx = x + side * s * 1.02 - s * 0.62;
    box(bx, y - s * 0.5, s * 1.24, s * 0.5);
    roof([[bx - 5, y - s * 0.5], [bx + s * 0.12, y - s * 0.68], [bx + s * 1.12, y - s * 0.68], [bx + s * 1.24 + 5, y - s * 0.5]]);
    windows(bx + s * 0.1, y - s * 0.41, 7, 2, s * 0.157, s * 0.2, s * 0.075, s * 0.13);
  }
  box(x - s * 0.44, y - s * 0.68, s * 0.88, s * 0.68);
  roof([[x - s * 0.5, y - s * 0.67], [x, y - s * 0.96], [x + s * 0.5, y - s * 0.67]]);
  ctx.fillStyle = css(shade(wall, 0.35));
  for (let i = 0; i < 5; i++) ctx.fillRect(x - s * 0.37 + i * s * 0.172, y - s * 0.6, s * 0.055, s * 0.6);
  for (const c of [ctx, glow]) { c.fillStyle = c === ctx ? css(hex("#4b3a35")) : "#ffc56a"; c.beginPath(); c.roundRect(x - s * 0.07, y - s * 0.3, s * 0.14, s * 0.3, [s * 0.07, s * 0.07, 0, 0]); c.fill(); }
  box(x - s * 0.13, y - s * 1.62, s * 0.26, s * 0.78);
  roof([[x - s * 0.17, y - s * 1.6], [x, y - s * 2.06], [x + s * 0.17, y - s * 1.6]]);
  windows(x - s * 0.075, y - s * 1.22, 2, 1, s * 0.09, 0, s * 0.055, s * 0.17);
  for (const c of [ctx, glow]) { c.fillStyle = c === ctx ? "#fdf8ea" : "#fff1c4"; c.beginPath(); c.arc(x, y - s * 1.42, s * 0.078, 0, 7); c.fill(); }
  ctx.strokeStyle = "#3a3230"; ctx.lineWidth = Math.max(1, s * 0.012);
  ctx.beginPath(); ctx.moveTo(x, y - s * 1.42); ctx.lineTo(x, y - s * 1.47); ctx.moveTo(x, y - s * 1.42); ctx.lineTo(x + s * 0.035, y - s * 1.4); ctx.stroke();
}

function towers(ctx: Ctx, glow: Ctx, r: Rand, base: number, tall: number, colour: Rgb, wide: number) {
  for (let x = -20; x < W + 20;) {
    const w = wide * (0.6 + r() * 0.9), near = Math.exp(-(((x - W * 0.6) / (W * 0.33)) ** 2)), h = tall * (0.22 + 0.78 * near * (0.35 + r() * 0.65) + r() * 0.12);
    const c = shade(colour, (r() - 0.5) * 0.18);
    const g = ctx.createLinearGradient(x, 0, x + w, 0);
    g.addColorStop(0, css(shade(c, 0.16))); g.addColorStop(1, css(shade(c, -0.1)));
    ctx.fillStyle = g;
    ctx.fillRect(x, base - h, w, h + 60);
    if (r() < 0.25) ctx.fillRect(x + w * 0.45, base - h - tall * 0.1, 2.5, tall * 0.1);
    else if (r() < 0.4) ctx.fillRect(x + w * 0.2, base - h - tall * 0.045, w * 0.6, tall * 0.05);
    for (let wx = x + 5; wx < x + w - 6; wx += 8) for (let wy = base - h + 8; wy < base - 4; wy += 11) {
      ctx.fillStyle = css(shade(c, 0.3), 0.5); ctx.fillRect(wx, wy, 4, 5.5);
      if (r() < 0.42) { glow.fillStyle = r() < 0.8 ? "#ffd58a" : "#bfe0ff"; glow.fillRect(wx, wy, 4, 5.5); }
    }
    x += w + (r() < 0.3 ? r() * 14 : 0);
  }
}

function peaks(ctx: Ctx, r: Rand, base: number, amp: number, len: number, seed: number, rock: Rgb, snowLine: number) {
  const line = jagged(base, amp, len, seed), n = wave(seed + 5);
  land(ctx, line, shade(rock, 0.08), shade(rock, 0.24), HORIZON + 90);
  // Ridges in the rock: light on the left faces, shade on the right ones.
  for (let x = 0; x < W; x += 2.5) {
    const y = line(x), slope = line(x + 7) - line(x - 7), lit = slope < 0;
    const reach = (base - y) * (0.35 + 0.5 * r());
    const high = (base - y) / amp > snowLine + n(x / 26) * 0.13;
    ctx.strokeStyle = high ? css(lit ? WHITE : hex("#b4c6e0"), 0.8) : css(shade(rock, lit ? 0.3 : -0.2), 0.22);
    ctx.lineWidth = high ? 3.4 : 3;
    ctx.beginPath(); ctx.moveTo(x, y + 1);
    const run = high ? Math.max(6, (base - y - amp * snowLine) * (0.7 + r() * 0.55)) : reach;
    ctx.lineTo(x + (lit ? -0.32 : 0.32) * run, y + run); ctx.stroke();
  }
}

function ground(ctx: Ctx, r: Rand, line: Line, l: Look, p: Palette, from: number, size: number, count: number) {
  if (l.snowCover > 0.35) {
    for (let i = 0; i < count / 5; i++) {
      const x = r() * W, y = line(x) + 12 + r() * (H - from), w = 60 + r() * 190;
      const g = ctx.createRadialGradient(x, y, 0, x, y, w);
      g.addColorStop(0, css(r() < 0.5 ? [1, 1, 1] : hex("#b9cbe4"), 0.2)); g.addColorStop(1, css([1, 1, 1], 0));
      ctx.save(); ctx.translate(0, y * 0.82); ctx.scale(1, 0.18); ctx.fillStyle = g; ctx.fillRect(x - w, y - w, w * 2, w * 2); ctx.restore();
    }
    return;
  }
  for (let i = 0; i < count; i++) {
    const x = r() * W, top = line(x), depth = r() ** 0.7, y = top + depth * (H - top), s = size * (0.45 + depth);
    if (l.land === "desert") {
      ctx.strokeStyle = css(shade(p.grass, r() < 0.5 ? 0.25 : -0.18), 0.28); ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + s * 2.4, y - s * 0.3, x + s * 5, y + s * 0.15); ctx.stroke();
      continue;
    }
    ctx.strokeStyle = css(shade(p.grass, r() * 0.5 - 0.25), 0.75); ctx.lineWidth = 1 + depth * 1.1;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + s * 0.1, y - s * 0.6, x + (r() - 0.35) * s * 0.8, y - s); ctx.stroke();
  }
}

/** Petals or leaves that have already fallen under the tree. */
function fallen(ctx: Ctx, r: Rand, x: number, y: number, spread: number, colours: Rgb[], count: number) {
  for (let i = 0; i < count; i++) {
    const a = (r() + r() + r() - 1.5) * spread, d = (r() + r() - 0.7) * 95;
    ctx.fillStyle = css(colours[Math.floor(r() * colours.length)], 0.85);
    ctx.beginPath(); ctx.ellipse(x + a, y + d, 2.5 + r() * 3.4, 1.3 + r() * 1.5, r() * 3, 0, 7); ctx.fill();
  }
}

function tulips(ctx: Ctx, r: Rand, line: Line) {
  const rows = ["#e0393e", "#f7b71d", "#f27ca2", "#fbf3e4", "#8d4fb5", "#f0672b"].map(hex);
  for (let row = 0; row < 13; row++) {
    const t = row / 13, y0 = 14 + t * t * 285, s = 3 + t * 11, c = rows[row % rows.length];
    for (let x = -10; x < W + 10; x += s * 0.75) {
      const y = line(x) + y0 + (r() - 0.5) * s;
      ctx.strokeStyle = css(hex(r() < 0.5 ? "#4d8a3f" : "#6fae52")); ctx.lineWidth = s * 0.16;
      ctx.beginPath(); ctx.moveTo(x, y + s * 1.9); ctx.lineTo(x, y); ctx.stroke();
      ctx.fillStyle = css(shade(c, (r() - 0.4) * 0.35));
      ctx.beginPath(); ctx.ellipse(x, y, s * 0.36, s * 0.55, 0, 0, 7); ctx.fill();
    }
  }
}

function lamp(ctx: Ctx, glow: Ctx, x: number, y: number, s: number, snow: number) {
  ctx.strokeStyle = "#2f3440"; ctx.lineWidth = s * 0.035; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - s); ctx.stroke();
  ctx.fillStyle = "#2f3440"; ctx.fillRect(x - s * 0.05, y - s * 0.06, s * 0.1, s * 0.06);
  ctx.fillStyle = "#f7edd0"; ctx.beginPath(); ctx.roundRect(x - s * 0.055, y - s * 1.14, s * 0.11, s * 0.15, s * 0.03); ctx.fill();
  ctx.fillStyle = snow > 0.2 ? css(WHITE) : "#2f3440"; ctx.beginPath(); ctx.moveTo(x - s * 0.085, y - s * 1.13); ctx.lineTo(x, y - s * 1.22); ctx.lineTo(x + s * 0.085, y - s * 1.13); ctx.fill();
  const halo = glow.createRadialGradient(x, y - s * 1.06, 0, x, y - s * 1.06, s * 0.95);
  halo.addColorStop(0, "rgb(255 236 180 / 1)"); halo.addColorStop(0.09, "rgb(255 214 130 / 0.75)"); halo.addColorStop(0.35, "rgb(255 190 100 / 0.17)"); halo.addColorStop(1, "rgb(255 180 90 / 0)");
  glow.fillStyle = halo; glow.fillRect(x - s, y - s * 2.05, s * 2, s * 2);
}

function bench(ctx: Ctx, x: number, y: number, s: number, snow: number) {
  ctx.fillStyle = "#33373f"; for (const dx of [-0.8, 0.72]) ctx.fillRect(x + dx * s, y - s * 0.62, s * 0.07, s * 0.62);
  ctx.fillStyle = "#8a5a3a"; for (const dy of [-0.66, -0.52, -0.3]) ctx.fillRect(x - s * 0.92, y + dy * s, s * 1.84, s * 0.085);
  if (snow > 0.2) { ctx.fillStyle = css(WHITE); for (const dy of [-0.72, -0.37]) { ctx.beginPath(); ctx.roundRect(x - s * 0.94, y + dy * s, s * 1.88, s * 0.1 * (0.6 + snow), s * 0.05); ctx.fill(); } }
}

function layer(scale: number): [HTMLCanvasElement, Ctx] {
  const c = document.createElement("canvas");
  c.width = Math.round(W * scale); c.height = Math.round(H * scale);
  const ctx = c.getContext("2d")!;
  ctx.scale(scale, scale);
  return [c, ctx];
}

export function paint(l: Look, seed: number, scale: number): Layers {
  const [far, f] = layer(scale), [mid, m] = layer(scale), [near, n] = layer(scale), [lights, g] = layer(scale);
  const p = palette(l), r = random(seed), snow = l.snowCover;
  const haze = (c: Rgb, t: number) => mix(c, [0.72, 0.82, 0.92], t);
  const rock = mix(p.rock, hex("#6f8b7a"), l.land === "mountain" ? l.lush * 0.25 : 0);

  // Far away.
  if (l.land === "mountain") {
    peaks(f, r, 575, 330, 420, seed + 1, haze(rock, 0.42), snow > 0.3 ? 0.18 : 0.62);
    peaks(f, r, 590, 215, 300, seed + 2, haze(rock, 0.14), snow > 0.3 ? 0.12 : 0.86);
  } else if (l.land === "desert") {
    land(f, jagged(560, 95, 520, seed + 1), haze(p.rock, 0.42), haze(p.grass, 0.3));
    land(f, rolling(545, 46, 430, seed + 2), haze(shade(p.grass, 0.12), 0.12), p.grass);
  } else if (l.land === "coast") {
    land(f, (x) => Math.min(HORIZON + 2, rolling(HORIZON + 30, 120, 480, seed + 1)(x) + Math.max(0, 700 - x) * 0.16), haze(mix(shade(p.grass, -0.2), rock, 0.5), 0.45), haze(p.grass, 0.35), HORIZON + 6);
    const sea = f.createLinearGradient(0, HORIZON, 0, 760), water = mix(hex("#4d93b8"), hex("#8398a6"), Math.min(1, l.cloud * 0.6 + l.rain * 0.4));
    sea.addColorStop(0, css(shade(water, 0.4))); sea.addColorStop(1, css(shade(water, -0.12)));
    f.fillStyle = sea; f.fillRect(0, HORIZON, W, H - HORIZON);
    for (let i = 0; i < 900; i++) { const t = r() ** 1.6, y = HORIZON + 2 + t * 200, w = 6 + t * 70 * r(); f.fillStyle = css(shade(water, r() < 0.6 ? 0.55 : -0.2), 0.32); f.fillRect(r() * W, y, w, 0.8 + t * 2); }
    for (const [sx, s] of [[610, 26], [735, 15]]) { f.fillStyle = "#fdfcf8"; f.beginPath(); f.moveTo(sx, HORIZON + s * 0.42); f.lineTo(sx, HORIZON + s * 0.4 - s * 1.7); f.quadraticCurveTo(sx + s * 0.9, HORIZON - s * 0.4, sx + s * 0.8, HORIZON + s * 0.36); f.fill(); f.fillStyle = "#59453d"; f.beginPath(); f.moveTo(sx - s * 0.5, HORIZON + s * 0.48); f.lineTo(sx + s * 0.95, HORIZON + s * 0.48); f.lineTo(sx + s * 0.7, HORIZON + s * 0.72); f.lineTo(sx - s * 0.32, HORIZON + s * 0.72); f.fill(); }
  } else if (l.land === "city") {
    land(f, rolling(555, 45, 500, seed + 1), haze(p.grass, 0.6), haze(p.grass, 0.45));
    towers(f, g, r, 590, 330, haze(hex("#8fa2bd"), 0.5), 46);
    g.globalCompositeOperation = "destination-out"; g.fillStyle = "rgb(0 0 0 / 0.35)"; g.fillRect(0, 0, W, H); g.globalCompositeOperation = "source-over";
    towers(f, g, r, 605, 215, haze(hex("#7387a6"), 0.2), 58);
  } else {
    const tall = l.land === "plain" ? 26 : l.land === "tropic" ? 150 : 105;
    const c = mix(shade(p.grass, -0.12), p.leafs[1], l.land === "tropic" ? 0.6 : 0.25);
    land(f, rolling(545, tall, 520, seed + 1), haze(c, 0.6), haze(c, 0.45));
    land(f, rolling(565, tall * 0.7, 340, seed + 2), haze(c, 0.38), haze(c, 0.22));
    land(f, rolling(588, tall * 0.42, 260, seed + 3), haze(c, 0.18), c);
  }

  // The campus and its trees.
  const [indoor, inside] = layer(scale);
  const slope = rolling(l.land === "coast" ? 668 : 628, 17, 460, seed + 4);
  land(m, slope, shade(p.grass, 0.08), p.grassLow);
  ground(m, r, slope, l, p, 628, 6, 900);
  const evergreens = l.land === "mountain" || (snow > 0.3 && l.land !== "city");
  const row = (count: number, dy: number, size: number, keep: (x: number) => boolean) => {
    for (let i = 0; i < count; i++) {
      const x = ((i + r() * 0.8) / count) * W, y = slope(x) + dy + r() * 7, s = size * (0.8 + r() * 0.45);
      if (!keep(x)) continue;
      if (l.leaf === "palm" && r() < 0.6) palm(m, r, x, y, s * 1.25, (r() - 0.5) * 0.25, p);
      else if (l.land === "desert" && r() < 0.45) continue;
      else if (evergreens && r() < 0.62) conifer(m, r, x, y, s * 1.35, snow);
      else smallTree(m, r, x, y, s, l, p);
    }
  };
  const cx = 890, away = (x: number) => Math.abs(x - cx) > 262;
  row(44, 2, 54, () => true);
  const under = m.createLinearGradient(0, slope(cx) + 12, 0, slope(cx) + 46);
  under.addColorStop(0, "rgb(20 30 50 / 0.26)"); under.addColorStop(1, "rgb(20 30 50 / 0)");
  m.fillStyle = under; m.beginPath(); m.moveTo(cx - 207, slope(cx) + 14); m.lineTo(cx + 207, slope(cx) + 14); m.lineTo(cx + 168, slope(cx) + 46); m.lineTo(cx - 240, slope(cx) + 46); m.fill();
  campus(m, inside, cx, slope(cx) + 16, 128, l, p);
  row(24, 24, 82, away);
  // A path from the front to the hall.
  m.fillStyle = css(mix(hex("#d8c7a6"), WHITE, snow * 0.7), 0.9);
  m.beginPath(); m.moveTo(cx - 13, slope(cx) + 16); m.bezierCurveTo(cx - 45, 720, cx - 215, 745, cx - 330, H); m.lineTo(cx - 90, H); m.bezierCurveTo(cx - 60, 780, cx + 26, 720, cx + 13, slope(cx) + 16); m.fill();

  // Nearer things hide the lights behind them.
  const stamp = (picture: HTMLCanvasElement, how: GlobalCompositeOperation) => { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = how; g.drawImage(picture, 0, 0); g.restore(); };
  stamp(mid, "destination-out");
  stamp(indoor, "source-over");

  // Close by.
  const front = rolling(808, 22, 700, seed + 7);
  const front2: Line = (x) => front(x) - Math.max(0, x - 1050) * 0.075;
  if (l.bloom === "tulip" && l.leaf === "blossom") {
    land(n, front2, shade(hex("#5f9a48"), 0.05), hex("#3f7034"));
    tulips(n, r, front2);
  } else {
    land(n, front2, shade(p.grass, 0.02), p.grassLow);
    ground(n, r, front2, l, p, 800, 15, 2600);
  }
  if (snow <= 0.35 && l.lush > 0.45 && ["fresh", "blossom", "green"].includes(l.leaf) && l.bloom !== "tulip") {
    for (let i = 0; i < 150; i++) { const x = r() * W, y = front2(x) + 6 + r() * 90; n.fillStyle = css(hex(["#ffffff", "#ffe27a", "#f6b5cf", "#c9b6f2"][i % 4])); n.beginPath(); n.arc(x, y, 1.6 + r() * 2.2, 0, 7); n.fill(); }
  }
  const tx = 1385, ty = front2(1385) + 30;
  if (l.leaf === "palm") { palm(n, r, tx + 60, ty, 560, -0.16, p); palm(n, r, tx + 135, ty + 12, 410, 0.12, p); }
  else if (l.land === "desert" && l.leaf === "dry") { palm(n, r, tx + 50, ty, 500, -0.08, { ...p, leafs: ["#4e6b3c", "#69854a", "#87a35a", "#b4c67e"].map(hex) }); palm(n, r, tx + 165, ty + 14, 345, 0.1, { ...p, leafs: ["#4e6b3c", "#69854a", "#87a35a", "#b4c67e"].map(hex) }); }
  else {
    if (l.leaf === "blossom" && l.bloom !== "tulip") fallen(n, r, tx - 20, ty + 12, 420, p.leafs.slice(1), 1100);
    if (l.leaf === "autumn") fallen(n, r, tx - 20, ty + 12, 460, p.leafs, 1000);
    bigTree(n, r, tx, ty, 700, l.bloom === "tulip" ? { ...l, leaf: "fresh" } : l, l.bloom === "tulip" ? { ...p, leafs: ["#4f8a3a", "#74ad4a", "#9ccb62", "#cbe68d"].map(hex) } : p);
  }
  if (snow > 0.35) for (let i = 0; i < 16; i++) {
    const x = r() * W, y = front2(x) + 18 + r() * 80, w = 90 + r() * 200, bank = n.createLinearGradient(0, y - w * 0.12, 0, y + w * 0.1);
    bank.addColorStop(0, "rgb(255 255 255 / 0.95)"); bank.addColorStop(1, "rgb(203 218 238 / 0)");
    n.fillStyle = bank; n.beginPath(); n.ellipse(x, y, w, w * 0.12, 0, 0, 7); n.fill();
  }
  bench(n, 1105, front2(1105) + 34, 58, snow);
  stamp(near, "destination-out");
  lamp(n, g, 1005, front2(1005) + 24, 182, snow);
  return { far, mid, near, lights };
}
