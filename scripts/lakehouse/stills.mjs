/**
 * Prints still images with the same code that draws the live house. Run
 * `npm run build` first: the labels in the picture use the font of the built site.
 *
 *   node scripts/lakehouse/stills.mjs                 all stills, into public/lakehouse, src/assets/house and src/assets/og
 *   node scripts/lakehouse/stills.mjs far gold        only the ones whose names start like this
 *   node scripts/lakehouse/stills.mjs --try <json>    trial prints, see below
 *
 * A trial is {"out":"dir","jobs":[{"name","view","look","w","h","dark","at"}]}. "view"
 * is "near", "far", "way" or "walk". "at" is the place on the way through the house
 * (see poses.ts) or along the jetty (see walk.ts).
 */
import { createHash } from "node:crypto";
import { createServer } from "node:http";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { chromium } from "@playwright/test";
import sharp from "sharp";
import ts from "typescript";
import { frames } from "../../src/components/world/frames.ts";

const root = resolve(import.meta.dirname, "../..");
const source = join(root, "src/components/world");
const pictures = join(root, "public/lakehouse");
const assets = join(root, "src/assets/house");
const at = process.argv.indexOf("--try");
const trial = at > 0 ? JSON.parse(await readFile(process.argv[at + 1], "utf8")) : null;
const only = trial ? [] : process.argv.slice(2);
const out = trial ? resolve(trial.out) : pictures;
await mkdir(out, { recursive: true });
await mkdir(assets, { recursive: true });

/** The opening and the far shore are whole frames, a little larger where phones have sharp screens. */
const views = [
  ["wide", 1],
  ["mid", 1.1],
  ["tall", 1.1],
].flatMap(([frame, scale]) =>
  ["night", "night-dark", "morning"].map((look) => ({
    name: `${frame}-${look}`,
    view: "near",
    look: look.replace("-dark", ""),
    dark: look.endsWith("-dark"),
    w: Math.round(frames[frame].width * scale),
    h: Math.round(frames[frame].height * scale),
  })),
);
const shores = ["dawn", "morning"].map((look) => ({ name: `far-${look}`, view: "far", look, w: frames.far.width, h: frames.far.height }));
/** The jetty from behind the visitor, without the dates: one picture serves every stop of the résumé. */
const jetty = [
  ["walk-wide", 1920, 1200],
  ["walk-tall", 990, 1650],
].flatMap(([name, w, h]) => ["night", "morning"].map((look) => ({ name: `${name}-${look}`, view: "walk", at: 4.2, look, w, h })));
/** One picture of every floor, for visitors who don't fly through the house. */
const rooms = [
  ["bronze", 2.22],
  ["silver", 3.3],
  ["gold", 4.3],
].flatMap(([floor, at]) => ["night", "morning"].map((look) => ({ name: `${floor}-${look}`, view: "way", at, look, w: 1600, h: 1000, room: true })));

/** The picture on share images. Cut off on the right and below, so the house makes room for the words that src/lib/og.tsx sets beside it. */
const share = { name: "share", view: "near", look: "night", w: 1320, h: 693 };

const jobs = (trial?.jobs ?? [...views, ...shores, ...jetty, ...rooms, share]).filter((job) => !only.length || only.some((name) => job.name.startsWith(name)));

const script = async (name) => {
  const code = await readFile(name === "medallion" ? join(root, "src/lib/medallion.ts") : join(source, `${name}.ts`), "utf8");
  const { outputText } = ts.transpileModule(code, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext },
  });
  return outputText.replace(/from "(?:\.|\.\.\/\.\.\/lib)\/([\w-]+)"/g, 'from "./$1.js"');
};

/** The @font-face rules of the built site, without the stand-in font. */
async function siteFont() {
  const dir = join(root, ".next/static/chunks");
  const files = (await readdir(dir).catch(() => [])).filter((file) => file.endsWith(".css"));
  for (const file of files) {
    const rules = (await readFile(join(dir, file), "utf8")).match(/@font-face\s*{[^}]*}/g) ?? [];
    const own = rules.filter((rule) => /font-family:\s*"?Special Gothic"?;/.test(rule));
    if (own.length) return own.join("").replace(/\.\.\/media\//g, "/media/");
  }
  throw new Error("No built site found. Run `npm run build` first, the labels need its font.");
}

const css = await siteFont();
const prints = new Map();
const server = createServer(async (request, response) => {
  const name = request.url.slice(1);
  if (request.method === "POST") {
    const parts = [];
    for await (const part of request) parts.push(part);
    prints.set(name, Buffer.concat(parts));
    response.end("ok");
  } else if (name.endsWith(".js")) {
    response.setHeader("content-type", "text/javascript");
    response.end(await script(name.slice(0, -3)));
  } else if (name === "house.json") response.end(await readFile(join(source, name)));
  else if (name.startsWith("media/")) response.end(await readFile(join(root, ".next/static", name)));
  else if (/^[\w-]+\.(avif|bin)$/.test(name)) response.end(await readFile(join(pictures, name)));
  else {
    response.setHeader("content-type", "text/html");
    response.end(`<!doctype html><title>stills</title><style>${css}</style>`);
  }
});
await new Promise((done) => server.listen(0, "127.0.0.1", done));

