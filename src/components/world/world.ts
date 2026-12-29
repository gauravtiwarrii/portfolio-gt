import { BALL, BOX, layOutLight, LIGHT_WIDTH, placeShape, readShapes, type Scale, type Shape, TUBE } from "./geometry";
import { blend, type Look, type LookId, looks } from "./looks";
import { hills, waves } from "./nature";
import { type Person, pose as bend } from "./people";
import { axes } from "./poses";
import {
  cardFragment,
  cardVertex,
  developFragment,
  DROPS,
  glassFragment,
  MATERIALS,
  personFragment,
  personVertex,
  recordFragment,
  RECORDS,
  recordVertex,
  RINGS,
  rippleFragment,
  screenVertex,
  shapeFragment,
  shapeVertex,
  shrinkFragment,
  signFragment,
  signVertex,
  skyFragment,
  spreadFragment,
  TAGS,
  unpackFragment,
  waterFragment,
  waterVertex,
} from "./shaders";
import { dateFoot, LAMP_GAP, PATH_LAMPS } from "./walk";
import type { Words } from "./words";

/** Written by scripts/lakehouse/pack.mjs. Describes house.bin and the two sheets of baked light. */
export interface House {
  scale: Scale;
  light: { strength: readonly number[]; chroma: readonly (readonly number[])[]; sizes: readonly LightSize[] };
  trees: {
    width: number;
    height: number;
    strength: readonly number[];
    list: readonly { kind: string; at: readonly number[]; right: readonly number[]; size: readonly number[]; rect: readonly number[] }[];
  };
  materials: readonly Material[];
}

export interface LightSize {
  height: number;
  /** Share of the baked detail that is left. */
  detail: number;
}

interface Material {
  name: string;
  density: number;
  albedo: readonly number[];
  /** 0 solid, 1 lamp, 2 glass, 4 leaves. */
  kind: number;
  pattern: number;
  coat: number;
  rough: number;
  emit: number;
  group: number;
}

export interface Parts {
  house: House;
  shapes: ArrayBuffer;
  light: ImageBitmap;
  trees: ImageBitmap;
  /** Which of `house.light.sizes` the light sheet is. */
  size: number;
  words: Words;
}

/** Where the camera stands and how it looks. Lengths on screen are canvas heights, so a pose fits any screen. */
export interface Pose {
  eye: readonly [number, number, number];
  /** Radians. 0 looks straight at the front of the house, positive turns right. */
  yaw: number;
  /** Radians. Positive looks up. */
  pitch: number;
  /** Focal length in canvas heights. */
  focal: number;
  /** Where the axis of the lens meets the canvas, from the top left, 0 to 1. */
  x: number;
  y: number;
  /** Eyes adapt: more outside, less in a bright room. */
  exposure?: number;
  /** 1 hides the view behind the colour of the page, for a cut. */
  shut?: number;
}

export type FloorId = "bronze" | "silver" | "gold";
export const floorIds: readonly FloorId[] = ["bronze", "silver", "gold"];

/** The stills are printed at this moment, and the live lake starts from it. */
export const START = 40;

const WAVE = 256;
/** The walkable top of each floor. Polished, so each one is a mirror when you stand on it. */
const TOPS = { bronze: 0.97, silver: 4.94, gold: 8.52 } as const;
/** The name on the roof: left end, foot, front and width in metres. */
const SIGN = [-6, 11.98, 4.9, 9.2];
/** Faces inside the floors, by material: 2 is the top of a shape, 3 the bottom. */
const INNER: Record<string, number> = { soffit: 2, ceiling: 2, deck: 3, floor: 3, slate: 3 };
const NONE = [0, 0, 0];

type Value = number | readonly number[] | Float32Array;
type Values = Record<string, Value>;

interface Program {
  program: WebGLProgram;
  use: (...values: Values[]) => void;
}

interface Target {
  frame: WebGLFramebuffer;
  texture: WebGLTexture;
  width: number;
  height: number;
}

interface Batch {
  vao: WebGLVertexArrayObject;
  /** Shape, steps around, steps up. */
  kind: readonly [number, number, number];
  vertices: number;
  count: number;
}

const times = (rgb: readonly number[], by: readonly number[] | number) =>
  rgb.map((value, i) => value * (typeof by === "number" ? by : by[i]!));

