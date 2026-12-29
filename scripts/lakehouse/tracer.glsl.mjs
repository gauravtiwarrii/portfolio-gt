/**
 * The path tracer. Every light group goes to its own image, so the finished
 * site can turn floors up and down and move from night to morning without
 * rendering the house again.
 */
export const vertex = `#version 300 es
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

const core = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;

uniform sampler2D uNodes, uShapes, uPaint, uLamps;
uniform int uNodeCount;
uniform ivec2 uRanges[4];
uniform vec2 uCentre;     // pixel of the vanishing point
uniform float uFocal;     // pixels
uniform vec3 uEye;
uniform int uSamples, uSeed;
uniform vec3 uSun;        // direction to the sun

layout(location = 0) out vec4 oBronze;  // rgb, coverage
layout(location = 1) out vec4 oSilver;
layout(location = 2) out vec4 oGold;
layout(location = 3) out vec4 oPath;
layout(location = 4) out vec4 oSky;
layout(location = 5) out vec4 oSun;
layout(location = 6) out vec4 oAlbedo;  // for the denoiser, distance in a
layout(location = 7) out vec4 oNormal;  // for the denoiser, glass share in a

const float PI = 3.14159265;
const float FAR = 1e6;

/* ---- Random numbers (PCG) ---- */
uvec4 state;
void seed(uvec2 pixel, uint frame) { state = uvec4(pixel, frame, pixel.x * 7919u + pixel.y * 104729u + frame * 15485863u); }
uvec4 pcg4d(uvec4 v) {
  v = v * 1664525u + 1013904223u;
  v.x += v.y * v.w; v.y += v.z * v.x; v.z += v.x * v.y; v.w += v.y * v.z;
  v ^= v >> 16u;
  v.x += v.y * v.w; v.y += v.z * v.x; v.z += v.x * v.y; v.w += v.y * v.z;
  return v;
}
vec4 rnd4() { state = pcg4d(state); return vec4(state >> 8u) / 16777216.0; }
vec2 rnd2() { return rnd4().xy; }
float rnd() { return rnd4().x; }

float hash1(float n) { return fract(sin(n * 127.1) * 43758.5453); }
float hash3(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise3(vec3 x) {
  vec3 i = floor(x), f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash3(i), hash3(i + vec3(1,0,0)), f.x), mix(hash3(i + vec3(0,1,0)), hash3(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash3(i + vec3(0,0,1)), hash3(i + vec3(1,0,1)), f.x), mix(hash3(i + vec3(0,1,1)), hash3(i + vec3(1,1,1)), f.x), f.y), f.z);
}

vec4 fetch(sampler2D map, int i) { return texelFetch(map, ivec2(i & 2047, i >> 11), 0); }

/* Look at one tree or plant and nothing else. -1 means everything. */
int only = -1;

/* ---- Shapes ---- */
struct Hit { float t; vec3 n; int mat; };

/* Nearest entry point of a unit shape. Rays that start inside don't count. */
float unitShape(int type, float taper, vec3 o, vec3 d, float tMax, out vec3 n) {
  n = vec3(0.0);
  if (type == 0) {
    vec3 inv = 1.0 / d;
    vec3 a = (-1.0 - o) * inv, b = (1.0 - o) * inv;
    vec3 lo = min(a, b), hi = max(a, b);
    float tn = max(max(lo.x, lo.y), lo.z), tf = min(min(hi.x, hi.y), hi.z);
    if (tn > tf || tn < 1e-4 || tn > tMax) return FAR;
    n = tn == lo.x ? vec3(-sign(d.x), 0, 0) : tn == lo.y ? vec3(0, -sign(d.y), 0) : vec3(0, 0, -sign(d.z));
    return tn;
  }
  if (type == 1) {
    float a = dot(d, d), b = dot(o, d), c = dot(o, o) - 1.0;
    float disc = b * b - a * c;
    if (disc < 0.0) return FAR;
    float t = (-b - sqrt(disc)) / a;
    if (t < 1e-4 || t > tMax) return FAR;
    n = o + d * t;
    return t;
  }
  // Tapered tube: radius runs from 1 at the bottom to taper at the top
  float ka = (1.0 + taper) * 0.5, kb = (taper - 1.0) * 0.5;
  float ro = ka + kb * o.y, rd = kb * d.y;
  float a = d.x * d.x + d.z * d.z - rd * rd;
  float b = o.x * d.x + o.z * d.z - ro * rd;
  float c = o.x * o.x + o.z * o.z - ro * ro;
  float disc = b * b - a * c, best = FAR;
  if (disc >= 0.0 && abs(a) > 1e-12) {
    float t = (-b - sqrt(disc)) / a;
    float y = o.y + d.y * t;
    if (t > 1e-4 && t < tMax && abs(y) <= 1.0) {
      best = t;
      n = vec3(o.x + d.x * t, -(ka + kb * y) * kb, o.z + d.z * t);
    }
  }
  float cap = d.y > 0.0 ? -1.0 : 1.0;
  float t = (cap - o.y) / d.y;
  float r = ka + kb * cap;
  vec2 q = o.xz + d.xz * t;
  if (t > 1e-4 && t < min(best, tMax) && dot(q, q) < r * r) { best = t; n = vec3(0, cap, 0); }
  return best;
}

bool nearest(vec3 o, vec3 d, out Hit hit) {
  hit.t = FAR; hit.mat = -1; hit.n = vec3(0, 1, 0);
  vec3 inv = 1.0 / d;
  int base = ((d.x < 0.0 ? 1 : 0) | (d.y < 0.0 ? 2 : 0) | (d.z < 0.0 ? 4 : 0)) * uNodeCount;
  int i = 0;
  while (i < uNodeCount) {
    vec4 lo = fetch(uNodes, (base + i) * 2), hi = fetch(uNodes, (base + i) * 2 + 1);
    vec3 a = (lo.xyz - o) * inv, b = (hi.xyz - o) * inv;
    vec3 n0 = min(a, b), f0 = max(a, b);
    float tn = max(max(n0.x, n0.y), max(n0.z, 0.0)), tf = min(min(f0.x, f0.y), f0.z);
    if (tn <= tf && tn < hit.t) {
      if (hi.w >= 0.0) {
        int code = int(hi.w + 0.5), first = code >> 3, count = code & 7;
        for (int k = 0; k < count; k++) {
          int at = (first + k) * 4;
          vec4 r0 = fetch(uShapes, at), r1 = fetch(uShapes, at + 1), r2 = fetch(uShapes, at + 2), m = fetch(uShapes, at + 3);
          if (only >= 0 && int(m.w + 0.5) != only) continue;
          vec3 lo2 = vec3(dot(r0.xyz, o) + r0.w, dot(r1.xyz, o) + r1.w, dot(r2.xyz, o) + r2.w);
          vec3 ld = vec3(dot(r0.xyz, d), dot(r1.xyz, d), dot(r2.xyz, d));
          vec3 n;
          float t = unitShape(int(m.x + 0.5), m.z, lo2, ld, hit.t, n);
          if (t < hit.t) { hit.t = t; hit.n = r0.xyz * n.x + r1.xyz * n.y + r2.xyz * n.z; hit.mat = int(m.y + 0.5); }
        }
      }
      i++;
    } else i = int(lo.w + 0.5);
  }
  if (hit.mat < 0) return false;
  hit.n = normalize(hit.n);
  return true;
}

float schlick(float c, float f0) { float k = 1.0 - clamp(c, 0.0, 1.0); return f0 + (1.0 - f0) * k * k * k * k * k; }
float pane(float c) { float f = schlick(c, 0.04); return 2.0 * f / (1.0 + f); }

/* How much light gets through. Glass dims, everything else blocks. */
float clearPath(vec3 o, vec3 d, float tMax) {
  float through = 1.0;
  vec3 inv = 1.0 / d;
  int base = ((d.x < 0.0 ? 1 : 0) | (d.y < 0.0 ? 2 : 0) | (d.z < 0.0 ? 4 : 0)) * uNodeCount;
  int i = 0;
  while (i < uNodeCount) {
    vec4 lo = fetch(uNodes, (base + i) * 2), hi = fetch(uNodes, (base + i) * 2 + 1);
    vec3 a = (lo.xyz - o) * inv, b = (hi.xyz - o) * inv;
    vec3 n0 = min(a, b), f0 = max(a, b);
    float tn = max(max(n0.x, n0.y), max(n0.z, 0.0)), tf = min(min(f0.x, f0.y), f0.z);
    if (tn <= tf && tn < tMax) {
      if (hi.w >= 0.0) {
        int code = int(hi.w + 0.5), first = code >> 3, count = code & 7;
        for (int k = 0; k < count; k++) {
          int at = (first + k) * 4;
          vec4 r0 = fetch(uShapes, at), r1 = fetch(uShapes, at + 1), r2 = fetch(uShapes, at + 2), m = fetch(uShapes, at + 3);
          vec3 lo2 = vec3(dot(r0.xyz, o) + r0.w, dot(r1.xyz, o) + r1.w, dot(r2.xyz, o) + r2.w);
          vec3 ld = vec3(dot(r0.xyz, d), dot(r1.xyz, d), dot(r2.xyz, d));
          vec3 n;
          float t = unitShape(int(m.x + 0.5), m.z, lo2, ld, tMax, n);
          if (t < tMax) {
            float kind = fetch(uPaint, int(m.y + 0.5) * 3).w;
            if (kind == 2.0) through *= 1.0 - pane(abs(dot(normalize(r0.xyz * n.x + r1.xyz * n.y + r2.xyz * n.z), d)));
            else if (kind != 1.0) return 0.0;
          }
        }
      }
      i++;
    } else i = int(lo.w + 0.5);
  }
  return through;
}

/* ---- Surfaces ---- */
vec3 paint(vec3 base, int pattern, vec3 p, vec3 n) {
  if (pattern == 0 || pattern > 6) return base;  // 7 and up are details that only the site draws
  if (pattern == 1) {  // board-marked concrete with tie holes
    vec2 q = abs(n.z) > 0.5 ? p.xy : abs(n.x) > 0.5 ? p.zy : p.xz;
    float board = hash1(floor(q.y / 0.19) + 31.0);
    float joint = smoothstep(0.0, 0.012, abs(fract(q.y / 0.19) - 0.5) * -0.19 + 0.095);
    float cloud = noise3(p * 0.9) * 0.6 + noise3(p * 4.1) * 0.4;
    vec2 tie = abs(fract(q / vec2(1.2, 1.14)) - 0.5) * vec2(1.2, 1.14);
    float hole = smoothstep(0.022, 0.03, length(tie));
    return base * (0.74 + 0.16 * board + 0.3 * cloud) * mix(0.72, 1.0, joint) * mix(0.45, 1.0, hole);
  }
  if (pattern == 2) {  // timber soffit, boards running front to back
    float w = 0.155, id = floor(p.x / w);
    float grain = noise3(vec3(p.x * 26.0, id * 3.7, p.z * 1.3));
    float gap = smoothstep(0.0, 0.05, 0.5 - abs(fract(p.x / w) - 0.5));
    return base * (0.7 + 0.42 * hash1(id)) * (0.8 + 0.36 * grain) * mix(0.35, 1.0, gap);
  }
  if (pattern == 3) {  // decking, boards along the front
    float w = 0.14, id = floor(p.z / w);
    float gap = smoothstep(0.0, 0.06, 0.5 - abs(fract(p.z / w) - 0.5));
    float grain = noise3(vec3(p.x * 1.4, id * 5.1, p.z * 30.0));
    return base * (0.72 + 0.4 * hash1(id)) * (0.8 + 0.36 * grain) * mix(0.4, 1.0, gap);
  }
  if (pattern == 4) return base * (0.78 + 0.4 * noise3(vec3(p.x * 40.0, p.y * 1.6, p.z * 6.0)));
  if (pattern == 5) {  // crate boards
    float w = 0.17, id = floor(p.y / w);
    float gap = smoothstep(0.0, 0.07, 0.5 - abs(fract(p.y / w) - 0.5));
    return base * (0.74 + 0.42 * hash1(id + floor(p.x * 1.7) * 7.0)) * mix(0.45, 1.0, gap);
  }
  return base * (0.5 + 0.55 * noise3(p * 1.4) + 0.4 * noise3(p * 6.5));  // rock and earth
}

/* The world away from the island: soft sky over a dark treeline. */
float dome(vec3 d) {
  float az = atan(d.x, d.z);
  float ridge = 0.05 + 0.035 * noise3(vec3(az * 7.0, 1.7, 0.0)) + 0.022 * noise3(vec3(az * 41.0, 5.1, 0.0));
  float up = d.y / max(length(d.xz), 1e-4);
  float sky = mix(1.12, 0.72, smoothstep(0.0, 1.0, d.y));
  return mix(0.1, sky, smoothstep(ridge - 0.004, ridge + 0.004, up));
}

mat3 frame(vec3 n) {
  float s = n.z >= 0.0 ? 1.0 : -1.0, a = -1.0 / (s + n.z), b = n.x * n.y * a;
  return mat3(vec3(1.0 + s * n.x * n.x * a, s * b, -s * n.x), vec3(b, s + n.y * n.y * a, -n.y), n);
}
vec3 cosine(vec3 n) {
  vec2 r = rnd2();
  float q = sqrt(r.x), a = 2.0 * PI * r.y;
  return normalize(frame(n) * vec3(q * cos(a), q * sin(a), sqrt(max(0.0, 1.0 - r.x))));
}
vec3 inBall() {
  vec3 r = rnd4().xyz;
  float a = 2.0 * PI * r.x, c = 1.0 - 2.0 * r.y, s = sqrt(max(0.0, 1.0 - c * c));
  return vec3(s * cos(a), s * sin(a), c) * pow(r.z, 1.0 / 3.0);
}

/* Two candidates from every light group, one shadow ray for the winner. */
void lamplight(vec3 p, vec3 n, out vec3 dir, out float dist, out float weight, out int group) {
  float total = 0.0;
  weight = 0.0; group = -1; dir = n; dist = 0.0;
  for (int g = 0; g < 4; g++) {
    ivec2 range = uRanges[g];
    for (int k = 0; k < 3; k++) {
      vec4 r = rnd4();
      int at = (range.x + min(int(r.x * float(range.y)), range.y - 1)) * 4;
      vec4 l0 = fetch(uLamps, at), l1 = fetch(uLamps, at + 1), l2 = fetch(uLamps, at + 2);
      vec3 q, ln; float areaOf;
      if (l0.w < 0.5) {
        q = l0.xyz + l1.xyz * (r.y * 2.0 - 1.0) + l2.xyz * (r.z * 2.0 - 1.0);
        vec3 c = cross(l1.xyz, l2.xyz);
        areaOf = 4.0 * length(c);
        ln = normalize(c);
      } else {
        float rad = l1.x;
        vec3 to = normalize(p - l0.xyz);
        float cz = r.y, sz = sqrt(1.0 - cz * cz), a = 2.0 * PI * r.z;
        ln = frame(to) * vec3(sz * cos(a), sz * sin(a), cz);
        q = l0.xyz + ln * rad;
        areaOf = 2.0 * PI * rad * rad;
      }
      vec3 v = q - p;
      float d2 = max(dot(v, v), 0.01), d1 = sqrt(d2);
      vec3 w = v / d1;
      float value = l1.w * max(dot(n, w), 0.0) * max(-dot(ln, w), 0.0) / d2;
      float share = value * areaOf * float(range.y) / 3.0;
      total += share;
      if (share > 0.0 && r.w * total < share) { dir = w; dist = d1; group = g; }
    }
  }
  weight = total;
}
`;

