import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

// Génère l'image de partage par défaut (Open Graph / Twitter) en 1200 × 630 :
// fond sombre de la marque, halo violet, grille pixel et logo complet centré.
// Script ponctuel (le PNG produit est versionné) : `node scripts/make-og-default.mjs`.
const WIDTH = 1200;
const HEIGHT = 630;
const root = process.cwd();
const logoPath = path.join(root, "public", "assets", "img", "logo_complet.svg");
const outPath = path.join(root, "public", "assets", "img", "og-default.png");

const background = `
<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}">
  <defs>
    <radialGradient id="halo" cx="72%" cy="22%" r="70%">
      <stop offset="0" stop-color="#a529ff" stop-opacity="0.42"/>
      <stop offset="1" stop-color="#a529ff" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="halo2" cx="12%" cy="100%" r="55%">
      <stop offset="0" stop-color="#6ff3d0" stop-opacity="0.12"/>
      <stop offset="1" stop-color="#6ff3d0" stop-opacity="0"/>
    </radialGradient>
    <pattern id="grid" width="32" height="32" patternUnits="userSpaceOnUse">
      <path d="M32 0H0V32" fill="none" stroke="#ffffff" stroke-opacity="0.05" stroke-width="1"/>
    </pattern>
  </defs>
  <rect width="100%" height="100%" fill="#0e0f15"/>
  <rect width="100%" height="100%" fill="url(#grid)"/>
  <rect width="100%" height="100%" fill="url(#halo)"/>
  <rect width="100%" height="100%" fill="url(#halo2)"/>
  <rect x="24" y="24" width="${WIDTH - 48}" height="${HEIGHT - 48}" fill="none" stroke="#c48cff" stroke-opacity="0.22" stroke-width="2"/>
  <g fill="#a529ff">
    <rect x="40" y="40" width="18" height="4"/><rect x="40" y="40" width="4" height="18"/>
    <rect x="${WIDTH - 58}" y="${HEIGHT - 44}" width="18" height="4"/><rect x="${WIDTH - 44}" y="${HEIGHT - 58}" width="4" height="18"/>
  </g>
</svg>`;

const logo = await sharp(logoPath, { density: 300 }).resize({ width: 680 }).png().toBuffer();
const { height: logoHeight = 0 } = await sharp(logo).metadata();

await sharp(Buffer.from(background))
  .composite([{ input: logo, left: Math.round((WIDTH - 680) / 2), top: Math.round((HEIGHT - logoHeight) / 2) }])
  .png({ compressionLevel: 9 })
  .toFile(outPath);

console.log(`[og] ${path.relative(root, outPath)} : ${(fs.statSync(outPath).size / 1024).toFixed(1)} Ko`);
