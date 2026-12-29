/**
 * The programs that draw the lake and the house. Everything is drawn twice: once
 * as the water (or a polished floor) mirrors it, once for real. Colours stay
 * linear, and "develop" turns the result into a picture.
 */

import { JOINTS } from "./people";
import { FIRST_LAMP, LAMP_GAP, PATH_LAMPS } from "./walk";

/** A number the way GLSL wants it. */
const num = (value: number) => (Number.isInteger(value) ? `${value}.0` : `${value}`);

const head = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
precision highp usampler2D;
`;

/** What the programs share about the camera and the weather. */
const scene = `
uniform vec3 uEye, uRight, uUp, uAhead, uFog;
uniform vec4 uLens;      // focal length and vanishing point in pixels, 1 when mirrored
uniform vec2 uCanvas;
uniform float uTime;
uniform vec2 uPlane;     // height of whatever is mirroring right now, and how much of the mirror to show
`;

const tools = `
float hash1(float n) { return fract(sin(n * 127.1) * 43758.5453); }
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) { return noise(p) * 0.5 + noise(p * 2.03 + 7.1) * 0.27 + noise(p * 4.1 + 3.7) * 0.15 + noise(p * 8.3) * 0.08; }
float schlick(float c, float f0) { float k = 1.0 - clamp(c, 0.0, 1.0); return f0 + (1.0 - f0) * k * k * k * k * k; }
vec3 haze(vec3 c, float far) { return mix(uFog, c, exp(-far / 1400.0)); }
`;

/** Sky, clouds, stars and three rows of hills, all the way round. */
const world = `
uniform sampler2D uHills;
uniform vec3 uSkyTop, uSkyLow, uGlow, uHill0, uHill1, uHill2;
uniform float uGlowAt, uMist, uStars, uClouds;

const float TURN = 6.28318530718;

vec3 sky(vec2 a) {
  float up = 1.0 - exp(-max(a.y, 0.0) * 6.2);
  vec3 c = mix(uSkyLow, uSkyTop, up);
  float side = a.x - uGlowAt;
  side = (side - TURN * floor(side / TURN + 0.5)) / 0.42;
  return c + uGlow * exp(-side * side) * exp(-max(a.y, 0.0) * 9.0);
}

/* One star in a few cells of a grid. Brightness falls off steeply, as it does in the sky. */
vec3 stars(vec2 a, float grid, float rare, float pixel) {
  vec2 g = a * grid, id = floor(g);
  float pick = hash(id);
  if (pick < rare) return vec3(0.0);
  vec2 at = 0.5 + 0.36 * (vec2(hash(id + 3.1), hash(id + 7.7)) - 0.5) * 2.0;
  float rank = hash(id + 1.3);
  float bright = 0.12 + 0.88 * rank * rank * rank;
  float size = pixel * grid * (0.75 + 0.75 * bright);
  float wink = 0.82 + 0.18 * sin(uTime * (0.5 + rank * 2.4) + pick * 400.0);
  vec3 tint = mix(vec3(0.7, 0.84, 1.0), vec3(1.0, 0.88, 0.74), step(0.72, hash(id + 5.9)));
  return tint * bright * wink * smoothstep(size, 0.0, length(g - id - at));
}

/* Where a ray meets a ring of hills around the lake: angle, and slope over the water. */
vec2 ring(vec3 from, vec3 d, float radius) {
  vec2 o = from.xz, h = d.xz;
  float a = max(dot(h, h), 1e-6), b = dot(o, h), c = dot(o, o) - radius * radius;
  float t = (-b + sqrt(max(b * b - a * c, 0.0))) / a;
  vec2 p = o + h * t;
  return vec2(atan(p.x, -p.y), (from.y + d.y * t) / radius);
}

vec3 land(vec3 from, vec3 d, float soft, vec3 c) {
  vec2 r0 = ring(from, d, 5200.0), r1 = ring(from, d, 1500.0), r2 = ring(from, d, 620.0);
  float h0 = textureLod(uHills, vec2(r0.x / TURN + 0.5, 0.5), 0.0).x;
  float h1 = textureLod(uHills, vec2(r1.x / TURN + 0.5, 0.5), 0.0).y;
  float h2 = textureLod(uHills, vec2(r2.x / TURN + 0.5, 0.5), 0.0).z;
  float y0 = max(r0.y, 0.0), y1 = max(r1.y, 0.0), y2 = max(r2.y, 0.0);
  c = mix(c, mix(uHill0, uFog, 0.18 + 0.55 * exp(-y0 * 21.0)), smoothstep(-soft, soft, h0 - y0));
  c = mix(c, mix(uHill1, uFog, 0.12 + 0.66 * exp(-y1 * 40.0)), smoothstep(-soft, soft, h1 - y1));
  c = mix(c, mix(uHill2, uFog, 0.22 + uMist * 0.5 * exp(-y2 * 95.0)), smoothstep(-soft, soft, h2 - y2));
  return mix(c, uFog, exp(-y1 * 46.0) * uMist * 0.16);
}

