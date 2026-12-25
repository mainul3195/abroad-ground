export const QUAD = `#version 300 es
in vec2 corner; out vec2 uv;
void main(){ uv = corner * .5 + .5; gl_Position = vec4(corner, 0., 1.); }`;

/** Sky, sun, moon, clouds, aurora, then the three painted layers with light and haze. */
export const SCENE = `#version 300 es
precision highp float;
in vec2 uv; out vec4 color;
uniform vec2 size, focus, shift, moonAt; uniform float time, blend, night, sunUp, cloud, fog, rain, snow, aurora, storm, flash, wind, warm, water, crop, lift;
uniform vec3 top, mid, low, light, cloudLit, cloudShade;
uniform sampler2D farA, midA, nearA, lightsA, farB, midB, nearB, lightsB;

float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float v = 0., a = .5; mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
  for (int i = 0; i < 5; i++){ v += a * noise(p); p = m * p; a *= .5; } return v; }

vec4 layer(sampler2D a, sampler2D b, vec2 p){ return mix(texture(a, p), texture(b, p), blend); }
// Painted colour is stored multiplied by its own coverage.
void over(inout vec3 c, vec4 l, vec3 tint, vec3 air, float haze){ vec3 lit = mix(l.rgb * tint, air * l.a, haze); c = c * (1. - l.a) + lit; }

void main(){
  float aspect = size.x / size.y;
  // One picture height is 1. The land keeps its shape and is cut at the sides on tall screens.
  // It stands a little above the bottom, where the panel with the months sits. Grass fills what is left.
  float view = crop + lift;
  vec2 p = vec2(focus.x + (uv.x - focus.y) * aspect * view, 1. + lift - uv.y * view);
  float below = max(0., p.y - 1.);
  vec2 t = vec2(p.x / (16. / 9.) + .137 * ceil(below / .045), below > 0. ? 1. - (.045 - abs(mod(below, .09) - .045)) : p.y);
  float h = clamp((.64 - p.y) / .64, 0., 1.);
  vec3 c = mix(low, mid, smoothstep(0., .42, h)); c = mix(c, top, smoothstep(.34, 1., h));
  c += (hash(uv * size) - .5) / 200.;

  float stars = night * (1. - smoothstep(.2, .8, cloud));
  if (stars > .01) { vec2 g = p * 74.; vec2 i = floor(g); float s = hash(i);
    float d = length(fract(g) - .5 - (vec2(hash(i + 3.), hash(i + 7.)) - .5) * .7);
    c += stars * step(.93, s) * smoothstep(.13, .0, d) * (.55 + .45 * sin(time * (.6 + s) + s * 90.)) * smoothstep(.05, .3, h); }

  vec2 sun = vec2(1.27, mix(.61, .15, clamp(sunUp * 1.15, 0., 1.)));
  float ds = length(p - sun), clear = 1. - smoothstep(.35, .95, cloud);
  vec3 sunColor = mix(vec3(1., .62, .36), vec3(1., .96, .85), smoothstep(0., .5, sunUp));
  float day = 1. - night;
  c += sunColor * day * clear * (.34 * exp(-ds * 7.5) + .13 * exp(-ds * 2.4)) * (1. - storm);
  c = mix(c, vec3(1., .985, .94), day * clear * smoothstep(.047, .041, ds) * (1. - storm));
  vec2 moon = moonAt; float dm = length(p - moon);
  float bite = smoothstep(.036, .040, length(p - moon - vec2(-.016, -.008)));
  c += night * clear * (vec3(.95, .96, 1.) * smoothstep(.037, .034, dm) * bite + vec3(.3, .36, .5) * exp(-dm * 11.) * .6);

  if (aurora > .01) { float a = 0.; vec3 ac = vec3(0.);
    for (int i = 0; i < 3; i++) { float f = float(i); float x = p.x * (1.5 + f * .5) + f * 3.1;
      float path = .30 + .09 * f + .10 * sin(x * 1.5 + time * .07 + f) + .07 * (fbm(vec2(x * 1.2 + time * .035, f)) - .5) * 2.;
      float up = path - p.y; float rays = .5 + .5 * noise(vec2(x * 24. + time * .16, f * 9.)); rays *= .5 + .7 * noise(vec2(x * 5. - time * .1, f));
      float v = smoothstep(-.018, .012, up) * exp(-max(up, 0.) * (6.5 - f)) * rays;
      ac += v * mix(vec3(.16, .95, .55), vec3(.52, .28, .9), smoothstep(.04, .28, up)); }
    c += ac * aurora * night * (1. - cloud * .6) * 1.05; }

  // Two cloud decks, lit from the sun's side.
  if (cloud > .02) { float drift = time * (.004 + wind * .012);
    for (int i = 0; i < 2; i++) { float f = float(i);
      vec2 q = vec2(p.x * (1.9 + f * 1.2) + drift * (1. + f * .7) + f * 7., p.y * (3.5 + f * 2.) - h * .7);
      float n = fbm(q + vec2(fbm(q * .6 + time * .006), 0.) * .9), n2 = fbm(q + vec2(.16, -.2) + vec2(fbm(q * .6 + time * .006), 0.) * .9);
      float edge = mix(.72, .26, cloud), m = smoothstep(edge, edge + mix(.2, .34, cloud), n);
      vec3 cc = mix(cloudShade, cloudLit, clamp(.62 + (n - n2) * 3.4 - (1. - h) * .1 * f, 0., 1.));
      cc = mix(cc, sunColor, day * clear * .3 * exp(-ds * 3.));
      c = mix(c, cc + flash * .16, m * mix(.86, .72, f) * smoothstep(.0, .13, h) * mix(.92, .62, night)); } }
  c += flash * storm * vec3(.12, .14, .2) * smoothstep(.1, .9, h);

  if (storm > .3 && flash > .02) { float x = 0.55 + .5 * hash(vec2(floor(time / 7.), 3.)); float y = p.y;
    float path = x + (fbm(vec2(y * 9., floor(time / 7.))) - .5) * .28; float d = abs(p.x - path);
    c += flash * vec3(.85, .9, 1.) * (smoothstep(.0035, .0, d) + .22 * exp(-d * 42.)) * step(y, .6); }

  vec3 air = mix(low, mid, .25);
  vec2 f1 = t + shift * .003, f2 = t + shift * .008, f3 = t + shift * .02;
  float wet = rain * .22 + fog * .3;
  float inWater = water * step(.625, p.y) * step(p.y, .8);
  vec4 l1 = layer(farA, farB, f1 + inWater * vec2(.0022 * sin(p.y * 260. + time * 1.5), 0.));
  over(c, l1, light, air, clamp(.10 + wet + snow * .32, 0., .93));
  if (inWater > 0.) c += sunColor * day * clear * smoothstep(.17, 0., abs(p.x - sun.x)) * step(.66, noise(vec2(p.x * 70., p.y * 330. - time * 1.6))) * .4;
  if (fog > .02) { float n = fbm(vec2(p.x * 2. + time * .015, p.y * 6.)); c = mix(c, air, fog * .8 * smoothstep(.42, .62, p.y) * (.55 + .6 * n)); }
  vec4 l2 = layer(midA, midB, f2);
  over(c, l2, light, air, clamp(.02 + wet * .6 + snow * .18, 0., .8));
  if (fog > .02) { float n = fbm(vec2(p.x * 2.6 - time * .02, p.y * 8. + 5.)); c = mix(c, air, fog * .62 * smoothstep(.5, .7, p.y) * (1. - smoothstep(.72, .98, p.y)) * (.35 + .9 * n)); }
  // Leaves near the viewer sway a little.
  float sway = (.0011 + wind * .0026) * sin(time * 1.25 + p.x * 9. + p.y * 5.) * smoothstep(.9, .3, p.y);
  vec4 l3 = layer(nearA, nearB, f3 + vec2(sway, sway * .35));
  over(c, l3, light, air, wet * .16);
  vec4 glow = layer(lightsA, lightsB, f2);
  float evening = max(night, max(1. - smoothstep(.02, .3, sunUp), storm * .75) * .9);
  c += glow.rgb * evening * .92;
  c += sunColor * day * clear * exp(-ds * 1.5) * .10 * (.6 + warm);
  c = mix(c, c * c * (3. - 2. * c), .14);
  color = vec4(c, 1.);
}`;

