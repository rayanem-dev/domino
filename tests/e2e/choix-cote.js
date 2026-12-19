/* Choix du côté : inutile de demander gauche / droite quand les deux bouts sont identiques (on prolonge le bras le plus court) ;
   toujours demandé quand les bouts diffèrent. NODE_PATH=$(npm root -g) node tests/e2e/choix-cote.js */
const { chromium } = require('playwright'); const assert = require('assert'); const BASE = process.env.BASE || 'http://127.0.0.1:8100';
(async () => {
  const b = await chromium.launch(); const c = await b.newContext(); await c.addInitScript(() => { try { localStorage.setItem('dom-lang', 'fr'); localStorage.setItem('fx_sound', '0'); } catch (e) {} });
  await c.route(/accounts\.google\.com\/gsi/, r => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' }));
  const p = await c.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); await p.request.get(BASE + '/login.php?u=1');
  await p.goto(BASE + '/'); await p.waitForSelector('#menu:not(.hide)');
  const r = await p.evaluate(() => {
    const out = []; let demande = false; window.act = (a, d) => { out.push(d.a + '-' + d.b + ':' + d.side); }; window.draw = () => { demande = true; };
    const essai = (board, ends, seed) => { out.length = 0; demande = false; animEnd = 0; sel = null; cur = { board, ends, seed, legal: [{ a: 5, b: 3, side: 'L' }, { a: 5, b: 3, side: 'R' }], hand: [], players: [], me: 0 }; pick(5, 3); return { joue: out.slice(), demande }; };
    return {
      doubleSeul: essai([[5, 5]], [5, 5], [5, 5]),                                                    // une seule pièce, bouts 5 et 5
      boutsDifferents: essai([[1, 5], [5, 5], [5, 4]], [1, 4], [5, 5]),                               // bouts 1 et 4 : il faut choisir
      brasDroitCourt: essai([[5, 2], [2, 3], [3, 4], [4, 5]], [5, 5], [3, 4]),                        // gauche 2 pièces, droite 1 → on prolonge la droite
      brasGaucheCourt: essai([[5, 2], [2, 3], [3, 4], [4, 5]], [5, 5], [2, 3]) };                     // gauche 1, droite 2 → on prolonge la gauche
  });
  assert.deepStrictEqual(r.doubleSeul, { joue: ['5-3:R'], demande: false }, 'bouts 5 et 5 : pose directe'); 
  assert.deepStrictEqual(r.boutsDifferents, { joue: [], demande: true }, 'bouts différents : on demande');
  assert.deepStrictEqual(r.brasDroitCourt, { joue: ['5-3:R'], demande: false }, 'bras droit plus court');
  assert.deepStrictEqual(r.brasGaucheCourt, { joue: ['5-3:L'], demande: false }, 'bras gauche plus court');
  assert.deepStrictEqual(errs, [], 'aucune erreur JS');
  console.log('✓ choix du côté : bouts identiques = pose directe sur le bras le plus court ; bouts différents = on demande'); await b.close();
})().catch(e => { console.error('✗', e.message); process.exit(1); });