/* A cheap look in any direction, for glass and for water without a mirrored picture. */
vec3 around(vec3 from, vec3 d) {
  d.y = abs(d.y);
  return land(from, d, 0.004, sky(vec2(atan(d.x, -d.z), d.y / max(length(d.xz), 1e-3))));
}
`;

export const screenVertex = `#version 300 es
out vec2 vUv;
void main() {
  vUv = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(vUv * 2.0 - 1.0, 1.0, 1.0);
}`;

/** Slope in x and y, height in z. Whole waves fit the tile, so it repeats without a seam. */
export const WAVES = 46;
export const rippleFragment = `${head}
uniform vec4 uWaves[${WAVES}];  // cycles in x and y, amplitude, phase
uniform vec2 uSpan;      // largest slope and height worth keeping
in vec2 vUv;
out vec4 oColor;
void main() {
  vec3 sum = vec3(0.0);
  for (int i = 0; i < ${WAVES}; i++) {
    vec4 w = uWaves[i];
    float a = 6.28318530718 * dot(w.xy, vUv) + w.w;
    sum += vec3(w.xy * sin(a), cos(a)) * w.z;
  }
  oColor = vec4(0.5 + 0.5 * sum / uSpan.xxy, 1.0);
}`;

/** The downloaded sheets are grey tiles. This puts up to four of them into one texture. */
export const unpackFragment = `${head}
uniform sampler2D uSheet;
uniform vec4 uTiles[4];  // corner and size, 0 to 1. Size 0 means empty
uniform float uCover;    // 1 when the last tile says how much is covered
in vec2 vUv;
out vec4 oColor;
float tile(int i) { return uTiles[i].z > 0.0 ? texture(uSheet, uTiles[i].xy + vUv * uTiles[i].zw).r : 0.0; }
void main() {
  oColor = vec4(tile(0), tile(1), tile(2), tile(3));
  if (uCover > 0.5) oColor.rgb *= oColor.a;
}`;

export const skyFragment = `${head}${scene}${tools}${world}
in vec2 vUv;
out vec4 oColor;
void main() {
  vec2 px = vUv * uCanvas;
  vec3 d = normalize(uAhead + uRight * ((px.x - uLens.y) / uLens.x) + uUp * ((px.y - uLens.z) / uLens.x));
  bool mirrored = uLens.w > 0.5;
  if (mirrored) d.y = -d.y;
  float pixel = 1.0 / uLens.x;
  vec2 a = vec2(atan(d.x, -d.z), d.y / max(length(d.xz), 1e-3));
  vec3 c = uFog;
  if (a.y > -0.004) {
    a.y = max(a.y, 0.0);
    c = sky(a);
    // Thin cloud, stretched along the horizon
    float drift = uTime * 0.004;
    vec2 b = vec2(a.x, min(a.y, 3.0));
    float veil = fbm(vec2(b.x * 5.0 + drift, b.y * 21.0)) * fbm(vec2(b.x * 2.1 - drift * 0.6, b.y * 9.0 + 4.0));
    float seam = smoothstep(2.4, 3.1416, abs(b.x)) * 0.5;
    if (seam > 0.0) {
      float over = b.x - sign(b.x) * TURN;
      veil = mix(veil, fbm(vec2(over * 5.0 + drift, b.y * 21.0)) * fbm(vec2(over * 2.1 - drift * 0.6, b.y * 9.0 + 4.0)), seam);
    }
    c = mix(c, mix(uSkyLow, uFog, 0.4) * 1.06, smoothstep(0.16, 0.5, veil) * 0.42 * uClouds * smoothstep(0.02, 0.12, a.y));
    if (uStars > 0.0 && !mirrored) {
      // A few bright ones, many faint ones, and none in the haze or behind cloud
      float open = smoothstep(0.12, 0.42, a.y) * (1.0 - 0.75 * smoothstep(0.14, 0.4, veil));
      c += (stars(b, 74.0, 0.972, pixel) * 0.9 + stars(b + 3.7, 210.0, 0.955, pixel) * 0.16) * uStars * open;
    }
    c = land(uEye, d, pixel * 0.9, c);
  }
  // Mist lying on the lake
  float band = exp(-pow((a.y - 0.004) / 0.018, 2.0));
  float wisps = fbm(vec2(a.x * 9.0 - uTime * 0.012, a.y * 60.0 + uTime * 0.006));
  c = mix(c, uFog * 1.04, band * smoothstep(0.32, 0.78, wisps) * uMist * 0.7);
  oColor = vec4(c, 1.0);
}`;

/** Boxes, balls and tubes, placed by three rows of a matrix each. There is no vertex data. */
export const MATERIALS = 40;
export const TAGS = 24;
export const shapeVertex = `${head}${scene}
layout(location = 0) in vec4 aRow0;
layout(location = 1) in vec4 aRow1;
layout(location = 2) in vec4 aRow2;
layout(location = 3) in vec4 aInfo;  // material, taper, first face or -1, seed
uniform mat4 uView;
uniform ivec3 uKind;                 // shape, steps around, steps up
uniform usampler2D uFaces;
uniform vec4 uPaint[${MATERIALS}];   // colour, pattern
uniform vec4 uFinish[${MATERIALS}];  // polish, roughness, kind, own light
uniform float uGroup[${MATERIALS}];
uniform vec4 uTags[${TAGS}];         // where each label sits on the sheet of words
out vec3 vAt, vNormal;
out vec2 vSt;
flat out vec4 vRect, vPaint, vFinish, vInfo, vTag;
flat out vec2 vSpan;
flat out int vGroup;

const float PI = 3.14159265;

void main() {
  int corner = gl_VertexID % 6, tile = gl_VertexID / 6, side = 0;
  vec2 c = vec2(corner == 1 || corner == 2 || corner == 4, corner == 2 || corner == 4 || corner == 5);
  vec3 q, n;
  vec3 cx = vec3(aRow0.x, aRow1.x, aRow2.x), cy = vec3(aRow0.y, aRow1.y, aRow2.y), cz = vec3(aRow0.z, aRow1.z, aRow2.z);
  vec3 size = vec3(length(cx), length(cy), length(cz));
  vSpan = size.xy;
  if (uKind.x == 0) {
    side = tile;
    int axis = side >> 1;
    float way = (side & 1) == 0 ? 1.0 : -1.0;
    if ((axis == 2) == (way < 0.0)) c.x = 1.0 - c.x;  // counter-clockwise seen from outside
    vec2 e = c * 2.0 - 1.0;
    if (axis == 0) { q = vec3(way, e.y, e.x); n = cx / size.x * way; vSpan = size.zy; }
    else if (axis == 1) { q = vec3(e.x, way, e.y); n = cy / size.y * way; vSpan = size.xz; }
    else { q = vec3(e, way); n = cz / size.z * way; }
  } else {
    c.x = 1.0 - c.x;
    int row = tile / uKind.y;
    float a = (float(tile % uKind.y) + c.x) / float(uKind.y) * 2.0 * PI;
    if (uKind.x == 1) {
      float t = (float(row) + c.y) / float(uKind.z), el = (t - 0.5) * PI;
      q = vec3(cos(el) * cos(a), sin(el), cos(el) * sin(a));
      n = normalize(cx * q.x / (size.x * size.x) + cy * q.y / (size.y * size.y) + cz * q.z / (size.z * size.z));
      c = vec2(a / (2.0 * PI), t);
    } else {
      // A ring of sides, then a cap at each end
      float y = row == 0 ? c.y : float(row - 1);
      float r = mix(1.0, aInfo.y, y) * (row == 0 ? 1.0 : row == 1 ? c.y : 1.0 - c.y);
      q = vec3(cos(a) * r, y * 2.0 - 1.0, sin(a) * r);
      n = row == 0 ? normalize(cx * cos(a) / (size.x * size.x) + cz * sin(a) / (size.z * size.z)) : cy / size.y * (row == 1 ? -1.0 : 1.0);
      c = vec2(a / (2.0 * PI), y);
    }
  }
  vAt = vec3(aRow0.w, aRow1.w, aRow2.w) + cx * q.x + cy * q.y + cz * q.z;
  vNormal = n;
  vSt = c;
  int mat = int(aInfo.x + 0.5);
  vPaint = uPaint[mat];
  vFinish = uFinish[mat];
  vGroup = int(uGroup[mat] + 0.5);
  vInfo = aInfo;
  vRect = vec4(0.0);
  if (aInfo.z >= 0.0) {
    int face = int(aInfo.z + 0.5) + side;
    vRect = vec4(texelFetch(uFaces, ivec2(face & 1023, face >> 10), 0));
  }
  vTag = vPaint.w > 6.5 && vPaint.w < 7.5 && side == 4 ? uTags[int(aInfo.w + 0.5)] : vec4(0.0);
  gl_Position = uView * vec4(vAt, 1.0);
  // Where two layers of a floor touch, nobody ever sees the faces between them, until the camera rises through
  if (uKind.x == 0 && vFinish.z < 0.5 && vGroup > 1 && side == vGroup) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}`;

/** Each lamp lights its own stretch of the path, and hands over to the next one halfway. */
const lamps = `
uniform float uPathLamps[${PATH_LAMPS}];  // how bright each lamp along the path is
float pathLight(float x) {
  if (x > -21.6) return 1.0;
  float k = clamp((${num(FIRST_LAMP)} - x) / ${num(LAMP_GAP)}, 0.0, ${PATH_LAMPS - 1}.0), i = floor(k);
  return mix(uPathLamps[int(i)], uPathLamps[min(int(i) + 1, ${PATH_LAMPS - 1})], smoothstep(0.32, 0.68, k - i));
}
`;

const fromShape = `
in vec3 vAt, vNormal;
in vec2 vSt;
flat in vec4 vRect, vPaint, vFinish, vInfo, vTag;
flat in vec2 vSpan;
flat in int vGroup;
out vec4 oColor;
`;

export const shapeFragment = `${head}${scene}${tools}${lamps}${fromShape}
uniform sampler2D uLightA, uLightB, uMirror, uWords;
uniform vec2 uLightSize;
uniform vec4 uStrengthA;
uniform vec2 uStrengthB;
uniform vec3 uBronze, uSilver, uGold, uPath, uSky, uSun;
uniform vec2 uPulse;        // light climbing the shaft: height, strength
uniform vec3 uLantern;      // in the visitor's hand
uniform vec4 uDateTile;     // corner and size of the first date on the sheet of words
uniform vec4 uDates;        // foot of the first date on the jetty, metres to the next, dates to a row and in all

