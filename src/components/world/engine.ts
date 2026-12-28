import type { Power } from "./can-run";
import type { LookId } from "./looks";
import type { World } from "./world";

export interface Engine {
  world: World;
  canvas: HTMLCanvasElement;
  /** Share of the full resolution this machine keeps up with. Learned while drawing. */
  scale: number;
  /** The scale has gone up and down once, so it stays where it is unless things get slower. */
  settled: boolean;
}

const file = async (name: string, version: string) => {
  const response = await fetch(`/lakehouse/${name}?v=${version}`);
  if (!response.ok) throw new Error(`${name} didn't load`);
  return response;
};

const picture = async (name: string, version: string) =>
  createImageBitmap(await (await file(name, version)).blob(), { colorSpaceConversion: "none" });

/** The words in the scene use the font of the page, so it has to be here first. */
async function siteFont() {
  const family = getComputedStyle(document.body).fontFamily;
  await Promise.all([document.fonts.load(`500 40px ${family}`), document.fonts.load(`500 40px ${family}`, "₹")]).catch(() => undefined);
  return family;
}

/** What is written in the scene besides the sample orders: the name on the roof and the dates on the jetty. */
export interface Lettering {
  name: string;
  dates: readonly string[];
}

async function build(power: Power, look: LookId, { name, dates }: Lettering): Promise<Engine | null> {
  const small = power === "light";
  const [{ World }, { drawWords }, { default: house }] = await Promise.all([import("./world"), import("./words"), import("./house.json")]);
  const { version } = house;
  const [shapes, light, trees, family] = await Promise.all([
    file("house.bin", version).then((response) => response.arrayBuffer()),
    picture(small ? "light-small.avif" : "light.avif", version),
    picture("trees.avif", version),
    siteFont(),
  ]);
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    running = Promise.resolve(null);
    canvas.dispatchEvent(new Event("gone"));
  });
  const world = new World(canvas, { house, shapes, light, trees, size: small ? 1 : 0, words: drawWords(family, name, dates) }, { look });
  light.close();
  trees.close();
  // The driver compiles in the background. Drawing before it's done would freeze the page.
  for (let i = 0; i < 400 && !world.compiled; i++) await new Promise((done) => setTimeout(done, 25));
  return { world, canvas, scale: 1, settled: false };
}

let running: Promise<Engine | null> | null = null;

/**
 * There is one live world and one canvas, however many places show it. It is
 * built the first time a place asks, and moves from place to place after that.
 */
export function getEngine(power: Power, look: LookId, lettering: Lettering): Promise<Engine | null> {
  running ??= build(power, look, lettering).catch((error: unknown) => {
    // Leaving the page or losing the connection ends a download. The picture stays, which is fine.
    if (!(error instanceof TypeError)) console.warn("The live lake didn't start, so the picture stays.", error);
    running = null;
    return null;
  });
  return running;
}
