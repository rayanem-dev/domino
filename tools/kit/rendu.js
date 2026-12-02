/* Convertit des pages HTML en PDF ou PNG avec Chromium (Playwright). Entrée : fichier JSON de travaux
   [{ "html": "…", "pdf": "…", "format": "A4"|"A5"|null, "width": "297mm", "height": "210mm", "landscape": false }
    ou { "html": "…", "png": "…", "w": 1080, "h": 1080, "scale": 1 }]
   Usage : NODE_PATH=$(npm root -g) node tools/kit/rendu.js travaux.json */
const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const jobs = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
  const browser = await chromium.launch();
  for (const j of jobs) {
    const ctx = await browser.newContext({ viewport: { width: j.w || 1000, height: j.h || 1000 }, deviceScaleFactor: j.scale || 1 });
    const page = await ctx.newPage();
    await page.goto('file://' + j.html); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(400);
    if (j.pdf) await page.pdf({ path: j.pdf, width: j.width, height: j.height, printBackground: true, preferCSSPageSize: true });
    if (j.png) await page.screenshot({ path: j.png, fullPage: false });
    console.log('✓', j.pdf || j.png);
    await ctx.close();
  }
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