/* The dates on the jetty, painted on the boards like the number on a runway. */
float paintedDate = 0.0;
float date(vec3 p) {
  const vec2 size = vec2(1.52, 1.2);
  float way = (p.x - uDates.x) / uDates.y, i = floor(way);
  vec2 q = vec2(p.z - 4.59, (way - i) * uDates.y) / size;
  vec2 dx = vec2(dFdx(p.z), -dFdx(p.x)) / size * uDateTile.zw, dy = vec2(dFdy(p.z), -dFdy(p.x)) / size * uDateTile.zw;
  if (i < 0.0 || i >= uDates.w || q.x < 0.0 || q.x > 1.0 || q.y > 1.0) return 0.0;
  vec2 cell = vec2(mod(i, uDates.z), floor(i / uDates.z));
  return textureGrad(uWords, uDateTile.xy + (cell + vec2(q.x, 1.0 - q.y)) * uDateTile.zw, dx, dy).r;
}

/* "near" is the size of a pixel in metres. Detail finer than that fades to its average. */
vec3 paint(vec3 base, int pattern, vec3 p, vec3 n, float near) {
  if (pattern == 0 || pattern > 8) return base;
  if (pattern == 1) {  // board-marked concrete with tie holes
    vec2 q = abs(n.z) > 0.5 ? p.xy : abs(n.x) > 0.5 ? p.zy : p.xz;
    float fine = smoothstep(0.06, 0.0, near);
    float board = mix(0.5, hash1(floor(q.y / 0.19) + 31.0), fine);
    float joint = smoothstep(0.0, 0.012 + near, abs(fract(q.y / 0.19) - 0.5) * -0.19 + 0.095);
    float cloud = noise(q * 0.9 + 3.0) * 0.6 + noise(q * vec2(3.1, 4.7)) * 0.4;
    vec2 tie = abs(fract(q / vec2(1.2, 1.14)) - 0.5) * vec2(1.2, 1.14);
    float hole = mix(1.0, mix(0.45, 1.0, smoothstep(0.022, 0.03 + near, length(tie))), fine);
    return base * (0.74 + 0.16 * board + 0.3 * cloud) * mix(1.0, mix(0.72, 1.0, joint), fine) * hole;
  }
  if (pattern == 2 || pattern == 3) {  // timber overhead runs front to back, decking runs along the front
    vec2 q = pattern == 2 ? p.xz : p.zx;
    float w = pattern == 2 ? 0.155 : 0.14, id = floor(q.x / w), fine = smoothstep(0.09, 0.0, near);
    float gap = smoothstep(0.0, 0.055 + near * 5.0, 0.5 - abs(fract(q.x / w) - 0.5));
    float grain = noise(vec2(q.x * 28.0 + id * 3.7, q.y * 1.35)) * 0.7 + noise(vec2(q.x * 90.0, q.y * 5.0 + id)) * 0.3;
    if (pattern == 3 && p.x < -21.5 && n.y > 0.5) {
      paintedDate = date(p) * mix(0.84, 0.66 + 0.34 * smoothstep(0.2, 0.55, grain), fine);
      // Light paint for the lamps to find at night, dark paint on the pale boards of the morning
      base = mix(base, mix(vec3(0.86, 0.84, 0.8), vec3(0.06, 0.085, 0.105), smoothstep(0.1, 0.6, uSky.g)), paintedDate);
    }
    return base * (0.71 + 0.41 * mix(0.5, hash1(id), fine)) * (0.8 + 0.36 * mix(0.5, grain, fine)) * mix(0.93, mix(0.38, 1.0, gap), fine);
  }
  if (pattern == 4) return base * (0.78 + 0.4 * mix(0.5, noise(vec2((p.x + p.z * 0.2) * 40.0, p.y * 1.6)), smoothstep(0.05, 0.0, near)));
  if (pattern == 5) {  // crate: boards inside a frame
    float w = 0.17, id = floor(p.y / w), fine = smoothstep(0.07, 0.0, near);
    float gap = smoothstep(0.0, 0.07 + near * 5.0, 0.5 - abs(fract(p.y / w) - 0.5));
    vec2 q = vSt * vSpan * 2.0, edge = min(q, vSpan * 2.0 - q);
    float rim = min(edge.x, edge.y), slat = step(rim, 0.07);
    float seam = smoothstep(0.004 + near, 0.0, abs(rim - 0.07));
    vec2 along = slat > 0.5 && edge.x < edge.y ? q.xy : q.yx;
    float grain = noise(vec2(along.x * 60.0, along.y * 3.0 + vInfo.w * 9.0));
    float board = mix(hash1(id + floor(p.x * 1.7) * 7.0), hash1(vInfo.w * 31.0), slat);
    vec3 c = base * (0.74 + 0.42 * mix(0.5, board, fine)) * (0.84 + 0.3 * mix(0.5, grain, fine));
    return c * mix(mix(0.93, mix(0.45, 1.0, gap), fine), 1.06, slat) * mix(1.0, 0.55, seam * fine);
  }
  if (pattern == 7) {  // a printed label
    float ink = vTag.z > 0.0 ? texture(uWords, vTag.xy + vec2(vSt.x, 1.0 - vSt.y) * vTag.zw).r : 0.0;
    return mix(base * (0.96 + 0.08 * noise(p.xy * 40.0)), vec3(0.05, 0.05, 0.055), ink);
  }
  if (pattern == 8) {  // Silver's blocks: every one has the same small label in the same place
    if (n.z < 0.5) return base;
    vec2 q = (vSt - vec2(0.5, 0.34)) * vSpan * 2.0;  // metres from the middle of the label
    float fine = smoothstep(0.012, 0.001, near);
    float card = step(max(abs(q.x) - 0.085, abs(q.y) - 0.05), 0.0);
    float line = step(abs(fract((q.y + 0.05) / 0.026) - 0.5), 0.17) * step(abs(q.y + 0.004), 0.04) * step(q.x, -0.02 + 0.075 * hash(vec2(floor((q.y + 0.05) / 0.026), vInfo.w * 91.0))) * step(-0.07, q.x);
    float dot_ = smoothstep(0.013, 0.011, length(q - vec2(0.062, 0.028)));
    vec3 c = mix(base, mix(vec3(0.86), vec3(0.2, 0.24, 0.28), line * fine), card);
    return mix(c, vec3(0.1, 0.5, 0.32), dot_);
  }
  vec2 q = abs(n.y) > 0.5 ? p.xz : p.xy + p.z;
  return base * (0.5 + 0.55 * noise(q * 1.4) + 0.4 * noise(q * 6.5));  // rock and earth
}