/** Someone looking at the house, and a flat picture of a single tree. */
const eyes = {
  card: `
uniform int uOnly;
uniform vec3 uCardAt, uCardRight, uCardDir;  // middle of the lower edge
uniform vec4 uCardBox;                       // corner in pixels, pixels per metre
void aim(vec2 px, out vec3 o, out vec3 d) {
  vec2 q = (px - uCardBox.xy) / uCardBox.z;
  d = uCardDir;
  o = uCardAt + uCardRight * q.x + vec3(0.0, q.y, 0.0) - d * 40.0;
}
`,
};

const look = `void main() {
  vec3 L0 = vec3(0), L1 = vec3(0), L2 = vec3(0), L3 = vec3(0), L4 = vec3(0), L5 = vec3(0);
  vec4 albedoSum = vec4(0), normalSum = vec4(0);
  float cover = 0.0;
  uvec2 pixel = uvec2(gl_FragCoord.xy);

  for (int s = 0; s < uSamples; s++) {
    seed(pixel, uint(uSeed + s));
    // Tent filter, a little over one pixel wide
    vec4 j = rnd4();
    vec2 off = vec2(j.x + j.y - 1.0, j.z + j.w - 1.0) * 1.05;
    vec3 o, d;
    aim(gl_FragCoord.xy + off, o, d);
    only = uOnly;
    vec3 through = vec3(1.0);
    bool straight = true, mirror = true, noted = false, scattered = false;
    float glassSeen = 0.0;

    for (int bounce = 0; bounce < 12; bounce++) {
      Hit h;
      bool found = nearest(o, d, h);
      only = -1;
      float water = d.y < 0.0 ? -o.y / d.y : FAR;
      if (water > 1e-3 && water < h.t) {
        vec3 p = o + d * water;
        if (straight) {
          // Open water is drawn live on the site. The water under the deck belongs to the house.
          if (p.x < -21.4 || p.x > 20.4 || p.z > 8.1 || p.z < -16.0) break;
          straight = false;
          if (!noted) { cover += 1.0; noted = true; }
        }
        // The lake: a mirror at low angles, dark green looking down
        float f = schlick(-d.y, 0.02);
        if (rnd() < f) {
          vec3 n = normalize(vec3((rnd2() - 0.5) * 0.06, 1.0).xzy);
          d = reflect(d, n); d.y = abs(d.y) + 1e-4;
        } else { through *= vec3(0.018, 0.034, 0.036) / max(1.0 - f, 0.05); d = cosine(vec3(0, 1, 0)); mirror = false; scattered = true; }
        o = p + vec3(0, 1e-3, 0);
        continue;
      }
      if (!found) {
        if (!straight) {
          L4 += through * dome(d);
          if (mirror && !scattered) L5 += through * min(6.0, 60.0 * smoothstep(0.9975, 0.9995, dot(d, uSun)));
        }
        break;
      }

      vec3 p = o + d * h.t, n = h.n;
      if (dot(n, d) > 0.0) n = -n;
      vec4 m0 = fetch(uPaint, h.mat * 3), m1 = fetch(uPaint, h.mat * 3 + 1);
      int group = int(fetch(uPaint, h.mat * 3 + 2).x + 0.5);
      int kind = int(m0.w + 0.5);

      if (kind == 2) {  // thin glass, every pane set a hair off true
        glassSeen = 1.0;
        float sheet = floor((abs(n.z) > 0.5 ? p.x : p.z) / 1.533) + floor(p.y / 3.6) * 17.0;
        n = normalize(n + (vec3(hash1(sheet), hash1(sheet + 3.3), hash1(sheet + 7.7)) - 0.5) * 0.014);
        if (rnd() < pane(-dot(n, d))) { d = reflect(d, n); straight = false; if (!noted) { cover += 1.0; noted = true; } }
        o = p + d * 1e-3;
        continue;
      }
      if (straight && !noted) { cover += 1.0; }
      straight = false;

      if (kind == 1) {
        if (!noted) { albedoSum += vec4(1.0, 1.0, 1.0, length(p - uEye)); normalSum += vec4(n, glassSeen); }
        if (mirror) {
          vec3 e = through * (scattered ? min(m1.w, 1.5) : m1.w);
          if (group == 0) L0 += e; else if (group == 1) L1 += e; else if (group == 2) L2 += e; else L3 += e;
        }
        break;
      }

      vec3 colour = paint(m0.rgb, int(m1.x + 0.5), p, n);
      if (!noted) { albedoSum += vec4(colour, length(p - uEye)); normalSum += vec4(n, glassSeen); noted = true; }

      // Polished top coat
      if (m1.y > 0.0) {
        float f = schlick(-dot(n, d), 0.04) * m1.y;
        if (rnd() < f) {
          d = normalize(reflect(d, n) + inBall() * m1.z);
          if (dot(d, n) <= 0.0) break;
          o = p; mirror = true;
          continue;
        }
      }

      through *= colour;
      scattered = true;
      vec3 side = n;
      if (kind == 4 && rnd() < 0.35) side = -n;  // leaves let some light through

      // Lamps
      vec3 ld; float dist, w; int lg;
      vec3 start = p + side * 1e-3;
      lamplight(start, side, ld, dist, w, lg);
      if (lg >= 0) {
        float open = clearPath(start, ld, dist - 2e-3);
        if (open > 0.0) {
          vec3 e = through * min(w * open / PI, bounce < 1 ? 16.0 : 4.0);
          if (lg == 0) L0 += e; else if (lg == 1) L1 += e; else if (lg == 2) L2 += e; else L3 += e;
        }
      }
      // Sun, softened by haze
      vec3 sd = normalize(uSun + inBall() * 0.035);
      float sc = dot(sd, side);
      if (sc > 0.0) L5 += through * sc * clearPath(start, sd, FAR);

      // Carry on in a random direction
      d = cosine(side);
      o = start;
      mirror = false;
      if (bounce > 2) {
        float keep = clamp(max(through.r, max(through.g, through.b)) * 1.6, 0.08, 0.96);
        if (rnd() > keep) break;
        through /= keep;
      }
    }
  }

  oBronze = vec4(L0, cover);
  oSilver = vec4(L1, 0.0);
  oGold = vec4(L2, 0.0);
  oPath = vec4(L3, 0.0);
  oSky = vec4(L4, 0.0);
  oSun = vec4(L5, 0.0);
  oAlbedo = albedoSum;
  oNormal = normalSum;
}`;