/** The live lake and the house on it. Plain WebGL 2, no library. */
export class World {
  readonly gl: WebGL2RenderingContext;
  /** Where the camera is. Set it before drawing. */
  pose: Pose = { eye: [0, 1.7, 60], yaw: 0, pitch: 0, focal: 1.5, x: 0.5, y: 0.5 };
  /** How bright each lamp along the path is, from the house to the shore. */
  readonly pathLamps = new Float32Array(PATH_LAMPS).fill(1);
  people: Person[] = [];
  /** Where the pointer is on the canvas, 0 to 1. */
  pointer: readonly [number, number] | null = null;

  private readonly house: House;
  private readonly programs: Record<"ripple" | "unpack" | "sky" | "shape" | "glass" | "card" | "water" | "person" | "sign" | "record" | "shrink" | "spread" | "develop", Program>;
  private readonly solid: Batch[] = [];
  private readonly glass: Batch;
  private readonly cards: { vao: WebGLVertexArrayObject; buffer: WebGLBuffer; count: number };
  private readonly empty: WebGLVertexArrayObject;
  private readonly fixed: Values;
  private readonly textures = new Set<WebGLTexture>();
  private readonly buffers: WebGLBuffer[] = [];
  private readonly ripple: Target;
  private readonly samples: number;
  private picture: Target | null = null;
  private mirror: Target | null = null;
  private halo: Target[] = [];
  private smooth: { frame: WebGLFramebuffer; store: WebGLRenderbuffer[] } | null = null;
  private depth: WebGLRenderbuffer | null = null;
  private unpacked: (() => void) | null;

  private from: Look;
  private to: Look;
  private mixing = 1;
  private pace = 1;
  private readonly level = { bronze: 1, silver: 1, gold: 1 };
  /** 0 when the house is dark, 1 when it is lit. */
  private power = 1;
  private focus: FloorId | null = null;
  private readonly drops = new Float32Array(DROPS * 4);
  private nextDrop = 0;
  private time = START;
  /** Where the camera stood when the trees were last put in order. */
  private sorted: [number, number] | null = null;

  constructor(canvas: HTMLCanvasElement, parts: Parts, options: { look: LookId; keep?: boolean; dark?: boolean }) {
    const gl = canvas.getContext("webgl2", {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: "high-performance",
      preserveDrawingBuffer: options.keep ?? false,
    });
    if (!gl) throw new Error("WebGL 2 is not available");
    if (!gl.getExtension("EXT_color_buffer_float") && !gl.getExtension("EXT_color_buffer_half_float")) throw new Error("No half float targets");
    this.gl = gl;
    this.house = parts.house;
    this.from = this.to = looks[options.look];
    if (options.dark) this.level.bronze = this.level.silver = this.level.gold = this.power = 0;

    this.programs = {
      sky: this.program(screenVertex, skyFragment),
      shape: this.program(shapeVertex, shapeFragment),
      water: this.program(waterVertex, waterFragment),
      glass: this.program(shapeVertex, glassFragment),
      card: this.program(cardVertex, cardFragment),
      person: this.program(personVertex, personFragment),
      sign: this.program(signVertex, signFragment),
      record: this.program(recordVertex, recordFragment),
      ripple: this.program(screenVertex, rippleFragment),
      unpack: this.program(screenVertex, unpackFragment),
      shrink: this.program(screenVertex, shrinkFragment),
      spread: this.program(screenVertex, spreadFragment),
      develop: this.program(screenVertex, developFragment),
    };
    this.empty = gl.createVertexArray()!;
    this.samples = (gl.getInternalformatParameter(gl.RENDERBUFFER, gl.RGBA16F, gl.SAMPLES) as Int32Array | null)?.find((n) => n <= 4) ?? 0;
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);