/*
 * The gold room as a brushed bar sees it: slats behind, the night in front, spots
 * overhead. Corners are blurred, because brushed metal never shows a sharp one.
 */
vec3 night(float along) {
  float post = smoothstep(0.16, 0.0, abs(fract(along / 2.1) - 0.5) * 2.1);
  return mix(uFog * 0.75 + uGold * 0.03, vec3(0.0), post);
}
vec3 goldRoom(vec3 p, vec3 r) {
  vec3 lo = vec3(-3.2, 8.5, -4.6), hi = vec3(9.4, 11.7, 3.4);
  vec3 t = max(max((lo - p) / r, (hi - p) / r), 0.02), near = pow(t, vec3(-7.0));
  near /= near.x + near.y + near.z;
  vec3 q = p + r * t.y, level = uGold * mix(0.3, 0.1, clamp(t.y / 5.0, 0.0, 1.0));
  if (r.y > 0.0) {
    float spots = smoothstep(0.7, 0.0, length(vec2(abs(q.x - 5.25) < 2.9 ? fract((q.x - 5.25) / 1.95 + 0.5) * 1.95 - 0.975 : 9.0, q.z - 2.1)));
    level = uGold * (0.4 + 4.0 * spots);
  }
  q = p + r * t.z;
  vec3 deep = r.z > 0.0 ? night(q.x + 1.05) : uGold * vec3(0.8, 0.6, 0.4) * mix(0.35, 1.1, smoothstep(lo.y, hi.y, q.y)) * (0.8 + 0.2 * smoothstep(0.3, 0.7, fract(q.x / 0.15)));
  q = p + r * t.x;
  return level * near.y + deep * near.z + night(q.z + 0.6) * near.x;
}

void main() {
  bool mirrored = uLens.w > 0.5;
  if (mirrored && vAt.y < uPlane.x + 0.004) discard;
  vec3 v = uEye - vAt;
  float far = length(v);
  v /= far;
  vec3 n = normalize(vNormal);
  float lit = pathLight(vAt.x);

  if (vFinish.z > 0.5) {  // a lamp
    vec3 tint = vGroup == 0 ? uBronze : vGroup == 1 ? uSilver : vGroup == 2 ? uGold : uPath * lit;
    vec3 c = tint * vFinish.w;
    if (vGroup == 3 && abs(vAt.x + 8.8) < 0.2) {
      float rise = (vAt.y - uPulse.x) / 0.95;
      c += uPath * uPulse.y * exp(-rise * rise) * 7.0;
    }
    oColor = vec4(haze(c, far), 1.0);
    return;
  }

  vec3 light = vec3(0.0);
  if (vRect.z > 0.0) {
    vec2 uv = (vRect.xy + 0.5 + clamp(vSt, 0.0, 1.0) * (vRect.zw - 1.0)) / uLightSize;
    vec4 a = textureLod(uLightA, uv, 0.0);
    vec2 b = textureLod(uLightB, uv, 0.0).xy;
    a = a * a * uStrengthA;
    b = b * b * uStrengthB;
    light = a.x * uBronze + a.y * uSilver + a.z * uGold + a.w * uPath * lit + b.x * uSky + b.y * uSun;
    light += uLantern * max(dot(n, v), 0.0) / (1.0 + far * far * 0.4);
  }

  if (!gl_FrontFacing) {  // the camera is inside a floor: show it cut, like a section drawing
    if (abs(n.y) > 0.5) discard;
    oColor = vec4(haze((uBronze * 0.05 + uSilver * 0.05) * vPaint.rgb, far), 1.0);
    return;
  }

  int pattern = int(vPaint.w + 0.5);
  vec3 base = paint(vPaint.rgb, pattern, vAt, n, far / uLens.x);
  if (pattern == 9) base *= 0.94 + 0.12 * noise(vAt.xz * 1.7);  // poured, so never quite even
  vec3 c = base * light;
  c += paintedDate * uPath * lit * 0.05;  // road paint: it sends light back to where it came from

  if (pattern == 10) {  // gilt: mostly reflection
    vec3 r = reflect(-v, n);
    vec3 tint = mix(vec3(1.0, 0.76, 0.36), vec3(1.0), schlick(max(dot(n, v), 0.0), 0.0) * 0.6);
    float brushed = 0.93 + 0.14 * noise(vec2(vAt.x + vAt.z, vAt.y) * vec2(170.0, 3.0));
    c = c * 0.34 + goldRoom(vAt, r) * tint * brushed * (0.4 + 0.6 * clamp(dot(light, vec3(0.4)), 0.0, 1.0));
    // The edges are eased, and an eased edge always finds a lamp
    vec2 rim = (0.5 - abs(vSt - 0.5)) * vSpan * 2.0;
    c += uGold * tint * 0.55 * smoothstep(0.011, 0.003, min(rim.x, rim.y)) * smoothstep(0.02, 0.004, far / uLens.x);
  } else if (vFinish.x > 0.0) {
    // A polished coat. The floor underfoot shows the mirrored picture, the rest a hint of the room.
    float f = schlick(max(dot(n, v), 0.0), 0.04) * vFinish.x;
    vec3 room = light * (0.35 + 0.65 * smoothstep(-0.4, 0.9, reflect(-v, n).y)) * 1.4;
    if (!mirrored && n.y > 0.9 && abs(vAt.y - uPlane.x) < 0.03) {
      vec2 at = gl_FragCoord.xy / uCanvas;
      float blur = 0.5 + vFinish.y * 7.0;
      vec3 seen = textureLod(uMirror, at, blur * 0.6).rgb * 0.5 + textureLod(uMirror, at + vec2(0.0, 0.006), blur * 0.8).rgb * 0.3 + textureLod(uMirror, at + vec2(0.0, 0.016), blur).rgb * 0.2;
      room = mix(room, seen, uPlane.y);
    }
    c += room * f;
  }
  oColor = vec4(haze(c, far), 1.0);
}`;

/** Panes: a faint reflection of the lake over whatever is behind them. */
export const glassFragment = `${head}${scene}${tools}${world}${fromShape}
uniform vec3 uRoom;  // what a pane picks up from the lit room around the camera
void main() {
  if (uLens.w > 0.5 && vAt.y < uPlane.x + 0.004) discard;
  vec3 v = normalize(vAt - uEye);
  float sheet = floor((abs(vNormal.z) > 0.5 ? vAt.x : vAt.z) / 1.533) + floor(vAt.y / 3.6) * 17.0;
  vec3 n = normalize(vNormal);
  if (dot(n, v) > 0.0) n = -n;
  n = normalize(n + (vec3(hash1(sheet), hash1(sheet + 3.3), hash1(sheet + 7.7)) - 0.5) * 0.014);
  float f = schlick(-dot(n, v), 0.04);
  f = 2.0 * f / (1.0 + f);
  vec3 r = reflect(v, n);
  oColor = vec4((around(vAt, r) * (r.y < 0.0 ? 0.6 : 1.0) + uRoom) * f, f);
}`;

/** Trees, reeds and planters: flat pictures that know how much sky, sun and lamp light they get. */
export const cardVertex = `${head}${scene}
layout(location = 0) in vec4 aAt;     // middle of the lower edge, width
layout(location = 1) in vec4 aSize;   // height, right x, right z, 0 for trees
layout(location = 2) in vec4 aRect;   // corner and size on the sheet, 0 to 1
uniform mat4 uView;
out vec2 vUv;
out vec3 vAt;
flat out float vKind;
void main() {
  vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  // Trees turn towards whoever looks at them. Reeds and planters stay put.
  vec3 right = vec3(aSize.y, 0.0, aSize.z);
  if (aSize.w < 0.5) {
    vec2 to = normalize(aAt.xz - uEye.xz);
    right = vec3(-to.y, 0.0, to.x);
  }
  vAt = aAt.xyz + right * (c.x - 0.5) * aAt.w + vec3(0.0, c.y * aSize.x, 0.0);
  vUv = aRect.xy + c * aRect.zw;
  vKind = aSize.w;
  gl_Position = uView * vec4(vAt, 1.0);
}`;

export const cardFragment = `${head}${scene}${tools}
uniform sampler2D uTrees;
uniform vec3 uTreeStrength, uSky, uSun, uGold;
uniform float uMist;
in vec2 vUv;
in vec3 vAt;
flat in float vKind;
out vec4 oColor;
void main() {
  if (uLens.w > 0.5 && vAt.y < uPlane.x) discard;
  vec4 t = texture(uTrees, vUv);
  if (t.a < 0.01) discard;
  vec3 e = t.rgb / t.a;
  e = e * e * uTreeStrength;
  vec3 leaf = vKind < 0.5 ? vec3(0.72, 1.18, 0.62) : vec3(1.12, 1.02, 0.62);
  vec3 c = leaf * (e.x * uSky + e.y * uSun) + vec3(1.0, 0.82, 0.55) * e.z * uGold * 0.5;
  // Mist from the lake hangs between the trunks. It also keeps them off the name on the roof.
  if (vKind < 0.5) c = mix(c, uFog, uMist * 0.64 * smoothstep(18.5, 7.0, vAt.y));
  oColor = vec4(haze(c, length(vAt - uEye)) * t.a, t.a);
}`;

/** People: one upright card each, with the body traced inside it. */
export const personVertex = `${head}${scene}
uniform mat4 uView;
uniform vec4 uAt;  // feet, and which way they face
uniform vec4 uLook;
out vec3 vRay;
void main() {
  vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  vec2 to = normalize(uAt.xz - uEye.xz);
  bool close = uLook.y > 0.5;
  vec3 p = uAt.xyz + vec3(-to.y, 0.0, to.x) * (c.x - 0.5) * 1.5 + vec3(0.0, mix(close ? -0.4 : -0.12, 1.98, c.y), 0.0);
  // The card stands where the body does. Up close it comes a step forward, so the boards can't cut off the foot in front of it
  if (close) p = mix(uEye, p, 1.0 - 0.7 / length(uAt.xyz - uEye));
  vRay = p - uEye;
  gl_Position = uView * vec4(p, 1.0);
}`;

export const personFragment = `${head}${scene}${tools}${lamps}
uniform vec4 uAt;
uniform vec3 uBody[${JOINTS}];
uniform vec4 uLook;                       // shown, bag, pixel size at one metre, light from inside the house
uniform vec3 uBronze, uSilver, uGold, uPath, uSky, uSun;
in vec3 vRay;
out vec4 oColor;

