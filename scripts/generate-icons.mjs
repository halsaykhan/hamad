import sharp from "sharp";
import { mkdirSync } from "node:fs";
import path from "node:path";

const outDir = path.join(process.cwd(), "public", "icons");
mkdirSync(outDir, { recursive: true });

const base = path.join(process.cwd(), "scripts", "icon-base.svg");
const maskable = path.join(process.cwd(), "scripts", "icon-maskable.svg");

const jobs = [
  { src: base, out: "icon-192.png", size: 192 },
  { src: base, out: "icon-512.png", size: 512 },
  { src: maskable, out: "icon-maskable-192.png", size: 192 },
  { src: maskable, out: "icon-maskable-512.png", size: 512 },
  { src: base, out: "apple-touch-icon-180.png", size: 180 },
  { src: base, out: "favicon-32.png", size: 32 },
  { src: base, out: "favicon-16.png", size: 16 },
];

for (const job of jobs) {
  await sharp(job.src).resize(job.size, job.size).png().toFile(path.join(outDir, job.out));
  console.log("wrote", job.out);
}