    const shapes = readShapes(parts.shapes, this.house.scale);
    const { materials, light, trees } = this.house;
    const size = light.sizes[parts.size]!;
    const { faces, height } = layOutLight(shapes, materials.map(({ density }) => density * size.detail));
    const table = new Uint16Array(1024 * Math.ceil(faces.length / 1024) * 4);
    faces.forEach(({ x, y, w, h }, i) => table.set([x, y, w, h], i * 4));
    this.texture(6, gl.NEAREST);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16UI, 1024, table.length / 4096, 0, gl.RGBA_INTEGER, gl.UNSIGNED_SHORT, table);

    const wide = Math.min(8192, gl.getParameter(gl.MAX_TEXTURE_SIZE) as number);
    this.texture(3, gl.LINEAR, gl.REPEAT);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, wide, 1, 0, gl.RGBA, gl.HALF_FLOAT, hills(wide));

    this.ripple = this.target(4, WAVE, WAVE, gl.RGBA8, { mips: true, wrap: gl.REPEAT });
    const sharp = gl.getExtension("EXT_texture_filter_anisotropic");
    if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 8);

    const lightA = this.target(0, LIGHT_WIDTH, height, gl.RGBA8);
    const lightB = this.target(1, LIGHT_WIDTH, height, gl.RGBA8);
    const leaves = this.target(2, trees.width, trees.height, gl.RGBA8, { mips: true });
    if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    // The sheets are taken apart on the graphics card, at the first frame
    const lightSheet = this.sheet(parts.light);
    const treeSheet = this.sheet(parts.trees);
    this.unpacked = () => {
      const tile = (n: number, rows: number) => (n < 2 * rows ? [(n % 2) / 2, Math.floor(n / 2) / rows, 1 / 2, 1 / rows] : [0, 0, 0, 0]);
      const unpack = (sheet: WebGLTexture, into: Target, first: number, rows: number, cover: number) => {
        this.bind(9, sheet);
        this.into(into);
        this.programs.unpack.use({ uSheet: 9, uTiles: [0, 1, 2, 3].flatMap((n) => tile(first + n, rows)), uCover: cover });
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      };
      gl.bindVertexArray(this.empty);
      gl.disable(gl.BLEND);
      gl.disable(gl.DEPTH_TEST);
      unpack(lightSheet, lightA, 0, 3, 0);
      unpack(lightSheet, lightB, 4, 3, 0);
      unpack(treeSheet, leaves, 0, 2, 1);
      this.bind(2, leaves.texture);
      gl.generateMipmap(gl.TEXTURE_2D);
      for (const sheet of [lightSheet, treeSheet]) this.forget(sheet);
      const { list, span } = waves();
      this.into(this.ripple);
      this.programs.ripple.use({ uWaves: list, uSpan: span });
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      this.bind(4, this.ripple.texture);
      gl.generateMipmap(gl.TEXTURE_2D);
      for (const { frame } of [lightA, lightB, leaves, this.ripple]) gl.deleteFramebuffer(frame);
    };

    // 10: words
    const { words } = parts;
    this.texture(10, gl.LINEAR_MIPMAP_LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, words.canvas);
    gl.generateMipmap(gl.TEXTURE_2D);
    if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 8);

    // Shapes, sorted by kind, each with the number of its first face in the light map
    const first: number[] = shapes.map(() => -1);
    faces.forEach(({ shape }, i) => {
      if (first[shape]! < 0) first[shape] = i;
    });
    // The last number is a seed for variety, or for a sheet of paper, which label is printed on it
    let sheets = 0;
    const seed = (shape: Shape, i: number) => (materials[shape.mat]!.name === "paper" ? sheets++ : (i * 0.61803) % 1);
    const rows = shapes.map((shape, i) => [...placeShape(shape), shape.mat, shape.taper, first[i]!, seed(shape, i)]);
    const batch = (type: number, around: number, up: number, pick: (shape: Shape) => boolean): Batch => {
      const chosen = rows.filter((_, i) => shapes[i]!.type === type && pick(shapes[i]!));
      const vertices = type === BOX ? 36 : around * up * 6;
      return { vao: this.instances(new Float32Array(chosen.flat()), [4, 4, 4, 4]).vao, kind: [type, around, up], vertices, count: chosen.length };
    };
    const kindOf = (shape: Shape) => materials[shape.mat]!.kind;
    this.solid.push(
      batch(BOX, 1, 1, (shape) => kindOf(shape) !== 2),
      batch(TUBE, 14, 3, () => true),
      batch(BALL, 20, 11, () => true),
    );
    this.glass = batch(BOX, 1, 1, (shape) => kindOf(shape) === 2);
    this.cards = { ...this.instances(new Float32Array(trees.list.length * 12), [4, 4, 4], true), count: trees.list.length };

    const filled = Array.from({ length: MATERIALS }, (_, i) => materials[i]);
    this.fixed = {
      uLightA: 0, uLightB: 1, uTrees: 2, uHills: 3, uRipple: 4, uMirror: 5, uFaces: 6, uWords: 10,
      uTags: Array.from({ length: TAGS }, (_, i) => words.labels[i] ?? [0, 0, 0, 0]).flat(),
      uLightSize: [LIGHT_WIDTH, height],
      uStrengthA: light.strength.slice(0, 4),
      uStrengthB: light.strength.slice(4, 6),
      uTreeStrength: trees.strength.slice(0, 3),
      uPaint: filled.flatMap((m) => (m ? [...m.albedo, m.pattern] : [0, 0, 0, 0])),
      // A bare lamp is far brighter than any screen. This much is enough to glow.
      uFinish: filled.flatMap((m) => (m ? [m.coat, m.rough, m.kind, Math.min(m.emit, 5 + m.emit * 0.12)] : [0, 0, 0, 0])),
      uGroup: filled.map((m) => (m?.kind === 0 ? (INNER[m.name] ?? 0) : (m?.group ?? 0))),
      uRoom: NONE,
      uTile: words.sign,
      uDateTile: words.dates.tile,
      uDates: [dateFoot(words.dates.count), LAMP_GAP, words.dates.columns, words.dates.count],
      uSign: SIGN,
      uBars: words.bars.at,
      uTops: words.bars.heights,
    };
  }

  private bind(unit: number, texture: WebGLTexture | null) {
    this.gl.activeTexture(this.gl.TEXTURE0 + unit);
    this.gl.bindTexture(this.gl.TEXTURE_2D, texture);
  }

  private texture(unit: number, filter: number, wrap: number = this.gl.CLAMP_TO_EDGE): WebGLTexture {
    const { gl } = this;
    const texture = gl.createTexture()!;
    this.textures.add(texture);
    this.bind(unit, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter === gl.NEAREST ? gl.NEAREST : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    return texture;
  }

  private forget(texture: WebGLTexture) {
    this.textures.delete(texture);
    this.gl.deleteTexture(texture);
  }

  private sheet(picture: ImageBitmap): WebGLTexture {
    const { gl } = this;
    const texture = this.texture(9, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, picture);
    return texture;
  }

  /** A texture that can be drawn into. */
  private target(unit: number, width: number, height: number, format: number, { mips = false, wrap = this.gl.CLAMP_TO_EDGE as number } = {}): Target {
    const { gl } = this;
    const texture = this.texture(unit, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR, wrap);
    gl.texStorage2D(gl.TEXTURE_2D, mips ? Math.floor(Math.log2(Math.max(width, height))) + 1 : 1, format, width, height);
    const frame = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error("Incomplete target");
    return { frame, texture, width, height };
  }

  private into({ frame, width, height }: Target) {
    this.gl.bindFramebuffer(this.gl.FRAMEBUFFER, frame);
    this.gl.viewport(0, 0, width, height);
  }

  /** One vertex array whose attributes all advance once per instance. */
  private instances(data: Float32Array, sizes: readonly number[], moving = false) {
    const { gl } = this;
    const vao = gl.createVertexArray()!;
    const buffer = gl.createBuffer()!;
    this.buffers.push(buffer);
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, moving ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW);
    const stride = sizes.reduce((sum, size) => sum + size, 0) * 4;
    let offset = 0;
    sizes.forEach((size, i) => {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, size, gl.FLOAT, false, stride, offset);
      gl.vertexAttribDivisor(i, 1);
      offset += size * 4;
    });
    gl.bindVertexArray(null);
    return { vao, buffer };
  }

  private program(vertex: string, fragment: string): Program {
    const { gl } = this;
    const program = gl.createProgram()!;
    for (const [type, source] of [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, fragment],
    ] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    // Asking about a program waits for the compiler, so it happens on first use
    let set: Record<string, (value: Value) => void> | null = null;
    const learn = () => {
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        const logs = (gl.getAttachedShaders(program) ?? []).map((shader) => gl.getShaderInfoLog(shader)).join("\n");
        throw new Error(gl.getProgramInfoLog(program) || logs || "Shader failed to link");
      }
      const found: Record<string, (value: Value) => void> = {};
      for (let i = 0; i < (gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS) as number); i++) {
        const { name, type } = gl.getActiveUniform(program, i)!;
        const at = gl.getUniformLocation(program, name)!;
        const many = (value: Value) => (typeof value === "number" ? [value] : (value as number[]));
        found[name.replace("[0]", "")] =
          type === gl.FLOAT ? (value) => gl.uniform1fv(at, many(value))
          : type === gl.FLOAT_VEC2 ? (value) => gl.uniform2fv(at, many(value))
          : type === gl.FLOAT_VEC3 ? (value) => gl.uniform3fv(at, many(value))
          : type === gl.FLOAT_VEC4 ? (value) => gl.uniform4fv(at, many(value))
          : type === gl.FLOAT_MAT4 ? (value) => gl.uniformMatrix4fv(at, false, many(value))
          : type === gl.INT_VEC3 ? (value) => gl.uniform3iv(at, many(value))
          : (value) => gl.uniform1iv(at, many(value));
      }
      set = found;
      return found;
    };
    return {
      program,
      use: (...values) => {
        const known = set ?? learn();
        gl.useProgram(program);
        for (const group of values) for (const name in group) known[name]?.(group[name]!);
      },
    };
  }

  /** True once the graphics driver has finished compiling, so the first frame doesn't stall the page. */
  get compiled(): boolean {
    const { gl } = this;
    const parallel = gl.getExtension("KHR_parallel_shader_compile");
    if (!parallel) return true;
    return Object.values(this.programs).every(({ program }) => gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR));
  }

  resize(width: number, height: number, ratio: number) {
    const { canvas } = this.gl;
    const w = Math.max(2, Math.round(width * ratio));
    const h = Math.max(2, Math.round(height * ratio));
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;
    if (this.picture?.width !== w || this.picture.height !== h) this.makeTargets(w, h);
  }

  private makeTargets(w: number, h: number) {
    const { gl, samples } = this;
    this.dropTargets();
    this.picture = this.target(7, w, h, gl.RGBA16F);
    const store = (format: number, count: number, width: number, height: number) => {
      const buffer = gl.createRenderbuffer()!;
      gl.bindRenderbuffer(gl.RENDERBUFFER, buffer);
      if (count) gl.renderbufferStorageMultisample(gl.RENDERBUFFER, count, format, width, height);
      else gl.renderbufferStorage(gl.RENDERBUFFER, format, width, height);
      return buffer;
    };
    if (samples) {
      const frame = gl.createFramebuffer()!;
      gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
      const colour = store(gl.RGBA16F, samples, w, h);
      const depth = store(gl.DEPTH_COMPONENT24, samples, w, h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, colour);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
      this.smooth = { frame, store: [colour, depth] };
    } else {
      this.smooth = { frame: this.picture.frame, store: [store(gl.DEPTH_COMPONENT24, 0, w, h)] };
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.picture.frame);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, this.smooth.store[0]!);
    }
    const [mw, mh] = [Math.ceil(w / 2), Math.ceil(h / 2)];
    this.mirror = this.target(5, mw, mh, gl.RGBA16F, { mips: true });
    this.depth = store(gl.DEPTH_COMPONENT24, 0, mw, mh);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, this.depth);
    let [hw, hh] = [mw, mh];
    while (this.halo.length < 6 && Math.min(hw, hh) > 8) {
      this.halo.push(this.target(8, hw, hh, gl.RGBA16F));
      hw = Math.ceil(hw / 2);
      hh = Math.ceil(hh / 2);
    }
  }

  private dropTargets() {
    const { gl } = this;
    for (const target of [this.picture, this.mirror, ...this.halo]) {
      if (!target) continue;
      this.forget(target.texture);
      gl.deleteFramebuffer(target.frame);
    }
    for (const buffer of [...(this.smooth?.store ?? []), this.depth]) gl.deleteRenderbuffer(buffer);
    if (this.smooth) gl.deleteFramebuffer(this.smooth.frame);
    this.picture = this.mirror = this.smooth = this.depth = null;
    this.halo = [];
  }

  /** Change the time of day over some seconds. `skip` starts part of the way there, 0 to 1. */
  setLook(look: LookId, seconds: number, skip = 0) {
    if (this.to === looks[look]) return;
    this.from = blend(this.from, this.to, ease(this.mixing));
    this.to = looks[look];
    this.mixing = seconds > 0 ? skip : 1;
    this.pace = seconds > 0 ? 1 / seconds : 1;
  }

  setFocus(floor: FloorId | null) {
    this.focus = floor;
  }

  /** The point of the world under a point of the canvas, 0 to 1, as a ray. */
  ray(x: number, y: number): [number, number, number] {
    const { canvas } = this.gl;
    const { focal, x: cx, y: cy } = this.pose;
    const { right, up, ahead } = axes(this.pose);
    const a = ((x - cx) * canvas.width) / (canvas.height * focal);
    const b = (cy - y) / focal;
    return [0, 1, 2].map((i) => ahead[i]! + right[i]! * a + up[i]! * b) as [number, number, number];
  }

  /** A ring on the water. Points on land and sky do nothing. */
  touch(x: number, y: number, strength: number) {
    const [dx, dy, dz] = this.ray(x, y);
    const { eye } = this.pose;
    if (dy > -0.004) return;
    const t = -eye[1] / dy;
    this.drop(eye[0] + dx * t, eye[2] + dz * t, strength);
  }

  drop(x: number, z: number, strength: number) {
    if (z < 8.2 && z > -7.4 && x > -21.5 && x < 20.5) return;
    this.drops.set([x, z, 0, strength], this.nextDrop * 4);
    this.nextDrop = (this.nextDrop + 1) % DROPS;
  }

  /** Draw one frame. `step` is the time since the last one, in seconds. */
  draw(step: number) {
    const { gl, picture, mirror, smooth, halo, programs } = this;
    if (!picture || !mirror || !smooth) return;
    this.time += step;
    this.unpacked?.();
    this.unpacked = null;

    if (this.mixing < 1) this.mixing = Math.min(1, this.mixing + step * this.pace);
    const look = blend(this.from, this.to, ease(this.mixing));
    // Floors ease towards their level: full, brighter in focus, dim when another one is
    for (const id of floorIds) {
      const aim = this.power * (this.focus === null ? 1 : this.focus === id ? 1.45 : 0.16);
      this.level[id] += (aim - this.level[id]) * (step > 0 ? 1 - Math.exp(-step * 7) : 1);
    }
    for (let i = 0; i < DROPS; i++) {
      this.drops[i * 4 + 2]! += step;
      if (this.drops[i * 4 + 2]! > 5) this.drops[i * 4 + 3] = 0;
    }

    const plane = mirrorAt(this.pose.eye);
    const inside = indoors(this.pose.eye);
    // Every few seconds one of the lights reaches the shaft and climbs it
    const beat = (this.time * 0.19) % 1;
    const climb = Math.min(1, beat / 0.62);
    const { chroma } = this.house.light;
    const weather: Values = {
      uTime: this.time,
      uFog: look.fog, uSkyTop: look.skyTop, uSkyLow: look.skyLow, uGlow: look.glow, uGlowAt: look.glowAt,
      uHill0: look.hills[0], uHill1: look.hills[1], uHill2: look.hills[2],
      uMist: look.mist, uStars: look.stars, uClouds: look.clouds, uDeep: look.deep,
      uBronze: times(times(look.bronze, this.level.bronze), chroma[0]!),
      uSilver: times(times(look.silver, this.level.silver), chroma[1]!),
      uGold: times(times(look.gold, this.level.gold), chroma[2]!),
      uPath: times(look.path, chroma[3]!),
      // Cool sky and a warm, low sun. Moonlight comes from the same side.
      uSky: times(times(look.day, [0.6, 0.67, 0.74]), chroma[4]!),
      uSun: times(times(look.day, [1.95, 1.66, 1.32]), chroma[5]!),
      uPulse: [1 + climb * climb * (3 - 2 * climb) * 13.4, Math.sin(Math.PI * climb) * 1.6],
      uPathLamps: this.pathLamps,
      uDrops: this.drops,
      uPlane: plane,
      uDrift: look.drift,
      uSignLight: this.power * dusk(look),
      // Visitors carry a small lantern through the rooms
      uLantern: times([0.4, 0.3, 0.19], inside),
      uPoint: this.pointer ? direction(this.ray(...this.pointer)) : NONE,
    };
    this.sortCards();

    // What the water, or the floor underfoot, reflects
    gl.enable(gl.CULL_FACE);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.frontFace(gl.CW);
    this.into(mirror);
    this.scenery(weather, this.lens(mirror, plane[0]));
    gl.frontFace(gl.CCW);
    this.bind(5, mirror.texture);
    gl.generateMipmap(gl.TEXTURE_2D);

    gl.bindFramebuffer(gl.FRAMEBUFFER, smooth.frame);
    gl.viewport(0, 0, picture.width, picture.height);
    this.scenery(weather, this.lens(picture, null));
    if (this.samples) {
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, smooth.frame);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, picture.frame);
      gl.blitFramebuffer(0, 0, picture.width, picture.height, 0, 0, picture.width, picture.height, gl.COLOR_BUFFER_BIT, gl.NEAREST);
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, smooth.frame);
      gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]);
    }

    // Glow: down through the sizes, then back up, each one adding to the next
    gl.disable(gl.CULL_FACE);
    gl.disable(gl.DEPTH_TEST);
    gl.bindVertexArray(this.empty);
    let source = picture;
    halo.forEach((target, i) => {
      this.bind(8, source.texture);
      this.into(target);
      programs.shrink.use({ uPicture: 8, uStep: [1 / source.width, 1 / source.height], uFirst: i ? 0 : 1 });
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      source = target;
    });
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    for (let i = halo.length - 1; i > 0; i--) {
      const small = halo[i]!;
      this.bind(8, small.texture);
      this.into(halo[i - 1]!);
      programs.spread.use({ uPicture: 8, uStep: [0.5 / small.width, 0.5 / small.height] });
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.disable(gl.BLEND);

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, gl.canvas.width, gl.canvas.height);
    this.bind(7, picture.texture);
    this.bind(8, halo[0]?.texture ?? null);
    programs.develop.use({ uPicture: 7, uHalo: 8, uStep: [1 / picture.width, 1 / picture.height], uExposure: look.exposure * (this.pose.exposure ?? 1) * (1 + (look.indoors - 1) * inside), uWhite: whiteAt(this.pose.eye, look), uShut: [...look.page, this.pose.shut ?? 0], uBloom: look.bloom * 0.045, uTime: this.time });
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  /** The camera as numbers for the shaders, or its reflection in a level mirror. */
  private lens({ width, height }: Target, mirror: number | null): Values {
    const { eye, focal, x, y } = this.pose;
    const { right, up, ahead } = axes(this.pose);
    const f = focal * height;
    const [cx, cy] = [x * width, (1 - y) * height];
    const near = eye[2] > 30 ? 2 : 0.12;
    const far = 9000;
    const [a, b] = [(far + near) / (far - near), (-2 * far * near) / (far - near)];
    const dot = (v: readonly number[]) => v[0]! * eye[0] + v[1]! * eye[1] + v[2]! * eye[2];
    const [r, u, d] = [-dot(right), -dot(up), -dot(ahead)];
    const row = (s: number, axis: readonly number[], offset: number, o: number) => [0, 1, 2].map((i) => s * axis[i]! + o * ahead[i]!).concat(s * offset + o * d);
    const rows = [
      row((2 * f) / width, right, r, (2 * cx) / width - 1),
      row((2 * f) / height, up, u, (2 * cy) / height - 1),
      [a * ahead[0]!, a * ahead[1]!, a * ahead[2]!, a * d + b],
      [...ahead, d],
    ];
    if (mirror !== null)
      for (const line of rows) {
        line[3]! += 2 * mirror * line[1]!;
        line[1]! *= -1;
      }
    return {
      uView: [0, 1, 2, 3].flatMap((column) => rows.map((line) => line[column]!)),
      uEye: mirror === null ? eye : [eye[0], 2 * mirror - eye[1], eye[2]],
      uRight: right, uUp: up, uAhead: ahead,
      uLens: [f, cx, cy, mirror === null ? 0 : 1],
      uCanvas: [width, height],
    };
  }

  private scenery(weather: Values, lens: Values) {
    const { gl, programs, fixed } = this;
    const mirrored = (lens.uLens as number[])[3] === 1;
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    // A texture can't be read while it is being drawn into
    this.bind(5, mirrored ? null : this.mirror!.texture);

    programs.shape.use(fixed, weather, lens);
    const y = this.pose.eye[1];
    const cut = (y > 4.5 && y < 4.92) || (y > 8.12 && y < 8.5);
    if (cut) gl.disable(gl.CULL_FACE);
    for (const batch of this.solid) {
      programs.shape.use({ uKind: batch.kind });
      gl.bindVertexArray(batch.vao);
      gl.drawArraysInstanced(gl.TRIANGLES, 0, batch.vertices, batch.count);
    }
    gl.bindVertexArray(this.empty);
    if (!mirrored) {
      gl.disable(gl.CULL_FACE);
      programs.water.use(fixed, weather, lens);
      gl.drawArrays(gl.TRIANGLES, 0, RINGS[0] * RINGS[1] * 6);
    }
    gl.disable(gl.CULL_FACE);
    programs.sky.use(fixed, weather, lens);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    programs.card.use(fixed, weather, lens);
    gl.bindVertexArray(this.cards.vao);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.cards.count);
    const draw = (person: Person) => {
      if (person.shown <= 0) return;
      const [x, y, z] = person.at;
      const inside = z < 5.2 && x > -15.5;
      programs.person.use(fixed, weather, lens, {
        uAt: [x, y, z, person.turn],
        uBody: bend(person, this.time),
        uLook: [person.shown, person.bag ? 1 : 0, 1 / (lens.uLens as number[])[0]!, inside ? 1 : 0],
      });
      gl.bindVertexArray(this.empty);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    for (const person of this.people) if (!person.bag) draw(person);
    programs.sign.use(fixed, weather, lens);
    gl.bindVertexArray(this.empty);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.blendFunc(gl.ONE, gl.ONE);
    programs.record.use(fixed, weather, lens);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, RECORDS.lake + RECORDS.bronze + RECORDS.silver + RECORDS.gold);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.enable(gl.CULL_FACE);
    programs.glass.use(fixed, weather, lens, { uKind: this.glass.kind });
    gl.bindVertexArray(this.glass.vao);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, this.glass.vertices, this.glass.count);
    // Whoever walks right in front of the camera comes last, before every light and pane behind them
    gl.disable(gl.CULL_FACE);
    for (const person of this.people) if (person.bag) draw(person);
    gl.enable(gl.CULL_FACE);
    gl.disable(gl.BLEND);
    gl.depthMask(true);
  }

  /** Flat pictures overlap, so the far ones go first. The order only changes when the camera has moved a little. */
  private sortCards() {
    const { gl } = this;
    const { list, width, height } = this.house.trees;
    const [ex, , ez] = this.pose.eye;
    if (this.sorted && Math.hypot(ex - this.sorted[0], ez - this.sorted[1]) < 0.4) return;
    this.sorted = [ex, ez];
    const far = (at: readonly number[]) => Math.hypot(at[0]! - ex, at[2]! - ez);
    const data = [...list]
      .sort((a, b) => far(b.at) - far(a.at))
      .flatMap(({ kind, at, right, size, rect }) => [
        ...at, size[0]!, size[1]!, right[0]!, right[1]!, kind === "tree" ? 0 : 1,
        rect[0]! / width, rect[1]! / height, rect[2]! / width, rect[3]! / height,
      ]);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.cards.buffer);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Float32Array(data));
  }

  /**
   * Hands the memory back. The context goes when the browser clears the canvas
   * away: ending it by hand makes Firefox print a warning.
   */
  dispose() {
    const { gl } = this;
    this.dropTargets();
    for (const texture of [...this.textures]) this.forget(texture);
    for (const buffer of this.buffers) gl.deleteBuffer(buffer);
    for (const { program } of Object.values(this.programs)) gl.deleteProgram(program);
    gl.canvas.width = gl.canvas.height = 1;
  }
}