float melt(float a, float b, float k) { float h = max(k - abs(a - b), 0.0) / k; return min(a, b) - h * h * k * 0.25; }
float limb(vec3 p, vec3 a, vec3 b, float r0, float r1) {
  vec3 q = p - a, d = b - a;
  float t = clamp(dot(q, d) / dot(d, d), 0.0, 1.0);
  return length(q - d * t) - mix(r0, r1, t);
}
float blob(vec3 p, vec3 r) { float k = length(p / r); return k * (k - 1.0) / max(length(p / (r * r)), 1e-4); }
float slab(vec3 p, vec3 b, float r) { vec3 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r; }

/* Distance, and what it belongs to: 1 coat, 2 trousers, 3 shoes, 4 skin, 5 hair, 6 bag, 7 soles. */
vec2 body(vec3 p) {
  vec2 best = vec2(1e3, 0.0);
  float legs = 1e3, coat, shoes = 1e3, skin;
  for (int s = 0; s < 2; s++) {
    float leg = melt(limb(p, uBody[s], uBody[2 + s], 0.078, 0.062), limb(p, uBody[2 + s], uBody[4 + s], 0.06, 0.05), 0.03);
    legs = min(legs, leg);
    vec3 heel = uBody[4 + s] + vec3(0.0, -0.025, -0.012), toe = uBody[6 + s];
    shoes = min(shoes, limb(p, heel, toe, 0.05, 0.042));
  }
  vec3 hip = uBody[14], neck = uBody[15], head_ = uBody[16];
  // Coat: chest, waist and a hem that follows the legs
  coat = limb(p, hip + vec3(0.0, 0.12, 0.0), neck - vec3(0.0, 0.17, 0.0), 0.128, 0.142);
  coat = melt(coat, limb(p, uBody[8] - vec3(0.03, 0.03, 0.0), uBody[9] + vec3(0.03, -0.03, 0.0), 0.088, 0.088), 0.1);
  coat = melt(coat, limb(p, mix(uBody[0], uBody[2], 0.12), mix(uBody[1], uBody[3], 0.12), 0.112, 0.112), 0.14);
  for (int s = 0; s < 2; s++) {
    float arm = melt(limb(p, uBody[8 + s], uBody[10 + s], 0.062, 0.052), limb(p, uBody[10 + s], uBody[12 + s], 0.051, 0.043), 0.03);
    coat = melt(coat, arm, 0.035);
  }
  coat = melt(coat, limb(p, neck - vec3(0.0, 0.07, 0.01), neck + vec3(0.0, 0.015, 0.0), 0.085, 0.062), 0.07);
  skin = limb(p, neck, head_ - vec3(0.0, 0.05, 0.0), 0.048, 0.05);
  skin = melt(skin, blob(p - head_, vec3(0.078, 0.108, 0.094)), 0.03);
  for (int s = 0; s < 2; s++) skin = min(skin, limb(p, uBody[12 + s], uBody[12 + s] + vec3(0.0, -0.075, 0.012), 0.036, 0.026));
  float hair = max(blob(p - head_ - vec3(0.0, 0.03, -0.012), vec3(0.09, 0.103, 0.107)), dot(p - head_ - vec3(0.0, 0.012, 0.05), normalize(vec3(0.0, -0.55, 0.85))));
  best = vec2(legs, 2.0);
  if (coat < best.x) best = vec2(coat, 1.0);
  if (shoes < best.x) best = vec2(shoes, 3.0);
  if (skin < best.x) best = vec2(skin, 4.0);
  if (hair < best.x) best = vec2(hair, 5.0);
  if (uLook.y > 0.5) {
    vec3 q = p - mix(hip, neck, 0.6) - vec3(0.0, 0.0, -0.205);
    float bag = slab(q, vec3(0.145, 0.215, 0.075), 0.06);
    bag = min(bag, slab(q - vec3(0.0, -0.06, -0.075), vec3(0.11, 0.11, 0.035), 0.03));
    if (bag < best.x) best = vec2(bag, 6.0);
  }
  return best;
}

