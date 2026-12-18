/* Bandeau « Installer » (brique boutoninstaller 1.1.1) : règle JawlaDev — non installée = TOUJOURS visible (sans croix), installée = disparaît.
   Cas : Chrome/Edge/Android (invitation native), repli « Menu du navigateur → Installer l'application » (Firefox, ordinateur, critères non remplis),
   iPhone (Partager → Sur l'écran d'accueil), déjà installée, arabe (droite → gauche). + manifest.json, sw.js, icônes.
   NODE_PATH=$(npm root -g) node tests/e2e/installer.js */
const { chromium, devices } = require('playwright'); const fs = require('fs');
const BASE = process.env.BASE || 'http://127.0.0.1:8100', OUT = process.env.OUT || '/tmp/e2e-out'; fs.mkdirSync(OUT, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms)); const res = [], bad = [];
const ok = m => { res.push(m); console.log('✓', m); }, ko = m => { bad.push(m); console.log('✗', m); };
async function ctx(b, o = {}, lang = 'fr', standalone = false) {
  const c = await b.newContext({ viewport: { width: 1100, height: 800 }, ...o });
  await c.addInitScript(([l, s]) => { try { localStorage.setItem('dom-lang', l); localStorage.setItem('fx_sound', '0'); } catch (e) {}
    if (s) { const mm = window.matchMedia.bind(window); window.matchMedia = q => /display-mode:\s*standalone/.test(q) ? { matches: true, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} } : mm(q); } }, [lang, standalone]);
  await c.route(/accounts\.google\.com\/gsi/, r => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' }));
  const p = await c.newPage(); p.on('pageerror', e => ko('erreur JS : ' + e.message)); p.on('response', r => { if (r.url().startsWith(BASE) && r.status() >= 400) ko('HTTP ' + r.status() + ' ' + r.url().replace(BASE, '')); });
  return { c, p };
}
const etat = p => p.evaluate(() => { const b = document.querySelector('.bi-banner'); if (!b) return null; const vis = e => e && !e.hidden && getComputedStyle(e).display !== 'none';
  return { visible: getComputedStyle(b).display !== 'none', go: vis(b.querySelector('.bi-go')), hint: vis(b.querySelector('.bi-hint')) ? b.querySelector('.bi-hint').textContent.trim() : '', titre: b.querySelector('strong').textContent, dir: b.dir, croix: !!b.querySelector('[class*=close],[class*=fermer]') }; });
