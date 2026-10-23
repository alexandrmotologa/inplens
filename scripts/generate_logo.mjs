import { writeFileSync, existsSync, mkdirSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { chromium } from 'playwright';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const outDir = resolve(__dirname, '../docs/images');

if (!existsSync(outDir)) mkdirSync(outDir, { recursive: true });

function generateSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024">
  <defs>
    <clipPath id="squircle-clip">
      <rect x="24" y="24" width="976" height="976" rx="220" />
    </clipPath>

    <!-- Gradients -->
    <linearGradient id="cyan-glow" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#00f5ff" />
      <stop offset="100%" stop-color="#0284c7" />
    </linearGradient>

    <linearGradient id="amber-accent" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#fbbf24" />
      <stop offset="100%" stop-color="#ea580c" />
    </linearGradient>

    <linearGradient id="beak-grad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#38bdf8" />
      <stop offset="50%" stop-color="#0284c7" />
      <stop offset="100%" stop-color="#0369a1" />
    </linearGradient>

    <filter id="soft-shadow" x="-10%" y="-10%" width="120%" height="120%">
      <feDropShadow dx="0" dy="16" stdDeviation="20" flood-color="#0f172a" flood-opacity="0.14" />
    </filter>
  </defs>

  <!-- 1. Luxury White Squircle Container -->
  <rect x="24" y="24" width="976" height="976" rx="220" fill="#ffffff" stroke="#e2e8f0" stroke-width="8" />

  <g clip-path="url(#squircle-clip)">
    <!-- 2. Concentric Hexagonal Frame & Timing Ring -->
    <g transform="translate(512, 512)" filter="url(#soft-shadow)">
      <!-- Outer Hexagon Frame -->
      <polygon
        points="0,-380 329,-190 329,190 0,380 -329,190 -329,-190"
        fill="none"
        stroke="#0f172a"
        stroke-width="36"
        stroke-linejoin="round"
      />

      <!-- Concentric Timing Calibration Ring -->
      <circle
        cx="0"
        cy="0"
        r="340"
        fill="none"
        stroke="#00f5ff"
        stroke-width="3"
        stroke-dasharray="8 16"
        opacity="0.45"
      />

      <!-- Lens Aperture Notches -->
      <line x1="0" y1="-360" x2="0" y2="-330" stroke="#00f5ff" stroke-width="4" opacity="0.8" />
      <line x1="0" y1="360" x2="0" y2="330" stroke="#00f5ff" stroke-width="4" opacity="0.8" />
      <line x1="-360" y1="0" x2="-330" y2="0" stroke="#00f5ff" stroke-width="4" opacity="0.8" />
      <line x1="360" y1="0" x2="330" y2="0" stroke="#00f5ff" stroke-width="4" opacity="0.8" />

      <!-- 3. Watertight Solid Base Silhouette (Zero Background Gaps) -->
      <path
        d="M 0,-240
           C 60,-240 160,-210 220,-140
           C 270,-80 290,10 280,110
           C 270,190 220,260 160,300
           C 100,340 50,350 0,350
           C -50,350 -100,340 -160,300
           C -220,260 -270,190 -280,110
           C -290,10 -270,-80 -220,-140
           C -160,-210 -60,-240 0,-240 Z"
        fill="#090d16"
      />

      <!-- 4. Low-Poly Volumetric Facets (Optical High-Speed Raptor) -->
      <!-- Top Crest & Crown -->
      <polygon points="0,-240 -80,-190 0,-140" fill="#334155" />
      <polygon points="0,-240 80,-190 0,-140" fill="#475569" />
      <polygon points="-80,-190 -160,-130 -80,-80" fill="#1e293b" />
      <polygon points="80,-190 160,-130 80,-80" fill="#334155" />
      <polygon points="-160,-130 -220,-60 -150,-10" fill="#0f172a" />
      <polygon points="160,-130 220,-60 150,-10" fill="#1e293b" />

      <!-- Supraorbital Brow & Forehead -->
      <polygon points="0,-140 -80,-80 0,-30" fill="#1e293b" />
      <polygon points="0,-140 80,-80 0,-30" fill="#334155" />
      <polygon points="-80,-80 -150,-10 -90,40" fill="#0f172a" />
      <polygon points="80,-80 150,-10 90,40" fill="#1e293b" />

      <!-- High-Precision Optics (Eyes) -->
      <!-- Left Eye Facets -->
      <polygon points="-90,40 -150,-10 -150,50 -90,70" fill="#090d16" />
      <!-- Left Eye Iris (Electric Cyan to Amber) -->
      <polygon points="-105,25 -135,15 -140,40 -110,48" fill="url(#cyan-glow)" />
      <circle cx="-124" cy="32" r="6" fill="#090d16" />
      <circle cx="-126" cy="30" r="2.5" fill="#ffffff" />

      <!-- Right Eye Facets -->
      <polygon points="90,40 150,-10 150,50 90,70" fill="#090d16" />
      <!-- Right Eye Iris (Electric Cyan to Amber) -->
      <polygon points="105,25 135,15 140,40 110,48" fill="url(#cyan-glow)" />
      <circle cx="124" cy="32" r="6" fill="#090d16" />
      <circle cx="122" cy="30" r="2.5" fill="#ffffff" />

      <!-- Central Bridge & Aerodynamic Beak -->
      <polygon points="0,-30 -45,40 0,90" fill="#1e293b" />
      <polygon points="0,-30 45,40 0,90" fill="#334155" />
      <polygon points="-45,40 -90,70 -35,130" fill="#0f172a" />
      <polygon points="45,40 90,70 35,130" fill="#1e293b" />

      <!-- Curved Precision Beak Tip (The Optical Stinger) -->
      <polygon points="0,90 -35,130 0,195" fill="url(#beak-grad)" />
      <polygon points="0,90 35,130 0,195" fill="#38bdf8" />
      <polygon points="0,195 -18,230 0,260" fill="#0284c7" />
      <polygon points="0,195 18,230 0,260" fill="#0369a1" />

      <!-- Cheeks & Lateral Auricular Plates -->
      <polygon points="-150,50 -230,80 -180,160 -110,130" fill="#0f172a" />
      <polygon points="150,50 230,80 180,160 110,130" fill="#1e293b" />
      <polygon points="-180,160 -240,190 -170,250 -110,210" fill="#090d16" />
      <polygon points="180,160 240,190 170,250 110,210" fill="#0f172a" />

      <!-- Interlocking Throat Chevron Armor (Execution Timing Vectors) -->
      <polygon points="0,200 -60,240 0,280" fill="#0f172a" stroke="#00f5ff" stroke-width="1.5" stroke-opacity="0.6" />
      <polygon points="0,200 60,240 0,280" fill="#1e293b" stroke="#00f5ff" stroke-width="1.5" stroke-opacity="0.6" />
      <polygon points="0,280 -80,310 0,345" fill="#090d16" />
      <polygon points="0,280 80,310 0,345" fill="#0f172a" />
    </g>
  </g>
</svg>`;
}

async function run() {
  console.log('Generating procedural vector logo for INPLens...');
  const svg = generateSvg();
  const svgPath = resolve(outDir, 'inplens_logo.svg');
  writeFileSync(svgPath, svg, 'utf8');
  console.log('Saved inplens_logo.svg');

  console.log('Rendering 1024x1024 high-res PNG via Playwright...');
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({
    viewport: { width: 1024, height: 1024 },
    deviceScaleFactor: 2,
  });

  const html = `<!DOCTYPE html>
<html>
  <head>
    <style>
      body, html { margin: 0; padding: 0; background: transparent; overflow: hidden; }
      svg { width: 100vw; height: 100vh; display: block; }
    </style>
  </head>
  <body>
    ${svg}
  </body>
</html>`;

  await page.setContent(html);
  await page.waitForTimeout(300);

  const pngPath = resolve(outDir, 'inplens_logo.png');
  await page.screenshot({ path: pngPath, omitBackground: true });
  console.log('Saved inplens_logo.png');

  await browser.close();
  console.log('Logo generated successfully!');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