void main() {
  vec3 d = normalize(vRay);
  float s = sin(uAt.w), c = cos(uAt.w);
  // Into the person's own space
  vec3 o = uEye - uAt.xyz;
  vec3 ro = vec3(o.x * c - o.z * s, o.y, o.x * s + o.z * c), rd = vec3(d.x * c - d.z * s, d.y, d.x * s + d.z * c);
  vec3 mid = vec3(0.0, 0.9, 0.0);
  float t = max(dot(mid - ro, rd) - 1.1, 0.02), end = t + 2.3, pixel = uLook.z * length(o);
  float nearest = 1e3, part = 0.0, tn = t;
  for (int i = 0; i < 48; i++) {
    vec2 h = body(ro + rd * t);
    if (h.x < nearest) { nearest = h.x; part = h.y; tn = t; }
    if (h.x < 0.0015 || t > end) break;
    t += h.x * 0.92;
  }
  // Soft edge: how much of the pixel the body covers
  float cover = clamp(0.5 - nearest / max(pixel, 1e-4), 0.0, 1.0);
  if (nearest < 0.0016) cover = 1.0;
  cover *= uLook.x;
  if (cover < 0.01) discard;
  vec3 p = ro + rd * tn;
  vec2 e = vec2(0.004, -0.004);
  vec3 n = normalize(e.xyy * body(p + e.xyy).x + e.yyx * body(p + e.yyx).x + e.yxy * body(p + e.yxy).x + e.xxx * body(p + e.xxx).x);
  vec3 wn = vec3(n.x * c + n.z * s, n.y, -n.x * s + n.z * c), wp = uAt.xyz + vec3(p.x * c + p.z * s, p.y, -p.x * s + p.z * c);

  vec3 colour = part < 1.5 ? vec3(0.075, 0.085, 0.1) : part < 2.5 ? vec3(0.045, 0.047, 0.055) : part < 3.5 ? (p.y < 0.035 ? vec3(0.6) : vec3(0.16)) : part < 4.5 ? vec3(0.4, 0.25, 0.17) : part < 5.5 ? vec3(0.018, 0.015, 0.014) : vec3(0.34, 0.2, 0.09);
  vec3 light = uSky * (0.55 + 0.45 * wn.y) + uSun * max(dot(wn, vec3(-0.72, 0.41, 0.56)), 0.0) * 0.9;
  // The lamps along the path: the nearest three
  float k = floor((${num(FIRST_LAMP)} - uAt.x) / ${num(LAMP_GAP)} + 0.5);
  for (float i = -1.0; i < 2.0; i++) {
    float at = clamp(k + i, 0.0, ${PATH_LAMPS - 1}.0);
    vec3 l = vec3(${num(FIRST_LAMP)} - at * ${num(LAMP_GAP)}, 1.06, 6.02) - wp;
    float r2 = dot(l, l) + 0.12;
    light += uPath * uPathLamps[int(at)] * max(dot(wn, l / sqrt(r2)) * 0.8 + 0.2, 0.0) * 1.15 / r2;
  }
  // Rooms glow from every side, the house glows from ahead
  vec3 room = uAt.y > 8.0 ? uGold * 0.5 : uAt.y > 4.0 ? uSilver * 0.36 : uBronze * 0.12;
  if (uLook.w > 0.5) light += room * (0.75 + 0.25 * wn.y);
  else {
    vec3 to = normalize(vec3(-2.0, 4.0, 3.0) - wp);
    float reach = 1.0 / (1.0 + pow(max(-15.0 - wp.x, 0.0) / 16.0, 2.0));
    light += (uBronze * 0.1 + uSilver * 0.06 + uGold * 0.05) * pow(max(dot(wn, to) * 0.6 + 0.4, 0.0), 2.0) * reach;
  }
  float rim = pow(1.0 - max(dot(n, -rd), 0.0), 3.0);
  vec3 col = colour * light + light * rim * 0.05;
  oColor = vec4(haze(col, length(o)) * cover, cover);
}`;

/** The name on the roof: letters that stand on the edge and glow. */
export const signVertex = `${head}${scene}
uniform mat4 uView;
uniform sampler2D uWords;
uniform vec4 uSign, uTile;  // left, foot, front and width in metres; corner and size on the sheet
out vec2 vUv, vWorld;
void main() {
  vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  // The sheet gets taller with every row of dates, the letters don't
  vec2 tile = uTile.zw * vec2(textureSize(uWords, 0));
  vec3 p = vec3(uSign.x + c.x * uSign.w, uSign.y + c.y * uSign.w * tile.y / tile.x, uSign.z);
  vUv = uTile.xy + vec2(c.x, 1.0 - c.y) * uTile.zw;
  vWorld = p.xy;
  gl_Position = uView * vec4(p, 1.0);
}`;

export const signFragment = `${head}${scene}${tools}
uniform sampler2D uWords;
uniform vec3 uPath, uSky, uSun;
uniform float uSignLight;
in vec2 vUv, vWorld;
out vec4 oColor;
void main() {
  float a = texture(uWords, vUv).r;
  if (a < 0.02) discard;
  vec3 c = uPath * 1.5 * uSignLight + (uSky + uSun * 0.7) * 0.012;
  oColor = vec4(haze(c, distance(uEye, vec3(vWorld, 5.0))) * a, a);
}`;

/**
 * Records: small lights that behave the way data does on each floor. They drift
 * in over the lake, float about in Bronze, run in lanes through Silver and
 * settle on the bars in Gold. They move out of the way of the pointer.
 */
export const RECORDS = { lake: 26, bronze: 90, silver: 132, gold: 45 } as const;
export const recordVertex = `${head}${scene}
uniform mat4 uView;
uniform vec3 uPoint;                      // direction of the pointer from the eye, 0 when there is none
uniform vec3 uBronze, uSilver, uGold, uDrift;
uniform vec4 uBars;                       // first bar, distance between bars, foot, front
uniform vec3 uTops;                       // heights of the bars
out vec2 vQuad;
out vec3 vGlow;

