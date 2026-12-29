/**
 * Writes public/tech-icons.svg, one <symbol> per icon named in data/skills.ts.
 * A sprite keeps about 40 brand paths out of the HTML and the JavaScript.
 * Run it after adding a skill: npm run icons
 */
import { readFileSync, writeFileSync } from "node:fs";
import * as icons from "simple-icons";

const source = readFileSync(new URL("../src/data/skills.ts", import.meta.url), "utf8");
const wanted = [...new Set([...source.matchAll(/icon: "([^"]+)"/g)].map((match) => match[1]))].sort();
const bySlug = new Map(Object.values(icons).map((icon) => [icon.slug, icon]));

const missing = wanted.filter((slug) => !bySlug.has(slug));
if (missing.length) {
  console.error(`simple-icons has no logo for: ${missing.join(", ")}`);
  process.exit(1);
}

const symbols = wanted.map((slug) => `<symbol id="${slug}" viewBox="0 0 24 24"><path d="${bySlug.get(slug).path}"/></symbol>`);
writeFileSync(
  new URL("../public/tech-icons.svg", import.meta.url),
  `<svg xmlns="http://www.w3.org/2000/svg">${symbols.join("")}</svg>\n`,
);
console.warn(`Wrote ${wanted.length} icons to public/tech-icons.svg`);