/** Light arriving at every texel of the light map, for a white surface. */
const surface = `
uniform sampler2D uTexels;   // face, s, t
uniform sampler2D uFaces;    // width, height, shape, side
uniform sampler2D uForward;  // three rows per shape, then its type and taper

bool buried(vec3 p) {
  int i = 0;
  while (i < uNodeCount) {
    vec4 lo = fetch(uNodes, i * 2), hi = fetch(uNodes, i * 2 + 1);
    if (all(greaterThanEqual(p, lo.xyz)) && all(lessThanEqual(p, hi.xyz))) {
      if (hi.w >= 0.0) {
        int code = int(hi.w + 0.5), first = code >> 3, count = code & 7;
        for (int k = 0; k < count; k++) {
          int at = (first + k) * 4;
          vec4 r0 = fetch(uShapes, at), r1 = fetch(uShapes, at + 1), r2 = fetch(uShapes, at + 2), m = fetch(uShapes, at + 3);
          int kind = int(fetch(uPaint, int(m.y + 0.5) * 3).w + 0.5);
          if (kind == 2 || kind == 4) continue;
          vec3 q = vec3(dot(r0.xyz, p) + r0.w, dot(r1.xyz, p) + r1.w, dot(r2.xyz, p) + r2.w);
          int type = int(m.x + 0.5);
          if (type == 0 && max(abs(q.x), max(abs(q.y), abs(q.z))) < 1.0) return true;
          if (type == 1 && dot(q, q) < 1.0) return true;
          if (type == 2 && abs(q.y) < 1.0 && length(q.xz) < mix(1.0, m.z, q.y * 0.5 + 0.5)) return true;
        }
      }
      i++;
    } else i = int(lo.w + 0.5);
  }
  return false;
}

void main() {
  vec3 L[6];
  for (int i = 0; i < 6; i++) L[i] = vec3(0.0);
  float valid = 0.0;
  vec4 texel = texelFetch(uTexels, ivec2(gl_FragCoord.xy), 0);
  if (texel.w < 0.5) { oBronze = oSilver = oGold = oPath = oSky = oSun = oAlbedo = oNormal = vec4(0.0); return; }
  vec4 face = fetch(uFaces, int(texel.x + 0.5));
  int shape = int(face.z + 0.5) * 4, side6 = int(face.w + 0.5);
  vec4 f0 = fetch(uForward, shape), f1 = fetch(uForward, shape + 1), f2 = fetch(uForward, shape + 2), kindOf = fetch(uForward, shape + 3);
  vec3 cx = vec3(f0.x, f1.x, f2.x), cy = vec3(f0.y, f1.y, f2.y), cz = vec3(f0.z, f1.z, f2.z), centre = vec3(f0.w, f1.w, f2.w);
  vec3 size = vec3(length(cx), length(cy), length(cz));
  int type = int(kindOf.x + 0.5);

  for (int s = 0; s < uSamples; s++) {
    seed(uvec2(gl_FragCoord.xy), uint(uSeed + s));
    vec2 st = texel.yz + (rnd2() - 0.5) / max(face.xy - 1.0, vec2(1.0));
    vec3 q, n;
    if (type == 0) {
      int axis = side6 >> 1;
      float way = (side6 & 1) == 0 ? 1.0 : -1.0;
      vec2 span = axis == 0 ? size.zy : axis == 1 ? size.xz : size.xy;
      // Stay a finger's width away from the edge, where the next wall begins
      vec2 inset = min(vec2(0.012) / span, vec2(0.3));
      vec2 e = clamp(st, inset, 1.0 - inset) * 2.0 - 1.0;
      if (axis == 0) { q = vec3(way, e.y, e.x); n = cx / size.x * way; }
      else if (axis == 1) { q = vec3(e.x, way, e.y); n = cy / size.y * way; }
      else { q = vec3(e, way); n = cz / size.z * way; }
    } else if (type == 1) {
      float a = st.x * 2.0 * PI, el = (clamp(st.y, 0.02, 0.98) - 0.5) * PI;
      q = vec3(cos(el) * cos(a), sin(el), cos(el) * sin(a));
      n = normalize(cx * q.x / (size.x * size.x) + cy * q.y / (size.y * size.y) + cz * q.z / (size.z * size.z));
    } else {
      float a = st.x * 2.0 * PI, y = clamp(st.y, 0.01, 0.99);
      float r = mix(1.0, kindOf.y, y);
      q = vec3(cos(a) * r, y * 2.0 - 1.0, sin(a) * r);
      n = normalize(cx * cos(a) / (size.x * size.x) + cz * sin(a) / (size.z * size.z));
    }
    vec3 p = centre + cx * q.x + cy * q.y + cz * q.z;
    if (buried(p + n * 3e-3)) continue;
    valid += 1.0;

    vec3 through = vec3(1.0), o = p + n * 2e-3, d;
    for (int bounce = 0; bounce < 10; bounce++) {
      // Lamps and sun, then on in a random direction
      vec3 ld; float dist, w; int lg;
      lamplight(o, n, ld, dist, w, lg);
      if (lg >= 0) {
        float open = clearPath(o, ld, dist - 2e-3);
        if (open > 0.0) L[lg] += through * min(w * open / PI, bounce < 1 ? 30.0 : 4.0);
      }
      vec3 sd = normalize(uSun + inBall() * 0.035);
      float sc = dot(sd, n);
      if (sc > 0.0) L[5] += through * sc * clearPath(o, sd, FAR);
      d = cosine(n);
      if (bounce > 2) {
        float keep = clamp(max(through.r, max(through.g, through.b)) * 1.6, 0.08, 0.96);
        if (rnd() > keep) break;
        through /= keep;
      }

      // Follow the ray through glass and off polished things until it lands on something dull
      bool landed = false, over = false;
      for (int hop = 0; hop < 8 && !landed && !over; hop++) {
        Hit h;
        bool found = nearest(o, d, h);
        float water = d.y < 0.0 ? -o.y / d.y : FAR;
        if (water > 1e-3 && water < h.t) {
          vec3 at = o + d * water;
          float f = schlick(-d.y, 0.02);
          o = at + vec3(0, 1e-3, 0);
          if (rnd() < f) { d.y = -d.y; continue; }
          through *= vec3(0.018, 0.034, 0.036) / max(1.0 - f, 0.05);
          n = vec3(0, 1, 0); landed = true;
          break;
        }
        if (!found) { L[4] += through * dome(d); over = true; break; }
        vec3 at = o + d * h.t;
        vec3 m = dot(h.n, d) > 0.0 ? -h.n : h.n;
        vec4 m0 = fetch(uPaint, h.mat * 3), m1 = fetch(uPaint, h.mat * 3 + 1);
        int kind = int(m0.w + 0.5);
        if (kind == 2) {
          if (rnd() < pane(-dot(m, d))) d = reflect(d, m);
          o = at + d * 1e-3;
          continue;
        }
        if (kind == 1) { over = true; break; }
        if (m1.y > 0.0 && rnd() < schlick(-dot(m, d), 0.04) * m1.y) {
          d = normalize(reflect(d, m) + inBall() * m1.z);
          if (dot(d, m) <= 0.0) { over = true; break; }
          o = at + m * 1e-3;
          continue;
        }
        through *= paint(m0.rgb, int(m1.x + 0.5), at, m);
        n = kind == 4 && rnd() < 0.35 ? -m : m;
        o = at + n * 1e-3;
        landed = true;
      }
      if (over || !landed) break;
    }
  }

  oBronze = vec4(L[0], valid);
  oSilver = vec4(L[1], 0.0);
  oGold = vec4(L[2], 0.0);
  oPath = vec4(L[3], 0.0);
  oSky = vec4(L[4], 0.0);
  oSun = vec4(L[5], 0.0);
  oAlbedo = vec4(0.0);
  oNormal = vec4(0.0);
}`;

export const cardFragment = core + eyes.card + look;
export const surfaceFragment = core + surface;
