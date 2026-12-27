// Generates assets/icon.png (512x512) from an inline SVG using sharp
// (a transitive dependency of Plasmo). Run with `node scripts/generate-icon.mjs`.
import { mkdirSync } from "node:fs"
import sharp from "sharp"

const svg = `
<svg width="512" height="512" viewBox="0 0 512 512" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#E8836B"/>
      <stop offset="1" stop-color="#E07A5F"/>
    </linearGradient>
  </defs>
  <rect width="512" height="512" rx="118" fill="url(#bg)"/>
  <g transform="rotate(-6 256 256)">
    <rect x="138" y="106" width="236" height="300" rx="18" fill="#FDF8EE"/>
    <rect x="138" y="106" width="236" height="44" rx="18" fill="#81B29A"/>
    <g stroke="#E5D7BF" stroke-width="7" stroke-linecap="round">
      <line x1="170" y1="204" x2="342" y2="204"/>
      <line x1="170" y1="252" x2="342" y2="252"/>
      <line x1="170" y1="300" x2="342" y2="300"/>
      <line x1="170" y1="348" x2="288" y2="348"/>
    </g>
    <path d="M256 176 c-10 -12 -26 -18 -40 -12 c-12 5 -16 20 -8 30 c10 14 48 38 48 38 s38 -24 48 -38 c8 -10 4 -25 -8 -30 c-14 -6 -30 0 -40 12 z"
          fill="#E07A5F"/>
  </g>
</svg>
`

mkdirSync("assets", { recursive: true })
await sharp(Buffer.from(svg), { density: 300 }).resize(512, 512).png().toFile("assets/icon.png")
console.log("Generated assets/icon.png")