float h(float n) { return fract(sin(n * 91.3458) * 47453.5453); }

void main() {
  int id = gl_InstanceID;
  float n = float(id) + 1.0, size = 0.02, shine = 1.0;
  vec3 p, tint, along = vec3(0.0);
  if (id < ${RECORDS.lake}) {
    // In from open water, ending at the front of the deck
    float u = fract(h(n * 7.7) + uTime / mix(70.0, 130.0, h(n)));
    vec2 from = vec2(mix(-47.0, 3.0, h(n * 2.9)), mix(56.0, 21.0, h(n * 5.3)));
    vec2 to = vec2(mix(-16.0, 17.0, h(n * 4.7)), 9.5);
    float e = u * u * (3.0 - 2.0 * u);
    p.xz = mix(from, to, vec2(e, mix(u, e, 0.5)));
    p.x += sin(uTime * 0.11 + n) * 0.7;
    p.y = 0.1 + 0.014 * sin(uTime * 0.9 + n * 2.0);
    tint = uDrift;
    size = 0.045;
    shine = smoothstep(0.0, 0.1, u) * smoothstep(1.0, 0.95, u) * (0.86 + 0.14 * sin(uTime * (1.3 + h(n * 3.1) * 1.7) + n * 5.0)) * mix(0.55, 1.0, h(n * 3.1)) * 9.0;
  } else if (id < ${RECORDS.lake + RECORDS.bronze}) {
    // Nobody has told them where to go yet
    vec3 seed = vec3(h(n), h(n * 1.7 + 3.0), h(n * 2.3 + 9.0));
    p = mix(vec3(-6.0, 1.25, -1.0), vec3(12.5, 3.9, 4.6), seed);
    p += vec3(sin(uTime * 0.23 + n * 1.3), sin(uTime * 0.31 + n * 2.1) * 0.5, sin(uTime * 0.19 + n * 0.7)) * 0.55;
    tint = uBronze;
    size = mix(0.007, 0.016, h(n * 5.1));
    shine = (0.55 + 0.45 * sin(uTime * (0.7 + seed.x) + n * 3.0)) * 9.0;
  } else if (id < ${RECORDS.lake + RECORDS.bronze + RECORDS.silver}) {
    // Three lanes at three heights, all the same distance apart
    float k = float(id - ${RECORDS.lake + RECORDS.bronze}), lane = mod(k, 6.0), i = floor(k / 6.0);
    float x = fract(i / ${RECORDS.silver / 6}.0 + uTime * 0.014 + lane * 0.007);
    p = vec3(mix(-5.3, 17.1, x), 5.35 + floor(lane / 2.0) * 0.98, mod(lane, 2.0) < 0.5 ? -0.62 : 0.5);
    tint = uSilver;
    size = 0.011;
    along = vec3(0.075, 0.0, 0.0);
    shine = 5.0 * smoothstep(0.0, 0.04, x) * smoothstep(1.0, 0.96, x);
  } else {
    // Down onto the bar they belong to
    float k = float(id - ${RECORDS.lake + RECORDS.bronze + RECORDS.silver}), bar = mod(k, 3.0), i = floor(k / 3.0);
    float top = uBars.z + uTops[int(bar)], u = fract(h(n * 1.9) + uTime * mix(0.045, 0.07, h(n * 3.7)));
    p = vec3(uBars.x + bar * uBars.y + (h(n * 2.7) - 0.5) * 0.86, mix(11.55, top, u * u * (3.0 - 2.0 * u)), uBars.w - 0.3 + (h(n * 4.3) - 0.5) * 0.46);
    tint = uGold;
    size = 0.012;
    along = vec3(0.0, 0.03 * sin(3.1416 * u), 0.0);
    shine = 10.0 * smoothstep(0.0, 0.12, u) * smoothstep(1.0, 0.93, u);
  }

  // Step aside for the pointer
  vec3 v = p - uEye;
  if (dot(uPoint, uPoint) > 0.5) {
    float t = dot(v, uPoint);
    vec3 off = v - uPoint * t;
    float r = length(off), reach = 0.1 + 0.075 * t;
    if (t > 0.0) p += off / max(r, 1e-3) * reach * exp(-r * r / (reach * reach)) * 1.4;
  }

  vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0;
  float far = max(dot(p - uEye, uAhead), 0.05), least = 0.9 * far / uLens.x;
  // Never smaller than a pixel: far ones get dimmer instead
  float real = max(size, least);
  shine *= min(1.0, (size * size) / (least * least));
  // Too close to the eye they would be blots
  shine *= smoothstep(0.7, 2.0, far);
  vec3 corner = p + along * c.x + (uRight * c.x + uUp * c.y) * real * 2.2;
  vQuad = c;
  vGlow = tint * shine;
  gl_Position = uView * vec4(corner, 1.0);
  if (uLens.w > 0.5 && p.y < uPlane.x) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}`;

export const recordFragment = `${head}
in vec2 vQuad;
in vec3 vGlow;
out vec4 oColor;
void main() {
  float r = dot(vQuad, vQuad);
  oColor = vec4(vGlow * exp(-r * 4.5) * smoothstep(1.0, 0.6, r), 0.0);
}`;

/** A disc of rings around the camera, out to the far shore. */
export const RINGS = [24, 6] as const;
export const waterVertex = `${head}${scene}
uniform mat4 uView;
out vec3 vAt;
void main() {
  int corner = gl_VertexID % 6, tile = gl_VertexID / 6;
  vec2 c = vec2(corner == 1 || corner == 2 || corner == 4, corner == 2 || corner == 4 || corner == 5);
  float a = (float(tile % ${RINGS[0]}) + c.x) / ${RINGS[0]}.0 * 6.28318530718;
  float r = pow((float(tile / ${RINGS[0]}) + c.y) / ${RINGS[1]}.0, 4.0) * 5000.0;
  vAt = vec3(uEye.x + cos(a) * r, 0.0, uEye.z + sin(a) * r);
  gl_Position = uView * vec4(vAt, 1.0);
}`;

export const DROPS = 12;
export const waterFragment = `${head}${scene}${tools}${world}
uniform sampler2D uRipple, uMirror;
uniform vec3 uDeep;
uniform vec4 uDrops[${DROPS}];  // x, z, age, strength
in vec3 vAt;
out vec4 oColor;

