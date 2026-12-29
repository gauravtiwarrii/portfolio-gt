import { floors, type Frame, frames } from "./frames";
import { version } from "./stills.json";

const picture = (name: string) =>
  `image-set(${["avif", "webp"].map((type) => `url("/lakehouse/${name}.${type}?v=${version}") type("image/${type}")`).join()})`;

const numbers = ({ width, height, ppm, houseX, waterY, x, y }: Frame) =>
  `--fw:${width};--fh:${height};--ppm:${ppm};--hx:${houseX};--wy:${waterY};--px:${x};--py:${y};`;

const near = ({ id, media }: Frame) => {
  const rule = `.lake[data-view=near]{${numbers(frames[id])}--day:${picture(`${id}-morning`)};--night:${picture(`${id}-night`)};--unlit:${picture(`${id}-night-dark`)}}`;
  // The middle frame is the default, so no window shape falls between two rules.
  return id === "mid" ? rule : `@media ${media}{${rule}}`;
};

/** Stands in for the walk along the jetty while the live one starts, or where it can't. Named only then, so nobody loads it for nothing. */
const jetty = (id: string, width: number, height: number, x: number, y: number) =>
  `.lake[data-view=walk]{--fw:${width};--fh:${height};--px:${x};--py:${y}}.lake[data-view=walk]:is([data-still],[data-wait]){--day:${picture(`${id}-morning`)};--night:${picture(`${id}-night`)}}`;

/** The frames as CSS, so stills, canvas and hover areas all read the same numbers. */
export const frameCss = [
  near(frames.mid),
  near(frames.wide),
  near(frames.tall),
  `.lake[data-view=far]{${numbers(frames.far)}--day:${picture("far-morning")};--night:${picture("far-dawn")};--unlit:${picture("far-dawn")}}`,
  jetty("walk-wide", 1920, 1200, 0.37, 0.5),
  `@media (max-aspect-ratio:13/10){${jetty("walk-tall", 900, 1500, 0.5, 0.62)}}`,
  ...Object.entries(floors).map(
    ([id, floor]) => `.lake [data-floor=${id}]{--x0:${floor.x0};--x1:${floor.x1};--y0:${floor.y0};--y1:${floor.y1}}`,
  ),
].join("");