const browser = await chromium.launch({
  args: [`--use-angle=${process.env.ANGLE ?? "d3d11"}`, "--enable-gpu", "--ignore-gpu-blocklist"],
});
const page = await browser.newPage();
page.on("console", (message) => console.warn(message.text()));
page.on("pageerror", (error) => console.error(error));
await page.goto(`http://127.0.0.1:${server.address().port}/`);
const problem = await page.evaluate(async (list) => {
  try {
    const [{ World }, { drawWords }, { frameFor }, { frames }, { nightWatch, shoreScene, voyageScene, walkScene }, { Walker }] = await Promise.all(
      ["world", "words", "poses", "frames", "scenes", "walk"].map((name) => import(`/${name}.js`)),
    );
    const bitmap = async (name) => createImageBitmap(await (await fetch(`/${name}`)).blob(), { colorSpaceConversion: "none" });
    await Promise.all([document.fonts.load('500 40px "Special Gothic"'), document.fonts.load('500 40px "Special Gothic"', "₹")]);
    const parts = {
      house: await (await fetch("/house.json")).json(),
      shapes: await (await fetch("/house.bin")).arrayBuffer(),
      light: await bitmap("light.avif"),
      trees: await bitmap("trees.avif"),
      size: 0,
      words: drawWords('"Special Gothic", sans-serif', "Gaurav Tiwari", []),
    };
    const canvas = document.createElement("canvas");
    const world = new World(canvas, parts, { look: list[0].look, keep: true });
    let place = 0.5;
    const still = { rushing: () => false, focus: () => null, onLeap: () => {} };
    const scenes = {
      near: () => voyageScene({ ...still, read: () => 0.5 }),
      far: () => shoreScene,
      way: () => voyageScene({ ...still, read: () => place }),
      walk: () => walkScene(new Walker(8), () => place, () => {}),
      lost: () => nightWatch,
    };
    for (const { name, view, look, dark, w, h, at = 0.5 } of list) {
      place = at;
      world.setLook(look, 0);
      world.power = dark ? 0 : 1;
      world.resize(w, h, 1);
      // Whole frames are measured by themselves, so CSS can lay them over the live view
      const frame = view === "far" ? frames.far : (["wide", "mid", "tall"].map((id) => frames[id]).find((one) => name.startsWith(one.id)) ?? frameFor(w, h));
      scenes[view]().update(world, { width: w, height: h, opening: h, fold: h, frame, step: 0, lean: [0, 0] });
      world.draw(0);
      const error = world.gl.getError();
      if (error) console.warn(`${name}: WebGL error ${error}`);
      const blob = await new Promise((done) => canvas.toBlob(done, "image/png"));
      await fetch(`/${name}`, { method: "POST", body: blob });
    }
    return "";
  } catch (error) {
    return String(error?.stack ?? error);
  }
}, jobs);
await browser.close();
server.close();
if (problem) {
  console.error(problem);
  process.exit(1);
}

const kb = (file) => `${Math.round(file.size / 1024)} KB`;
await Promise.all(
  jobs.map(async ({ name, room }) => {
    const print = prints.get(name);
    if (trial) return writeFile(join(out, `${name}.png`), print);
    if (name === share.name) {
      const card = sharp(print).extract({ left: 0, top: 0, width: 1200, height: 630 }).jpeg({ quality: 84, mozjpeg: true });
      return console.warn(`${name.padEnd(18)} ${kb(await card.toFile(join(root, "src/assets/og/lakehouse.jpg")))} jpeg`);
    }
    // next/image makes the sizes of the rooms, so they get by with one good original
    if (room) return console.warn(`${name.padEnd(18)} ${kb(await sharp(print).webp({ quality: 88, effort: 5 }).toFile(join(assets, `${name}.webp`)))} webp`);
    const [avif, webp] = await Promise.all([
      sharp(print).avif({ quality: 60, effort: 6 }).toFile(join(out, `${name}.avif`)),
      sharp(print).webp({ quality: 78, effort: 5 }).toFile(join(out, `${name}.webp`)),
    ]);
    console.warn(`${name.padEnd(18)} ${kb(avif)} avif, ${kb(webp)} webp`);
  }),
);

if (!trial) {
  // Browsers keep these pictures for a month, so their address says which print it is
  const print = createHash("sha256");
  for (const file of (await readdir(out)).filter((name) => name.endsWith(".webp")).sort()) print.update(await readFile(join(out, file)));
  await writeFile(join(source, "stills.json"), `${JSON.stringify({ version: print.digest("hex").slice(0, 8) })}\n`);
}
console.warn(`Printed ${jobs.length} stills to ${out}`);