void main() {
  vec3 v = vAt - uEye;
  float z = length(v.xz);
  v = normalize(v);
  float still = smoothstep(260.0, 40.0, z);

  // Ripples: two scrolling maps, calmer in patches where the wind drops
  vec2 q = vec2(vAt.x + 13.0, 67.0 - vAt.z);
  vec2 near = texture(uRipple, q * vec2(0.19, 0.15) + uTime * vec2(0.011, 0.017)).xy * 2.0 - 1.0;
  vec2 wide = texture(uRipple, q.yx * vec2(0.031, 0.043) + uTime * vec2(-0.0045, 0.006)).xy * 2.0 - 1.0;
  float gust = smoothstep(0.32, 0.72, texture(uRipple, q * vec2(0.0042, 0.0071) + uTime * 0.0011).z);
  vec2 slope = near * mix(0.006, 0.021, gust) + wide * mix(0.0035, 0.0085, gust);
  slope *= vec2(still, -still);

  // Rings from the pointer and from footsteps
  for (int i = 0; i < ${DROPS}; i++) {
    vec4 d = uDrops[i];
    if (d.w <= 0.0) continue;
    vec2 w = vAt.xz - d.xy;
    float r = length(w), front = r - d.z * 1.15;
    float ring = sin(front * 9.0) * exp(-front * front * 2.2) * exp(-d.z * 0.95) * d.w / (1.0 + r * 0.5);
    slope += w / max(r, 0.05) * ring * 0.055;
  }

  vec3 n = normalize(vec3(-slope.x, 1.0, -slope.y));
  vec3 r = reflect(v, n);
  r.y = abs(r.y);
  float smear = mix(0.0035, 0.011, gust) * mix(0.5, 1.0, still) + 0.002;
  vec3 sum = vec3(0.0);
  float shown = uPlane.x < 0.01 ? uPlane.y : 0.0;
  if (shown > 0.0) {
    // The mirrored picture, moved by the slope of the water and smeared where ripples are too small to see
    vec3 m = vec3(r.x, -r.y, r.z);
    vec2 at = gl_FragCoord.xy + uLens.x * (vec2(dot(m, uRight), dot(m, uUp)) / max(dot(m, uAhead), 0.05) - vec2(dot(v, uRight), dot(v, uUp)) / max(dot(v, uAhead), 0.05));
    float reach = smear * uLens.x;
    float lod = clamp(log2(max(reach / 6.0, 1.0)), 0.0, 4.0);
    for (int i = 0; i < 7; i++) {
      float k = (float(i) + 0.5) / 3.5 - 1.0;
      k *= 0.55 + 0.45 * abs(k);
      vec3 e = textureLod(uMirror, (at + vec2(0.0, k * reach)) / uCanvas, lod).rgb;
      sum += e / (1.0 + max(e.r, max(e.g, e.b)) * 0.42);
    }
    sum /= 7.0;
  }
  if (shown < 1.0) sum = mix(around(vAt, r), sum, shown);

  float graze = clamp(-v.y, 0.0, 1.0);
  float fresnel = 0.03 + 0.97 * pow(1.0 - graze, 4.2);
  vec3 c = mix(uDeep, sum, fresnel);
  // Haze over open water, and mist where it meets the shore
  c = mix(c, uFog, (1.0 - exp(-max(z - 60.0, 0.0) / 420.0)) * (0.35 + 0.4 * uMist));
  float down = -uEye.y / max(z, 1.0);
  float wisps = fbm(vec2(atan(v.x, -v.z) * 9.0 - uTime * 0.012, down * 60.0 + uTime * 0.006));
  c = mix(c, uFog * 1.04, exp(-pow((down - 0.004) / 0.018, 2.0)) * smoothstep(0.32, 0.78, wisps) * uMist * 0.7);
  oColor = vec4(c, 1.0);
}`;

/** Half the size each time, five times over, then back up. What's bright bleeds over its edges. */
export const shrinkFragment = `${head}
uniform sampler2D uPicture;
uniform vec2 uStep;
uniform float uFirst;
in vec2 vUv;
out vec4 oColor;
vec3 at(vec2 k) {
  vec3 c = min(textureLod(uPicture, vUv + k * uStep, 0.0).rgb, 60.0);
  // A single bright pixel would flicker as the camera moves
  return uFirst > 0.5 ? c / (1.0 + max(c.r, max(c.g, c.b)) * 0.06) : c;
}
void main() {
  vec3 c = at(vec2(0.0)) * 4.0 + at(vec2(-1, -1)) + at(vec2(1, -1)) + at(vec2(-1, 1)) + at(vec2(1, 1));
  oColor = vec4(c / 8.0, 1.0);
}`;

export const spreadFragment = `${head}
uniform sampler2D uPicture;
uniform vec2 uStep;
in vec2 vUv;
out vec4 oColor;
vec3 at(float x, float y) { return textureLod(uPicture, vUv + vec2(x, y) * uStep, 0.0).rgb; }
void main() {
  vec3 c = at(-2.0, 0.0) + at(2.0, 0.0) + at(0.0, -2.0) + at(0.0, 2.0) + (at(-1.0, 1.0) + at(1.0, 1.0) + at(-1.0, -1.0) + at(1.0, -1.0)) * 2.0;
  oColor = vec4(c / 12.0, 1.0);
}`;

/** Light to picture: glow, exposure, a filmic curve, clean edges and a little grain. */
export const developFragment = `${head}
uniform sampler2D uPicture, uHalo;
uniform vec2 uStep;
uniform float uExposure, uBloom, uTime;
uniform vec3 uWhite;  // what the eye takes for white in here
uniform vec4 uShut;   // the colour of the page, and how far the view has faded into it
in vec2 vUv;
out vec4 oColor;
vec3 glow;
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float grey(vec3 c) { return dot(c, vec3(0.3, 0.59, 0.11)); }
vec3 at(vec2 k) {
  vec3 x = (textureLod(uPicture, vUv + k * uStep, 0.0).rgb + glow) * uExposure * uWhite;
  return pow(clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0), vec3(1.0 / 2.2));
}
void main() {
  glow = textureLod(uHalo, vUv, 0.0).rgb * uBloom;
  vec3 c = at(vec2(0.0));
  /*
   * The graphics card smooths edges in light, before the curve. Next to a sunlit board that
   * leaves steps, so they are smoothed once more here, along the edge and never across it.
   */
  float m = grey(c), nw = grey(at(vec2(-1, 1))), ne = grey(at(vec2(1, 1))), sw = grey(at(vec2(-1, -1))), se = grey(at(vec2(1, -1)));
  float low = min(m, min(min(nw, ne), min(sw, se))), high = max(m, max(max(nw, ne), max(sw, se)));
  if (high - low > max(0.05, high * 0.125)) {
    vec2 edge = vec2(nw + ne - sw - se, nw + sw - ne - se);
    edge = clamp(edge / (min(abs(edge.x), abs(edge.y)) + max((nw + ne + sw + se) * 0.03, 0.008)), -8.0, 8.0);
    vec3 near = (at(edge / 6.0) + at(edge / -6.0)) * 0.5;
    vec3 far = (at(edge / 2.0) + at(edge / -2.0)) * 0.5;
    float g = grey(near + far) * 0.5;
    // Along an edge at most one of the far ends lies across it. If both do, this is a small light, which would turn into a cross
    if (abs(grey(far) - m) < 0.7 * (high - low)) c = g < low || g > high ? near : (near + far) * 0.5;
  }
  float grain = hash(gl_FragCoord.xy + fract(uTime) * 61.0) - 0.5;
  oColor = vec4(mix(c + grain * 0.011, uShut.rgb, uShut.a), 1.0);
}`;