/**
 * Every particle finds its own place from the time and its number, so nothing is kept between frames.
 * kind: 0 snow, 1 rain, 2 petal, 3 leaf, 4 dust, 5 splash
 */
export const BITS = `#version 300 es
in vec2 corner; in vec4 seed; in float kind;
uniform vec2 size, pointer; uniform float time, wind, dpr; uniform float amount[6];
out vec2 q; out float alpha, turn, tone; flat out float k;
float h1(float n){ return fract(sin(n * 91.345) * 47453.5453); }
void main(){
  int i = int(kind + .5); k = kind; q = corner; tone = seed.w; turn = 0.;
  float near = seed.z, w = size.x, h = size.y, unit = dpr;
  float speed, wide; vec2 half_;
  float s = seed.w * 6.2832;
  if (i == 0) { speed = mix(26., 92., near); half_ = vec2(mix(1.4, 7.5, near * near * near)); }
  else if (i == 1) { speed = mix(760., 1250., near); half_ = vec2(mix(.55, 1.15, near), mix(9., 25., near)); }
  else if (i == 2) { speed = mix(30., 78., near); half_ = vec2(mix(3.2, 9.5, near * near)); }
  else if (i == 3) { speed = mix(36., 96., near); half_ = vec2(mix(4.5, 13., near * near)); }
  else if (i == 4) { speed = -mix(3., 11., near); half_ = vec2(mix(.8, 2.3, near)); }
  else { speed = 0.; half_ = vec2(mix(3., 8., near), mix(1.2, 2.8, near)); }
  float span = h + 80. * unit, fall = seed.y * span + time * speed * unit;
  float y = mod(fall, span) - 40. * unit, trip = floor(fall / span);
  float blow = wind * (i == 1 ? .26 : i == 0 ? 52. : 74.);
  float x;
  if (i == 1) { x = (seed.x + h1(trip + seed.w * 31.)) * w + y * blow; }
  else { x = seed.x * w + time * blow * (.5 + near) * unit + sin(time * (.5 + seed.w) + s) * mix(9., 30., near) * unit + h1(trip + seed.w * 31.) * w; }
  x = mod(x, w + 80. * unit) - 40. * unit;
  alpha = amount[i] > 0. ? 1. : 0.;
  if (i == 5) { float life = fract(time * 1.7 + seed.w * 7.); float n = floor(time * 1.7 + seed.w * 7.);
    x = h1(n + seed.x * 57.) * w; y = h * (.86 + .14 * h1(n * 1.7 + seed.y * 13.)); half_ *= .3 + life; alpha *= 1. - life; }
  vec2 pos = vec2(x, y);
  vec2 away = pos - pointer; float d = length(away);
  if (i != 1 && i != 5) pos += away / max(d, 1.) * 46. * unit * smoothstep(150. * unit, 0., d);
  vec2 c = corner * half_ * unit;
  if (i == 2 || i == 3) { float a = s + time * (.5 + seed.w) * (seed.w > .5 ? 1. : -1.); turn = time * (1.1 + seed.w * 1.4) + s;
    c.y *= mix(.28, 1., abs(cos(turn))); c = mat2(cos(a), -sin(a), sin(a), cos(a)) * c; }
  if (i == 1) c.x -= c.y * blow;
  pos += c;
  // Thinner behind the text on the left, so words stay easy to read.
  alpha *= i == 1 ? mix(.16, .5, near) : i == 4 ? .5 + .5 * sin(time * (.7 + seed.w) + s) : mix(.5, .95, near);
  gl_Position = vec4(pos.x / w * 2. - 1., 1. - pos.y / h * 2., 0., 1.);
}`;

