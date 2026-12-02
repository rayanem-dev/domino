/* Régénère les icônes PNG / ICO à partir des SVG (assets/icone-domino.svg, icone-domino-simple.svg) avec Chromium.
   Usage : NODE_PATH=$(npm root -g) node tools/icones.js */
const { chromium } = require('playwright'); const fs = require('fs'); const root = __dirname + '/../';
const svg = f => fs.readFileSync(root + f, 'utf8').replace(/<\?xml[^>]*\?>/, '');
const plein = s => s.replace(/<rect width="512" height="512" rx="112"/, '<rect width="512" height="512" rx="0"').replace(/<rect x="14" y="14" width="484" height="484" rx="100"[^>]*\/>/, '');   // maskable : fond plein, sans bordure
const cibles = [
  ['icon-512.png', 512, svg('assets/icone-domino.svg')], ['icon-192.png', 192, svg('assets/icone-domino.svg')], ['apple-touch-icon.png', 180, svg('assets/icone-domino.svg')],
  ['icon-maskable-512.png', 512, plein(svg('assets/icone-domino.svg'))], ['assets/icone-simple-512.png', 512, svg('assets/icone-domino-simple.svg')],
  ['assets/_fav16.png', 16, svg('assets/icone-domino-simple.svg')], ['assets/_fav32.png', 32, svg('assets/icone-domino-simple.svg')], ['assets/_fav48.png', 48, svg('assets/icone-domino-simple.svg')]];
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  for (const [out, n, s] of cibles) {
    await p.setViewportSize({ width: n, height: n });
    await p.setContent(`<html><body style="margin:0;background:transparent">${s.replace('<svg ', `<svg width="${n}" height="${n}" style="display:block" `)}</body></html>`);
    await p.screenshot({ path: root + out, omitBackground: true, clip: { x: 0, y: 0, width: n, height: n } }); console.log('✓', out);
  }
  await b.close();
})();
