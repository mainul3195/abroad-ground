import { type Look, type Rgb, skyFor, type Sky } from "./look";
import { type Layers, paint } from "./paint";
import { BIT, BITS, QUAD, SCENE } from "./shaders";

const LAYERS = ["far", "mid", "near", "lights"] as const;
const LEVELS = ["cloud", "fog", "rain", "snow", "aurora", "storm", "wind", "warm", "sun"] as const;
const SKY = ["top", "mid", "low", "light", "cloudLit", "cloudShade"] as const;
/** How many of each particle at full strength on a large screen: snow, rain, petals, leaves, dust, splashes. */
const MOST = [900, 620, 170, 100, 90, 70];
const CHANGE = 1.5;

type Tones = { petal: Rgb; petal2: Rgb; leafA: Rgb; leafB: Rgb; dustColor: Rgb };
const rgb = (h: string): Rgb => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as Rgb;
function tones(l: Look): Tones {
  const [petal, petal2] = { pink: ["#f3a6c0", "#ffeaf1"], white: ["#f1f0e4", "#ffffff"], purple: ["#8f6ad2", "#cdb6f6"], tulip: ["#f7a8bf", "#ffe9ef"] }[l.bloom ?? "pink"];
  return { petal: rgb(petal), petal2: rgb(petal2), leafA: rgb(l.leaf === "autumn" ? "#c5442a" : "#7c9a45"), leafB: rgb(l.leaf === "autumn" ? "#f3b53f" : "#c2b45c"), dustColor: rgb(l.land === "desert" ? "#fbe2b0" : l.sun < 0 ? "#f7e98a" : "#fffbe0") };
}
const amounts = (l: Look) => [l.snow, l.rain, l.petals, l.leaves, l.dust, l.rain > 0.25 ? l.rain : 0];

export type Scene = {
  show(look: Look, instant?: boolean): void;
  run(): void;
  pause(): void;
  resize(): void;
  pointer(x: number, y: number): void;
  destroy(): void;
};