export const BIT = `#version 300 es
precision highp float;
in vec2 q; in float alpha, turn, tone; flat in float k; out vec4 color;
uniform vec3 petal, petal2, leafA, leafB, dustColor, light; uniform float night;
void main(){
  int i = int(k + .5); float d = length(q), a; vec3 c;
  if (i == 0) { a = smoothstep(1., .25, d); c = vec3(1.) * mix(vec3(1.), light * 1.5, night); }
  else if (i == 1) { a = (1. - abs(q.x)) * smoothstep(1., .1, abs(q.y)); c = mix(vec3(.93, .96, 1.), light * 1.8, night); }
  else if (i == 2) { vec2 p = q; float r = length(vec2(p.x * 1.35, p.y)) ; float notch = smoothstep(.16, .02, length(p - vec2(0., .95)));
    a = smoothstep(.95, .84, r + p.y * p.x * .1) * (1. - notch); c = mix(petal, petal2, clamp(.5 + q.y * .5 + (tone - .5) * .6, 0., 1.)) * (.93 + .07 * cos(turn)) * mix(vec3(1.), light, .55 + .45 * night); }
  else if (i == 3) { float w = (1. - q.y * q.y) * .62 * (1. + .16 * cos(q.y * 13.)); a = smoothstep(w, w - .12, abs(q.x)) * step(abs(q.y), .98);
    c = mix(leafA, leafB, tone) * (.78 + .22 * cos(turn)); c *= 1. - .3 * smoothstep(.07, .0, abs(q.x)); c *= mix(vec3(1.), light, .55 + .45 * night); }
  else if (i == 4) { a = smoothstep(1., 0., d); c = dustColor; }
  else { a = smoothstep(.22, 0., abs(d - .72)) * .5; c = vec3(.92, .96, 1.) * light; }
  a *= alpha; if (a < .004) discard;
  color = vec4(c * a, a);
}`;
