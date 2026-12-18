import sharp from "sharp";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const p = (...s) => path.join(root, ...s);

await sharp(p("public/film/v1/0070.webp"))
  .resize(1200, 630, { fit: "cover", position: "centre" })
  .jpeg({ quality: 86, mozjpeg: true })
  .toFile(p("public/og.jpg"));

const emblem = await sharp(p("public/brand/ares-emblema-oro.svg"), { density: 96 })
  .resize({ height: 124 })
  .png()
  .toBuffer();
await sharp({ create: { width: 180, height: 180, channels: 3, background: "#0A0908" } })
  .composite([{ input: emblem, gravity: "centre" }])
  .png()
  .toFile(p("public/apple-touch-icon.png"));
console.log("og.jpg + apple-touch-icon.png listos");
