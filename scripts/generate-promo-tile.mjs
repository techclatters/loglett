// Generates assets/promo-tile.png (440x280, Chrome Web Store small promo
// tile) from an inline SVG using sharp (a transitive dependency of Plasmo).
// Run with `npm run promo-tile` or `node scripts/generate-promo-tile.mjs`.
import { mkdirSync } from "node:fs"
import sharp from "sharp"

const svg = `
<svg width="440" height="280" viewBox="0 0 440 280" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#FBF4E8"/>
      <stop offset="1" stop-color="#F3E9D7"/>
    </linearGradient>
    <linearGradient id="iconbg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#E8836B"/>
      <stop offset="1" stop-color="#E07A5F"/>
    </linearGradient>
  </defs>
  <rect width="440" height="280" fill="url(#bg)"/>
  <!-- notebook icon -->
  <g transform="translate(36 52)">
    <rect width="176" height="176" rx="40" fill="url(#iconbg)"/>
    <g transform="rotate(-6 88 88)">
      <rect x="48" y="38" width="80" height="102" rx="7" fill="#FDF8EE"/>
      <rect x="48" y="38" width="80" height="16" rx="7" fill="#81B29A"/>
      <g stroke="#E5D7BF" stroke-width="3.4" stroke-linecap="round">
        <line x1="58" y1="68" x2="118" y2="68"/>
        <line x1="58" y1="83" x2="118" y2="83"/>
        <line x1="58" y1="98" x2="118" y2="98"/>
        <line x1="58" y1="113" x2="98" y2="113"/>
      </g>
      <path d="M88 60 c-4 -5 -10 -7 -15 -5 c-5 2 -6 8 -3 11 c4 5 18 14 18 14 s14 -9 18 -14 c3 -3 2 -9 -3 -11 c-5 -2 -11 0 -15 5 z"
            fill="#E07A5F"/>
    </g>
  </g>
  <!-- wordmark + tagline -->
  <text x="240" y="128" font-family="Georgia, 'Times New Roman', serif"
        font-size="52" font-weight="bold" font-style="italic" fill="#E07A5F">Loglett</text>
  <text x="240" y="164" font-family="Helvetica, Arial, sans-serif"
        font-size="17" fill="#8A7D68">Your cozy, local-first</text>
  <text x="240" y="188" font-family="Helvetica, Arial, sans-serif"
        font-size="17" fill="#8A7D68">daily journal &amp; life tracker</text>
  <!-- washi tape accent -->
  <rect x="252" y="98" width="64" height="14" rx="2" fill="#E07A5F" opacity="0.35"
        transform="rotate(-4 284 105)"/>
</svg>
`

mkdirSync("assets", { recursive: true })
await sharp(Buffer.from(svg))
  .resize(440, 280)
  .png()
  .toFile("assets/promo-tile.png")
console.log("Generated assets/promo-tile.png")
