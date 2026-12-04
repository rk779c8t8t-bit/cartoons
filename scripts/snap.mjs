// Render individual frames to PNG for checking: node scripts/snap.mjs out_dir 1.0 2.5 ...
import { chromium } from './pw.mjs';
import fs from 'node:fs';
import { serve } from './serve.mjs';

const [outDir, ...times] = process.argv.slice(2);
fs.mkdirSync(outDir, { recursive: true });
const server = await serve(8181);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
page.on('console', (m) => { if (m.type() === 'error') console.error('console:', m.text()); });
page.on('pageerror', (e) => console.error('pageerror:', e.message));
await page.goto('http://localhost:8181/?render');
await page.waitForFunction(() => window.__ready === true);
for (const t of times) {
  const data = await page.evaluate((tt) => { window.__render(tt); return document.getElementById('c').toDataURL('image/png'); }, parseFloat(t));
  fs.writeFileSync(`${outDir}/f_${String(t).padStart(5, '0')}.png`, Buffer.from(data.split(',')[1], 'base64'));
}
await browser.close();
server.close();
