/**
 * Works out the light on every surface of the house, so a browser can walk
 * through it without tracing a single ray. Runs in headless Chromium on the
 * real graphics card, in small tiles, so the computer stays usable meanwhile.
 *
 *   node scripts/lakehouse/bake.mjs <out dir> [--samples 512] [--cards 256]
 *
 * scripts/lakehouse/pack.mjs turns the result into the files the site ships.
 */
import { createServer } from "node:http";
import { mkdir, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { chromium } from "@playwright/test";
import { BOX, layOutLight, LIGHT_WIDTH, placeShape, readShapes } from "../../src/components/world/geometry.ts";
import { packScene } from "./bvh.mjs";
import { buildScene } from "./scene.mjs";
import { cardFragment, surfaceFragment, vertex } from "./tracer.glsl.mjs";
import { camera, sun } from "./view.mjs";

const args = process.argv.slice(2);
const flag = (name, fallback) => {
  const at = args.indexOf(`--${name}`);
  return at < 0 ? fallback : Number(args[at + 1]);
};
const out = resolve(args[0] ?? "lakehouse-bake");
const samples = flag("samples", 512);
const cardSamples = flag("cards", 256);
await mkdir(out, { recursive: true });

const scene = buildScene();
const packed = packScene(scene);

/* ---- The house: everything solid that isn't a plant or a person ---- */

/** Texels per metre. Small things people get close to have more. */
const fine = {
  deck: 9, edge: 7, soffit: 7, floor: 11, ceiling: 7, wall: 11, concrete: 9, slat: 5, chair: 12, metal: 3, steel: 3,
  crateA: 14, crateB: 14, crateC: 14, crateD: 14, block: 9, blockDim: 9, gilt: 20, plinth: 14, rock: 2.5, earth: 1, paper: 8, slate: 11,
};
const density = scene.names.map((name) => fine[name] ?? 0);
const solid = scene.prims.filter((prim) => !prim.tag && scene.mats[prim.mat].kind !== 2);

const quaternion = ([[a, b, c], [d, e, f], [g, h, i]]) => {
  const trace = a + e + i;
  if (trace > 0) {
    const s = Math.sqrt(trace + 1) * 2;
    return [(h - f) / s, (c - g) / s, (d - b) / s, s / 4];
  }
  if (a > e && a > i) {
    const s = Math.sqrt(1 + a - e - i) * 2;
    return [s / 4, (b + d) / s, (c + g) / s, (h - f) / s];
  }
  if (e > i) {
    const s = Math.sqrt(1 + e - a - i) * 2;
    return [(b + d) / s, s / 4, (f + h) / s, (c - g) / s];
  }
  const s = Math.sqrt(1 + i - a - e) * 2;
  return [(c + g) / s, (f + h) / s, s / 4, (d - b) / s];
};

const range = (list) => list.reduce(([lo, hi], v) => [Math.min(lo, v), Math.max(hi, v)], [Infinity, -Infinity]);
const spans = [0, 1, 2].map((axis) => range(solid.map((prim) => prim.center[axis])));
const [least, most] = range(solid.flatMap((prim) => prim.half.map(Math.log)));
const scale = {
  origin: spans.map(([lo]) => lo),
  step: spans.map(([lo, hi]) => (hi - lo) / 65535),
  least,
  grow: (most - least) / 65535,
};
const file = new DataView(new ArrayBuffer(solid.length * 24));
solid.forEach(({ center, half, rot, type, mat, taper }, i) => {
  const at = i * 24;
  center.forEach((v, axis) => file.setUint16(at + axis * 2, Math.round((v - scale.origin[axis]) / scale.step[axis]), true));
  half.forEach((v, axis) => file.setUint16(at + 6 + axis * 2, Math.round((Math.log(v) - least) / scale.grow), true));
  quaternion(rot).forEach((v, n) => file.setInt16(at + 12 + n * 2, Math.round(v * 32767), true));
  file.setUint8(at + 20, type);
  file.setUint8(at + 21, mat);
  file.setUint8(at + 22, Math.round(taper * 100));
});

// From here on the script uses what the browser will read back, rounding and all.
const shapes = readShapes(file.buffer, scale);
const { faces, height } = layOutLight(shapes, density);

/* ---- Plants: one flat picture each, facing the way people look at them ---- */
const PPM = { tree: 17, plant: 52, reed: 40 };
const eye = [camera.x, 0, camera.plane + camera.distance];
const cards = packed.tags.slice(1).filter((tag) => tag !== "person").map((tag) => {
  const prims = scene.prims.filter((prim) => prim.tag === tag);
  const [lo, hi] = [0, 1, 2].map((axis) => range(prims.flatMap((prim) => [prim.min[axis], prim.max[axis]]))).reduce(([a, b], [x, y]) => [[...a, x], [...b, y]], [[], []]);
  const middle = [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2];
  const kind = tag.match(/[a-z]+/)[0];
  const away = kind === "tree" ? [middle[0] - eye[0], middle[2] - eye[2]] : [0, -1];
  const length = Math.hypot(...away);
  const dir = [away[0] / length, 0, away[1] / length];
  const right = [-dir[2], 0, dir[0]];
  const reach = kind === "tree" ? Math.max(...prims.map((prim) => Math.abs((prim.center[0] - middle[0]) * right[0] + (prim.center[2] - middle[2]) * right[2]))) + 0.3 : (hi[0] - lo[0]) / 2 + 0.05;
  const ppm = PPM[kind];
  return { tag, id: packed.tags.indexOf(tag), kind, at: middle, dir, right, width: reach * 2, height: hi[1] - lo[1] + 0.1, w: Math.ceil(reach * 2 * ppm), h: Math.ceil((hi[1] - lo[1] + 0.1) * ppm), ppm };
});
const CARD_WIDTH = 1024;
{
  let [x, y, shelf] = [0, 0, 0];
  for (const card of [...cards].sort((a, b) => b.h - a.h)) {
    if (x + card.w + 2 > CARD_WIDTH) [x, y, shelf] = [0, y + shelf, 0];
    shelf ||= card.h + 2;
    Object.assign(card, { x, y });
    x += card.w + 2;
  }
  cards.height = y + shelf;
}

/* ---- Textures for the shader ---- */
const sheet = (texels) => {
  const rows = Math.ceil(texels / 2048);
  return { width: 2048, height: rows, data: new Float32Array(2048 * rows * 4) };
};
const faceTable = sheet(faces.length);
faces.forEach((face, i) => faceTable.data.set([face.w, face.h, face.shape, face.side], i * 4));
const forward = sheet(shapes.length * 4);
shapes.forEach((shape, i) => forward.data.set([...placeShape(shape), shape.type, shape.taper, 0, 0], i * 16));
const texels = { width: LIGHT_WIDTH, height, data: new Float32Array(LIGHT_WIDTH * height * 4) };
let used = 0;
faces.forEach((face, i) => {
  for (let b = 0; b < face.h; b++)
    for (let a = 0; a < face.w; a++) {
      const s = face.w > 1 ? a / (face.w - 1) : 0.5;
      const t = face.h > 1 ? b / (face.h - 1) : 0.5;
      texels.data.set([i, s, t, 1], ((face.y + b) * LIGHT_WIDTH + face.x + a) * 4);
      used++;
    }
});
const boxes = shapes.filter((shape) => shape.type === BOX).length;
console.warn(`${shapes.length} shapes (${boxes} boxes), ${faces.length} faces, light map ${LIGHT_WIDTH}x${height}, ${Math.round((used / (LIGHT_WIDTH * height)) * 100)}% used`);
console.warn(`${cards.length} plants on ${CARD_WIDTH}x${cards.height}`);
if (args.includes("--dry")) process.exit();

const blobs = { nodes: packed.nodes, shapes: packed.shapes, paint: packed.paint, lamps: packed.lamps, texels, faces: faceTable, forward };
const server = createServer((request, response) => {
  const name = request.url.slice(1);
  if (request.method === "POST") {
    const parts = [];
    request.on("data", (part) => parts.push(part));
    request.on("end", async () => {
      await writeFile(join(out, `${name}.f32`), Buffer.concat(parts));
      response.end("ok");
    });
  } else if (blobs[name]) {
    response.setHeader("content-type", "application/octet-stream");
    response.end(Buffer.from(blobs[name].data.buffer));
  } else {
    response.setHeader("content-type", "text/html");
    response.end("<!doctype html><title>lakehouse</title>");
  }
});
await new Promise((done) => server.listen(0, "127.0.0.1", done));

const browser = await chromium.launch({
  headless: true,
  args: [`--use-angle=${process.env.ANGLE ?? "gl"}`, "--enable-gpu", "--ignore-gpu-blocklist", "--disable-gpu-watchdog"],
});
const page = await browser.newPage();
page.on("console", (message) => console.warn(message.text()));
page.on("pageerror", (error) => console.error(error));
await page.goto(`http://127.0.0.1:${server.address().port}/`);

const failed = await page.evaluate(
  async (c) => {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2", { antialias: false, powerPreference: "high-performance" });
    if (!gl) return "No WebGL2";
    if (!gl.getExtension("EXT_color_buffer_float") || !gl.getExtension("EXT_float_blend")) return "No float targets";
    const info = gl.getExtension("WEBGL_debug_renderer_info");
    console.warn(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
    const compile = (type, source) => {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
      return shader;
    };
    const maps = ["nodes", "shapes", "paint", "lamps", "texels", "faces", "forward"];
    for (const [unit, name] of maps.entries()) {
      const data = new Float32Array(await (await fetch(`/${name}`)).arrayBuffer());
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, ...c.sizes[name], 0, gl.RGBA, gl.FLOAT, data);
    }
    const wait = () => new Promise((next) => setTimeout(next, 0));
    const probe = new Float32Array(4);

    const trace = async (label, source, width, height, samples, regions) => {
      const program = gl.createProgram();
      gl.attachShader(program, compile(gl.VERTEX_SHADER, c.vertex));
      gl.attachShader(program, compile(gl.FRAGMENT_SHADER, source));
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
      gl.useProgram(program);
      const at = (name) => gl.getUniformLocation(program, name);
      maps.forEach((name, i) => gl.uniform1i(at(`u${name[0].toUpperCase()}${name.slice(1)}`), i));
      gl.uniform1i(at("uNodeCount"), c.nodeCount);
      gl.uniform2iv(at("uRanges"), c.ranges.flat());
      gl.uniform3fv(at("uSun"), c.sun);

      gl.activeTexture(gl.TEXTURE10);
      const target = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, target);
      const slots = [];
      for (let i = 0; i < 8; i++) {
        const texture = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, width, height);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, texture, 0);
        slots.push(gl.COLOR_ATTACHMENT0 + i);
      }
      gl.drawBuffers(slots);
      gl.viewport(0, 0, width, height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.enable(gl.SCISSOR_TEST);

      const size = 96;
      const tiles = [];
      for (const region of regions)
        for (let y = 0; y < region.h; y += size)
          for (let x = 0; x < region.w; x += size)
            tiles.push({ x: region.x + x, y: region.y + y, w: Math.min(size, region.w - x), h: Math.min(size, region.h - y), region, done: 0, batch: 1 });
      const start = performance.now();
      let last = start;
      let open = tiles.length;
      while (open) {
        open = 0;
        for (const tile of tiles) {
          if (tile.done >= samples) continue;
          const n = Math.min(tile.batch, samples - tile.done);
          gl.scissor(tile.x, tile.y, tile.w, tile.h);
          tile.region.set?.(at);
          if (tile.region.card) {
            const { card } = tile.region;
            gl.uniform1i(at("uOnly"), card.id);
            gl.uniform3fv(at("uCardAt"), card.at);
            gl.uniform3fv(at("uCardRight"), card.right);
            gl.uniform3fv(at("uCardDir"), card.dir);
            gl.uniform4f(at("uCardBox"), card.x + card.w / 2, card.y, card.ppm, 0);
          }
          gl.uniform1i(at("uSamples"), n);
          gl.uniform1i(at("uSeed"), tile.done + 1);
          const from = performance.now();
          gl.drawArrays(gl.TRIANGLES, 0, 3);
          gl.readBuffer(gl.COLOR_ATTACHMENT0);
          gl.readPixels(tile.x, tile.y, 1, 1, gl.RGBA, gl.FLOAT, probe); // waits for the card
          const took = performance.now() - from;
          tile.done += n;
          tile.batch = Math.max(1, Math.min(64, Math.round((n * 60) / Math.max(took, 1))));
          if (tile.done < samples) open++;
          if (performance.now() - last > 10000) {
            last = performance.now();
            const share = tiles.reduce((sum, t) => sum + t.done, 0) / (tiles.length * samples);
            console.warn(`${label} ${Math.round(share * 100)}% after ${Math.round((last - start) / 1000)} s`);
            await wait();
          }
        }
        await wait();
      }
      gl.disable(gl.SCISSOR_TEST);
      console.warn(`${label} done in ${((performance.now() - start) / 1000).toFixed(1)} s, error ${gl.getError()}`);
      const names = ["bronze", "silver", "gold", "path", "sky", "sun"];
      for (const [i, name] of names.entries()) {
        const pixels = new Float32Array(width * height * 4);
        gl.readBuffer(gl.COLOR_ATTACHMENT0 + i);
        gl.readPixels(0, 0, width, height, gl.RGBA, gl.FLOAT, pixels);
        for (let k = 0; k < pixels.length; k++) pixels[k] /= samples;
        await fetch(`/${label}-${name}`, { method: "POST", body: pixels.buffer });
      }
    };

    try {
      if (c.cardSamples) await trace("card", c.cardFragment, c.cardSize[0], c.cardSize[1], c.cardSamples, c.cards.map((card) => ({ x: card.x, y: card.y, w: card.w, h: card.h, card })));
      if (c.samples) await trace("light", c.surfaceFragment, c.lightSize[0], c.lightSize[1], c.samples, [{ x: 0, y: 0, w: c.lightSize[0], h: c.lightSize[1] }]);
    } catch (error) {
      return String(error);
    }
    return "";
  },
  {
    vertex,
    cardFragment,
    surfaceFragment,
    samples,
    cardSamples,
    cards,
    cardSize: [CARD_WIDTH, cards.height],
    lightSize: [LIGHT_WIDTH, height],
    nodeCount: packed.nodeCount,
    ranges: packed.ranges,
    sun,
    sizes: Object.fromEntries(Object.entries(blobs).map(([key, blob]) => [key, [blob.width, blob.height]])),
  },
);
await browser.close();
server.close();
if (failed) {
  console.error(failed);
  process.exit(1);
}
await writeFile(join(out, "house.bin"), Buffer.from(file.buffer));
await writeFile(
  join(out, "bake.json"),
  JSON.stringify({ samples, scale, density, light: { width: LIGHT_WIDTH, height }, cards: { width: CARD_WIDTH, height: cards.height, list: cards }, names: scene.names, mats: scene.mats }, null, 1),
);
console.warn(`Saved to ${out}`);
