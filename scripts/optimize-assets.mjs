import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const SRC_DIR = path.resolve('assets');
const OUT_DIR = path.resolve('public/assets');

const ASSET_MAP = [
  { src: 'dexus logo.png', out: 'dexus-logo', width: 1100, trim: true },
  { src: 'college logo.png', out: 'college-logo', width: 640, trim: true },
  { src: 'event description frontpage.png', out: 'brochure-front-v2', width: 1600, trim: false },
  { src: 'event description backpage.png', out: 'brochure-back-v2', width: 1600, trim: false },
  { src: 'python clash logo.png', out: 'python-clash-logo', width: 900, trim: false },
  { src: 'human vs ai logo.png', out: 'human-vs-ai-logo', width: 900, trim: false },
  { src: 'digital detectives logo.png', out: 'digital-detectives-logo', width: 900, trim: false },
  { src: 'prompt wars logo.png', out: 'prompt-wars-logo', width: 900, trim: false },
  { src: 'pixel perfect logo.png', out: 'pixel-perfect-logo', width: 900, trim: false },
  { src: 'inovators auction logo.png', out: 'inovators-auction-logo', width: 900, trim: false },
  { src: 'ai director logo.png', out: 'ai-director-logo', width: 900, trim: false },
];

async function run() {
  await fs.mkdir(OUT_DIR, { recursive: true });
  let totalIn = 0;
  let totalOut = 0;

  for (const item of ASSET_MAP) {
    const inputPath = path.join(SRC_DIR, item.src);
    const stat = await fs.stat(inputPath);
    totalIn += stat.size;

    let pipeline = sharp(inputPath);
    if (item.trim) {
      pipeline = pipeline.trim({ threshold: 12 });
    }
    const resized = pipeline.resize({
      width: item.width,
      withoutEnlargement: true,
    });

    const webpPath = path.join(OUT_DIR, `${item.out}.webp`);
    const pngPath = path.join(OUT_DIR, `${item.out}.png`);

    await resized.clone().webp({ quality: 88, alphaQuality: 95 }).toFile(webpPath);
    await resized.clone().png({ compressionLevel: 9, palette: false }).toFile(pngPath);

    const webpStat = await fs.stat(webpPath);
    totalOut += webpStat.size;
    console.log(
      `✓ ${item.src} (${(stat.size / 1024 / 1024).toFixed(2)} MB) -> ${item.out}.webp (${(webpStat.size / 1024).toFixed(1)} KB)`
    );
  }

  console.log(
    `\nTotal source: ${(totalIn / 1024 / 1024).toFixed(2)} MB -> Total primary WebP: ${(totalOut / 1024 / 1024).toFixed(2)} MB`
  );
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
