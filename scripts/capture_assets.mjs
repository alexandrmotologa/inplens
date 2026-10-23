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
  const browser = await chromium.launch({ headless: true });

  // 1. Desktop Session
  const desktopContext = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 2,
  });
  const page = await desktopContext.newPage();

  console.log('Navigating to http://localhost:5190 ...');
  await page.goto('http://localhost:5190', { waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);

  // Trigger Fast Interaction
  await page.click('button:has-text("Fast Interaction")');
  await page.waitForTimeout(300);

  // Trigger Heavy JS Task (180ms)
  await page.click('button:has-text("Heavy JS Task")');
  await page.waitForTimeout(600);

  // Trigger Layout Thrashing
  await page.click('button:has-text("Layout Thrashing")');
  await page.waitForTimeout(600);

  // Capture Screenshot 1: Desktop Studio Overview
  await page.screenshot({ path: resolve(outDir, 'inplens-1.png') });
  await page.screenshot({ path: resolve(framesDir, 'frame-001.png') });
  console.log('Saved inplens-1.png (Desktop Studio)');

  // Capture frames for GIF
  await page.click('button:has-text("Fire Burst Clicks")');
  await page.waitForTimeout(500);
  await page.screenshot({ path: resolve(framesDir, 'frame-002.png') });
  await page.waitForTimeout(500);
  await page.screenshot({ path: resolve(framesDir, 'frame-003.png') });

  // Open A/B Comparator Modal
  await page.click('button:has-text("Compare A/B")');
  await page.waitForTimeout(600);
  await page.screenshot({ path: resolve(outDir, 'inplens-4.png') });
  await page.screenshot({ path: resolve(framesDir, 'frame-004.png') });
  console.log('Saved inplens-4.png (A/B Benchmark Comparator)');

  // Close modal
  await page.click('button:has-text("Close")');
  await page.waitForTimeout(400);

  // Open Budgets Modal
  await page.click('button:has-text("Budgets")');
  await page.waitForTimeout(500);
  await page.screenshot({ path: resolve(framesDir, 'frame-005.png') });
  await page.click('button:has-text("Done")');
  await page.waitForTimeout(400);

  await desktopContext.close();

  // 2. Tablet Session (iPad Air / Mini 820x1080)
  console.log('Capturing Tablet viewport (820x1080)...');
  const tabletContext = await browser.newContext({
    viewport: { width: 820, height: 1080 },
    deviceScaleFactor: 2,
  });
  const tabletPage = await tabletContext.newPage();
  await tabletPage.goto('http://localhost:5190', { waitUntil: 'networkidle' });
  await tabletPage.waitForTimeout(600);
  await tabletPage.click('button:has-text("Heavy JS Task")');
  await tabletPage.waitForTimeout(600);
  await tabletPage.screenshot({ path: resolve(outDir, 'inplens-2.png') });
  console.log('Saved inplens-2.png (Tablet Viewport)');
  await tabletContext.close();

  // 3. Mobile Session (iPhone 14/15 390x844)
  console.log('Capturing Mobile viewport (390x844)...');
  const mobileContext = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
  });
  const mobilePage = await mobileContext.newPage();
  await mobilePage.goto('http://localhost:5190', { waitUntil: 'networkidle' });
  await mobilePage.waitForTimeout(600);
  await mobilePage.click('button:has-text("Fast Interaction")');
  await mobilePage.waitForTimeout(500);
  await mobilePage.screenshot({ path: resolve(outDir, 'inplens-3.png') });
  console.log('Saved inplens-3.png (Mobile Viewport)');
  await mobileContext.close();

  await browser.close();

  // Generate animated GIF with ffmpeg
  console.log('Generating animated demo GIF with ffmpeg...');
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
