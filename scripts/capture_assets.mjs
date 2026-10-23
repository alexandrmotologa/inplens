import { chromium } from 'playwright';
import { existsSync, mkdirSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { execSync } from 'child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const outDir = resolve(__dirname, '../docs/images');
const framesDir = resolve(outDir, 'frames');

if (!existsSync(outDir)) mkdirSync(outDir, { recursive: true });
if (!existsSync(framesDir)) mkdirSync(framesDir, { recursive: true });

async function run() {
  console.log('Launching browser via Playwright...');
  const browser = await chromium.launch({
    headless: true,
  });

  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 2,
  });

  const page = await context.newPage();
  console.log('Navigating to http://localhost:5190 ...');
  await page.goto('http://localhost:5190', { waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);

  // Frame 1: Initial load
  await page.screenshot({ path: resolve(outDir, 'inplens-1.png') });
  await page.screenshot({ path: resolve(framesDir, 'frame-001.png') });
  console.log('Saved inplens-1.png');

  // Trigger Fast Interaction
  console.log('Clicking Fast Interaction...');
  await page.click('button:has-text("Fast Interaction")');
  await page.waitForTimeout(500);
  await page.screenshot({ path: resolve(framesDir, 'frame-002.png') });

  // Trigger Heavy JS Task (180ms)
  console.log('Clicking Heavy JS Task...');
  await page.click('button:has-text("Heavy JS Task")');
  await page.waitForTimeout(1000);
  await page.screenshot({ path: resolve(outDir, 'inplens-2.png') });
  await page.screenshot({ path: resolve(framesDir, 'frame-003.png') });
  console.log('Saved inplens-2.png');

  // Trigger Layout Thrashing
  console.log('Clicking Layout Thrashing...');
  await page.click('button:has-text("Layout Thrashing")');
  await page.waitForTimeout(1000);
  await page.screenshot({ path: resolve(outDir, 'inplens-3.png') });
  await page.screenshot({ path: resolve(framesDir, 'frame-004.png') });
  console.log('Saved inplens-3.png');

  // Trigger Burst clicks
  console.log('Clicking Burst Clicks...');
  await page.click('button:has-text("Fire Burst Clicks")');
  await page.waitForTimeout(1200);
  await page.screenshot({ path: resolve(framesDir, 'frame-005.png') });
  await page.screenshot({ path: resolve(framesDir, 'frame-006.png') });

  // Open Embed modal
  console.log('Opening Embed modal...');
  await page.click('button:has-text("Embed")');
  await page.waitForTimeout(600);
  await page.screenshot({ path: resolve(outDir, 'inplens-4.png') });
  await page.screenshot({ path: resolve(framesDir, 'frame-007.png') });
  console.log('Saved inplens-4.png');

  // Close modal
  await page.click('button:has-text("Done")');
  await page.waitForTimeout(500);
  await page.screenshot({ path: resolve(framesDir, 'frame-008.png') });

  await browser.close();
  console.log('Browser closed. Generating animated demo GIF with ffmpeg...');

  // Generate animated GIF
  const gifPath = resolve(outDir, 'inplens_demo.gif');
  try {
    execSync(
      `ffmpeg -y -framerate 1.2 -i "${framesDir}/frame-%03d.png" -vf "scale=1200:-1:flags=lanczos,split[s0][s1];[s0]palettegen=max_colors=128[p];[s1][p]paletteuse=dither=bayer" "${gifPath}"`,
      { stdio: 'inherit' }
    );
    console.log('Generated inplens_demo.gif successfully!');
  } catch (err) {
    console.error('Failed to create GIF via ffmpeg:', err.message);
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
