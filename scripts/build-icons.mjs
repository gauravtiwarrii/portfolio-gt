/**
 * Draws every app icon from the GT monogram: favicon.ico, icon.svg, the Apple
 * touch icon and the manifest PNGs. Run it if the logo changes: npm run brand
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = fileURLToPath(new URL("..", import.meta.url));
const MARK = "M28 6H4.5v20H15V16h-5M21.5 6v21.5";

/** The mark on a dark tile. `inset` shrinks it for maskable icons. */
const tile = ({ radius = 0, inset = 0.2, weight = 3 }) => {
  const scale = (1 - inset * 2) * (64 / 32);
  const offset = (64 - 32 * scale) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64"><rect width="64" height="64" rx="${radius}" fill="#080e15"/><path transform="translate(${offset} ${offset}) scale(${scale})" d="${MARK}" fill="none" stroke="#ffcf9c" stroke-width="${weight}"/></svg>`;
};

/** At 16 pixels a scaled drawing turns to blur, so this size is placed by hand. */
const pixels = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="16" height="16"><rect width="16" height="16" rx="3.5" fill="#080e15"/><path shape-rendering="crispEdges" fill="#ffcf9c" d="M2 3h12v2h-3v8h-2V5H4v6h2V9H5V7h3v6H2z"/></svg>`;

const png = (svg, size) => sharp(Buffer.from(svg), { density: 1200 }).resize(size, size).png({ compressionLevel: 9 }).toBuffer();

/** An .ico file is a small directory followed by ordinary PNGs. */
function ico(images) {
  const header = Buffer.alloc(6 + images.length * 16);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);
  let offset = header.length;
  images.forEach(({ size, data }, index) => {
    const at = 6 + index * 16;
    header.writeUInt8(size, at);
    header.writeUInt8(size, at + 1);
    header.writeUInt16LE(1, at + 4);
    header.writeUInt16LE(32, at + 6);
    header.writeUInt32LE(data.length, at + 8);
    header.writeUInt32LE(offset, at + 12);
    offset += data.length;
  });
  return Buffer.concat([header, ...images.map((image) => image.data)]);
}

mkdirSync(`${root}public/icons`, { recursive: true });
const small = tile({ radius: 14, inset: 0.15, weight: 3.6 });
writeFileSync(`${root}src/app/icon.svg`, `${tile({ radius: 14, inset: 0.17, weight: 3.2 })}\n`);
writeFileSync(
  `${root}src/app/favicon.ico`,
  ico(await Promise.all([16, 32, 48].map(async (size) => ({ size, data: await png(size === 16 ? pixels : small, size) })))),
);
writeFileSync(`${root}src/app/apple-icon.png`, await png(tile({ inset: 0.2 }), 180));
writeFileSync(`${root}public/icons/icon-192.png`, await png(tile({ radius: 14, inset: 0.18 }), 192));
writeFileSync(`${root}public/icons/icon-512.png`, await png(tile({ radius: 14, inset: 0.18 }), 512));
writeFileSync(`${root}public/icons/icon-maskable-512.png`, await png(tile({ inset: 0.27 }), 512));
console.warn("Wrote the favicon, app icons and manifest icons.");