/** Returns null when the browser cannot draw it. The plain CSS sky then stays. `onReady` runs after the first picture. */
export function createScene(canvas: HTMLCanvasElement, first: Look, seed: number, options: { still: boolean; small: boolean; onReady?: () => void }): Scene | null {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false, powerPreference: "low-power" });
  if (!gl) return null;

  const build = (vertex: string, fragment: string) => {
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.bindAttribLocation(program, 0, "corner");
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) || gl.getAttachedShaders(program)!.map((s) => gl.getShaderInfoLog(s)).join("\n"));
    const at = new Map<string, WebGLUniformLocation | null>();
    return { program, u: (name: string) => { if (!at.has(name)) at.set(name, gl.getUniformLocation(program, name)); return at.get(name)!; } };
  };
  let sceneProgram: ReturnType<typeof build>, bitProgram: ReturnType<typeof build>;
  try { sceneProgram = build(QUAD, SCENE); bitProgram = build(BITS, BIT); } catch (error) {
    if (process.env.NODE_ENV !== "production") console.error(error);
    return null;
  }

  // One square for the scene, and the same square repeated for the particles.
  const square = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, square);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const quad = gl.createVertexArray(), bits = gl.createVertexArray();
  for (const array of [quad, bits]) { gl.bindVertexArray(array); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); }
  const density = options.small ? 0.42 : 1, most = MOST.map((n) => Math.round(n * density));
  const starts = most.map((_, i) => most.slice(0, i).reduce((a, b) => a + b, 0)), all = most.reduce((a, b) => a + b, 0);
  const data = new Float32Array(all * 5);
  most.forEach((count, kind) => { for (let i = 0; i < count; i++) data.set([Math.random(), Math.random(), Math.random(), Math.random(), kind], (starts[kind] + i) * 5); });
  const cloud = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, cloud);
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  const seedAt = gl.getAttribLocation(bitProgram.program, "seed"), kindAt = gl.getAttribLocation(bitProgram.program, "kind");
  const aim = (start: number) => {
    gl.vertexAttribPointer(seedAt, 4, gl.FLOAT, false, 20, start * 20);
    gl.vertexAttribPointer(kindAt, 1, gl.FLOAT, false, 20, start * 20 + 16);
  };
  gl.enableVertexAttribArray(seedAt); gl.enableVertexAttribArray(kindAt);
  aim(0); gl.vertexAttribDivisor(seedAt, 1); gl.vertexAttribDivisor(kindAt, 1);

  const textures = Array.from({ length: 8 }, () => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    return t;
  });
  const upload = (slot: 0 | 1, layers: Layers) => {
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    LAYERS.forEach((name, i) => { gl.bindTexture(gl.TEXTURE_2D, textures[slot * 4 + i]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, layers[name]); layers[name].width = 0; });
  };
  const scale = options.small ? 0.75 : 1.15;
  // The land only needs new paint when its trees, ground or snow differ.
  const paintKey = (l: Look) => [l.land, l.leaf, l.bloom, l.snowCover.toFixed(1), l.lush.toFixed(1), l.land === "coast" ? Math.round((l.cloud + l.rain) * 2) : 0].join();

  type State = { levels: number[]; sky: Sky; amounts: number[]; tones: Tones };
  const stateOf = (l: Look): State => ({ levels: LEVELS.map((k) => l[k]), sky: skyFor(l), amounts: amounts(l), tones: tones(l) });
  const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
  const between = (a: State, b: State, t: number): State => {
    const mixed = <T extends Record<string, Rgb>>(x: T, y: T) => Object.fromEntries(Object.keys(x).map((k) => [k, x[k].map((v, i) => lerp(v, y[k][i], t))])) as T;
    return { levels: a.levels.map((v, i) => lerp(v, b.levels[i], t)), sky: mixed(a.sky, b.sky), amounts: a.amounts.map((v, i) => lerp(v, b.amounts[i], t)), tones: mixed(a.tones, b.tones) };
  };

  let look = first, from = stateOf(first), to = from, now = from, progress = 1, front: 0 | 1 = 0, key = paintKey(first), swapping = false;
  let frame = 0, last = 0, time = 40, running = false, flash = 0, ready = false, queued: Look | null = null, dead = false;
  let slow = 0, quality = options.small ? 1 : 1.25;
  const pointer = [-9999, -9999], target = [0, 0], shift = [0, 0];

  const resize = () => {
    const ratio = Math.min(devicePixelRatio || 1, quality);
    const w = Math.max(1, Math.round(canvas.clientWidth * ratio)), h = Math.max(1, Math.round(canvas.clientHeight * ratio));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    if (ready && !running) draw();
  };

  function draw() {
    if (!gl || dead) return;
    const w = canvas.width, h = canvas.height, aspect = w / h, [cloudy, fog, rain, snow, aurora, storm, wind, warm, sun] = now.levels;
    gl.viewport(0, 0, w, h);
    gl.disable(gl.BLEND);
    gl.useProgram(sceneProgram.program);
    gl.bindVertexArray(quad);
    const u = sceneProgram.u;
    textures.forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); });
    ["farA", "midA", "nearA", "lightsA", "farB", "midB", "nearB", "lightsB"].forEach((name, i) => gl.uniform1i(u(name), i));
    gl.uniform2f(u("size"), w, h);
    // Wide screens show the whole picture; tall ones look at the hall and the tree.
    const wide = 16 / 9, tall = aspect < 1.2, lift = tall ? 0.3 : 0.13;
    gl.uniform1f(u("lift"), lift);
    gl.uniform1f(u("crop"), Math.min(1, wide / aspect) );
    gl.uniform2f(u("moonAt"), tall ? 1.3 : 1.24, tall ? 0.4 : 0.17);
    gl.uniform2f(u("focus"), tall ? 1.4 : wide, tall ? 0.8 : 1);
    gl.uniform2f(u("shift"), shift[0], shift[1]);
    const eased = progress * progress * (3 - 2 * progress);
    gl.uniform1f(u("blend"), swapping ? (front === 1 ? eased : 1 - eased) : front);
    const night = Math.min(1, Math.max(0, (0.02 - sun) / 0.32));
    for (const [name, value] of Object.entries({ time, night, sunUp: sun, cloud: cloudy, fog, rain, snow, aurora, storm, flash, wind, warm, water: look.land === "coast" ? 1 : 0 })) gl.uniform1f(u(name), value);
    for (const name of SKY) gl.uniform3fv(u(name), now.sky[name]);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(bitProgram.program);
    gl.bindVertexArray(bits);
    gl.bindBuffer(gl.ARRAY_BUFFER, cloud);
    const v = bitProgram.u, ratio = w / Math.max(1, canvas.clientWidth);
    gl.uniform2f(v("size"), w, h);
    gl.uniform2f(v("pointer"), pointer[0] * ratio, pointer[1] * ratio);
    for (const [name, value] of Object.entries({ time, wind, dpr: ratio, night })) gl.uniform1f(v(name), value);
    gl.uniform1fv(v("amount"), now.amounts);
    for (const [name, value] of Object.entries(now.tones)) gl.uniform3fv(v(name), value);
    gl.uniform3fv(v("light"), now.sky.light);
    most.forEach((count, kind) => {
      const n = Math.round(count * Math.min(1, now.amounts[kind]));
      if (!n) return;
      aim(starts[kind]);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
    });
  }

  function tick(at: number) {
    frame = requestAnimationFrame(tick);
    const gap = (at - last) / 1000, step = Math.min(0.05, gap);
    last = at;
    time += step;
    if (progress < 1) {
      progress = Math.min(1, progress + step / CHANGE);
      now = between(from, to, progress * progress * (3 - 2 * progress));
      if (progress === 1) { swapping = false; if (queued) { const next = queued; queued = null; change(next, false); } }
    }
    // A slow device gets a smaller picture instead of a jerky one.
    slow = gap > 0.027 && gap < 0.3 ? slow + 1 : Math.max(0, slow - 0.5);
    if (slow > 40 && quality > 0.55) { quality *= 0.75; slow = 0; resize(); }
    for (const i of [0, 1]) shift[i] += (target[i] - shift[i]) * Math.min(1, step * 2.5);
    // Lightning glows and fades. It never flashes more than once in seven seconds.
    const beat = time % 7;
    flash = now.levels[5] > 0.3 && beat < 1.1 ? Math.sin(Math.min(1, beat / 0.16) * Math.PI * 0.5) * Math.exp(-beat * 3.4) * 0.8 : 0;
    draw();
  }

  function change(next: Look, instant: boolean) {
    const nextKey = paintKey(next), repaint = nextKey !== key;
    if (progress < 1 && !instant && repaint) { queued = next; return; }
    from = now; to = stateOf(next); look = next;
    if (repaint) {
      front = front ? 0 : 1;
      upload(front, paint(next, seed, scale));
      key = nextKey;
      swapping = !instant;
    }
    last = performance.now();
    if (instant) { progress = 1; now = to; swapping = false; draw(); } else progress = 0;
  }

  const idle = window.setTimeout(() => {
    if (dead) return;
    const layers = paint(look, seed, scale);
    upload(0, layers);
    ready = true;
    resize();
    draw();
    options.onReady?.();
    if (running) start();
  }, 0);
  const start = () => { cancelAnimationFrame(frame); last = performance.now(); frame = requestAnimationFrame(tick); };
  const lost = (event: Event) => { event.preventDefault(); cancelAnimationFrame(frame); running = false; };
  canvas.addEventListener("webglcontextlost", lost);

  return {
    show(next, instant = false) {
      if (!ready) { look = next; key = paintKey(next); from = to = now = stateOf(next); return; }
      change(next, instant || options.still || !running);
    },
    run() { if (options.still || running) return; running = true; if (ready) start(); },
    pause() { running = false; cancelAnimationFrame(frame); },
    resize,
    pointer(x, y) { pointer[0] = x; pointer[1] = y; target[0] = x / Math.max(1, canvas.clientWidth) - 0.5; target[1] = (y / Math.max(1, canvas.clientHeight) - 0.5) * 0.4; },
    destroy() {
      dead = true; running = false;
      clearTimeout(idle);
      cancelAnimationFrame(frame);
      canvas.removeEventListener("webglcontextlost", lost);
      textures.forEach((t) => gl.deleteTexture(t));
      gl.deleteBuffer(square); gl.deleteBuffer(cloud); gl.deleteVertexArray(quad); gl.deleteVertexArray(bits);
      gl.deleteProgram(sceneProgram.program); gl.deleteProgram(bitProgram.program);
    },
  };
}
