// Convierte los PNG de higgsfield/ropa a WebP con alfa en public/ropa (1600 y 800).
// Uso: node scripts/ropa-img.mjs
import sharp from "sharp";
import { readdirSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const src = path.join(root, "higgsfield", "ropa");
const out = path.join(root, "public", "ropa");
mkdirSync(out, { recursive: true });

for (const file of readdirSync(src).filter((f) => f.endsWith(".png"))) {
  const name = file.replace(/\.png$/, "");
  for (const size of [1600, 800]) {
    const info = await sharp(path.join(src, file))
      .resize(size, size, { fit: "inside" })
      .webp({ quality: 86, alphaQuality: 90 })
      .toFile(path.join(out, `${name}-${size}.webp`));
    console.log(`${name}-${size}.webp`, Math.round(info.size / 1024) + " KB");
  }
}

// Imagen para compartir (og): la sudadera real sobre el naranja del hero, sin dibujos.
const prenda = await sharp(path.join(src, "sudadera-negra.png")).resize(630, 630).toBuffer();
await sharp({ create: { width: 1200, height: 630, channels: 3, background: "#EE6A2C" } })
  .composite([{ input: prenda, left: 285, top: 0 }])
  .jpeg({ quality: 88 })
  .toFile(path.join(root, "public", "og-ropa.jpg"));
console.log("og-ropa.jpg");