const smooth = (low: number, high: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - low) / (high - low)));
  return t * t * (3 - 2 * t);
};

/** Which level surface mirrors the scene from here: the lake, or the floor underfoot. It fades where one takes over from the other. */
function mirrorAt([x, y, z]: Pose["eye"]): [number, number] {
  const top = y < TOPS.silver + 0.02 ? TOPS.bronze : y < TOPS.gold + 0.02 ? TOPS.silver : TOPS.gold;
  // How far the camera is past the point where the lake drops out of sight
  const front = top === TOPS.bronze ? 9.7 : 5;
  const depth = Math.min(front - z, x + 15.5, 17.4 - x, 11.7 - y);
  return depth > 0 ? [top, smooth(0, 1.2, depth)] : [0, smooth(0, 1.2, -depth)];
}

/** 1 inside the house, 0 outside, and something in between around the glass. */
const indoors = ([x, y, z]: Pose["eye"]) => smooth(6.5, 3.5, z) * smooth(-17, -14, x) * smooth(19, 16, x) * smooth(12, 11, y);

/** Nobody burns a sign in daylight. Then its letters are dark metal. */
const dusk = (look: Look) => smooth(0.7, 0.2, look.day[0]);

/** Eyes get used to coloured light. Inside a room, its lamps look closer to white and the night outside looks bluer. */
function whiteAt(eye: Pose["eye"], look: Look): number[] {
  const inside = indoors(eye);
  if (inside <= 0) return [1, 1, 1];
  const y = eye[1];
  const up = smooth(4.3, 5.1, y);
  const top = smooth(7.9, 8.7, y);
  const cast = [0, 1, 2].map((i) => look.bronze[i]! * (1 - up) + look.silver[i]! * (up - top) + look.gold[i]! * top + look.day[i]!);
  const grey = cast[0]! * 0.3 + cast[1]! * 0.55 + cast[2]! * 0.15;
  return cast.map((value) => (grey / value) ** (0.4 * inside));
}

function ease(t: number) {
  return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
}

function direction(v: readonly number[]) {
  return times(v, 1 / Math.hypot(...v));
}