(async () => {
  const b = await chromium.launch();
  // manifest / sw / icônes
  const m = await (await fetch(BASE + '/manifest.json')).json(); const sz = m.icons.map(i => i.sizes + ':' + i.purpose).join();
  (m.display === 'standalone' && m.start_url && m.scope && /192x192:any/.test(sz) && /512x512:any/.test(sz) && /512x512:maskable/.test(sz)) ? ok('manifest.json : standalone, start_url, scope, icônes 192 / 512 / maskable') : ko('manifest incomplet ' + JSON.stringify(m));
  for (const i of m.icons) (await fetch(BASE + '/' + i.src)).status === 200 ? 0 : ko('icône introuvable ' + i.src);
  const sw = await (await fetch(BASE + '/sw.js')).text(); /addEventListener\(\s*'fetch'/.test(sw) && !/caches\./.test(sw) ? ok('sw.js à la racine, gestionnaire fetch, sans cache') : ko('sw.js incorrect');
  // 1. Chrome / Edge / Android : invitation native
  { const { c, p } = await ctx(b); await p.goto(BASE + '/'); await p.waitForSelector('.bi-banner'); await sleep(300);
    await p.evaluate(() => { const e = new Event('beforeinstallprompt', { cancelable: true }); e.prompt = () => { window.__invite = 1; }; e.userChoice = Promise.resolve({ outcome: 'accepted' }); window.dispatchEvent(e); }); await sleep(200);
    const s = await etat(p); (s.visible && s.go) ? ok('Chrome / Edge / Android : bouton natif « Installer » dans le bandeau') : ko('Chrome : ' + JSON.stringify(s));
    await p.locator('.bi-go').click(); await sleep(200); (await p.evaluate(() => window.__invite)) === 1 ? ok('clic « Installer » : ouvre la fenêtre d\'installation du navigateur') : ko('prompt() non appelé');
    await c.close(); }
  // 2. repli (ordinateur sans invitation : Firefox, Safari bureau, critères non remplis, invitation refusée)
  for (const [nom, ua] of [['Chromium sans invitation', null], ['Firefox', 'Mozilla/5.0 (X11; Linux x86_64; rv:130.0) Gecko/20100101 Firefox/130.0']]) {
    const { c, p } = await ctx(b, ua ? { userAgent: ua } : {}); await p.goto(BASE + '/'); await p.waitForSelector('.bi-banner'); await sleep(400);
    const s = await etat(p); (s.visible && !s.go && /Menu du navigateur/.test(s.hint) && /Installer l.application/.test(s.hint)) ? ok(`${nom} : repli toujours visible « ${s.hint} »`) : ko(nom + ' : ' + JSON.stringify(s));
    s.croix ? ko('une croix de fermeture existe') : 0; await c.close(); }
  // 3. iPhone
  { const { c, p } = await ctx(b, devices['iPhone 13']); await p.goto(BASE + '/'); await p.waitForSelector('.bi-banner'); await sleep(400);
    const s = await etat(p); (s.visible && /Partager/.test(s.hint) && /écran d.accueil/.test(s.hint)) ? ok(`iPhone : « ${s.hint} »`) : ko('iPhone : ' + JSON.stringify(s));
    await p.screenshot({ path: OUT + '/installer-iphone.png' }); await c.close(); }
  // 4. déjà installée : le bandeau disparaît
  { const { c, p } = await ctx(b, {}, 'fr', true); await p.goto(BASE + '/'); await sleep(900); const s = await etat(p); (s && !s.visible) ? ok('application installée (standalone) : bandeau masqué') : ko('installée : ' + JSON.stringify(s)); await c.close(); }
  // 5. arabe
  { const { c, p } = await ctx(b, {}, 'ar'); await p.goto(BASE + '/'); await p.waitForSelector('.bi-banner'); await sleep(400);
    const s = await etat(p); (s.dir === 'rtl' && /تثبيت/.test(s.titre)) ? ok(`arabe : bandeau de droite à gauche « ${s.titre} » / « ${s.hint} »`) : ko('arabe : ' + JSON.stringify(s)); await c.close(); }
  // 6. toutes les pages, ordinateur et téléphone ; captures
  for (const [nom, o] of [['ordinateur', {}], ['telephone', devices['Pixel 7']]]) for (const f of ['', 'groupes.html', 'historique.html', 'confidentialite.html', 'conditions.html', 'nouveautes.html']) {
    const { c, p } = await ctx(b, o); await p.goto(BASE + '/' + f); await p.waitForSelector('.bi-banner', { timeout: 8000 }).catch(() => ko(`${f || 'accueil'} ${nom} : bandeau absent`)); await sleep(350);
    const s = await etat(p); if (!s || !s.visible || !s.hint) ko(`${f || 'accueil'} ${nom} : bandeau invisible`); else if (!f) await p.screenshot({ path: `${OUT}/installer-${nom}.png` });
    const w = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 2); if (w) ko(`${f || 'accueil'} ${nom} : débordement horizontal`); await c.close(); }
  ok('bandeau présent et visible sur les 6 pages, ordinateur et téléphone, sans débordement');
  await b.close(); console.log(`\n${res.length} vérifications réussies, ${bad.length} problème(s)`); bad.slice(0, 20).forEach(x => console.log('  ✗', x)); process.exit(bad.length ? 1 : 0);
})();
