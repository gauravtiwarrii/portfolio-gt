/**
 * Asks every outside address in the content whether it still answers, drafts
 * included. Exits with an error if one is gone: npm run links
 */
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const FOLDERS = ["src/data", "src/content", "content/blogs"];
/** These answer browsers but turn scripts away, so a refusal proves nothing. */
const SHY = /(^|\.)linkedin\.com$/;

const found = new Map();
for (const folder of FOLDERS) {
  for (const name of readdirSync(`${root}/${folder}`, { recursive: true })) {
    if (!/\.(tsx?|mdx?)$/.test(name)) continue;
    const text = readFileSync(`${root}/${folder}/${name}`, "utf8");
    for (const [match] of text.matchAll(/https?:\/\/[^\s"'`<>)\\\]]+/g)) {
      const address = match.replace(/[.,;:]+$/, "");
      const { hostname } = new URL(address);
      if (/^localhost$|(^|\.)example\.(com|org)$/.test(hostname)) continue;
      found.set(address, [...(found.get(address) ?? []), `${folder}/${name}`]);
    }
  }
}

async function check(address) {
  for (const method of ["HEAD", "GET"]) {
    try {
      const response = await fetch(address, {
        method,
        headers: { "User-Agent": "Mozilla/5.0 (compatible; link-check)" },
        signal: AbortSignal.timeout(20_000),
      });
      void response.body?.cancel();
      if (response.ok) return { ok: true, status: response.status };
      // Some servers refuse HEAD, so only a failed GET counts.
      if (method === "GET") return { ok: false, status: response.status };
    } catch (error) {
      if (method === "GET") return { ok: false, status: error.cause?.code ?? error.name };
    }
  }
}

const queue = [...found.keys()].sort();
const broken = [];
const unsure = [];
await Promise.all(
  Array.from({ length: 8 }, async () => {
    for (let address = queue.shift(); address; address = queue.shift()) {
      const { ok, status } = await check(address);
      if (ok) continue;
      (SHY.test(new URL(address).hostname) ? unsure : broken).push(`${status}  ${address}\n     in ${found.get(address).join(", ")}`);
    }
  }),
);

console.warn(`Checked ${found.size} addresses.`);
if (unsure.length) console.warn(`\nCan't be checked by a script, open these yourself:\n${unsure.join("\n")}`);
if (broken.length) console.error(`\nNot answering:\n${broken.join("\n")}`);
process.exit(broken.length ? 1 : 0);
