/* Pastille « Installer » (brique boutoninstaller 1.2.0) : règle JawlaDev — non installée = TOUJOURS visible, avec l'icône de l'application, sans croix ; installée = disparaît.
   Cas : Chrome/Edge/Android (installation directe au clic), repli « Menu du navigateur → Installer l'application » en infobulle (Firefox, ordinateur, critères non remplis),
   iPhone (Partager → Sur l'écran d'accueil), déjà installée, arabe (droite → gauche), clair / sombre, icône chargée. + manifest.json, sw.js, icônes.
   NODE_PATH=$(npm root -g) node tests/e2e/installer.js */
const { chromium, devices } = require('playwright'); const fs = require('fs');
const BASE = process.env.BASE || 'http://127.0.0.1:8100', OUT = process.env.OUT || '/tmp/e2e-out'; fs.mkdirSync(OUT, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms)); const res = [], bad = [];
const ok = m => { res.push(m); console.log('✓', m); }, ko = m => { bad.push(m); console.log('✗', m); };
async function ctx(b, o = {}, lang = 'fr', standalone = false, mode = 'dark') {
  const c = await b.newContext({ viewport: { width: 1100, height: 800 }, ...o });
  await c.addInitScript(([l, s, m]) => { try { localStorage.setItem('dom-lang', l); localStorage.setItem('dom-theme', m); localStorage.setItem('fx_sound', '0'); } catch (e) {}
    if (s) { const mm = window.matchMedia.bind(window); window.matchMedia = q => /display-mode:\s*standalone/.test(q) ? { matches: true, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} } : mm(q); } }, [lang, standalone, mode]);
  await c.route(/accounts\.google\.com\/gsi/, r => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' }));
  const p = await c.newPage(); p.on('pageerror', e => ko('erreur JS : ' + e.message)); p.on('console', m => { if (m.type() === 'error') ko('console.error : ' + m.text()); });
  p.on('response', r => { if (r.url().startsWith(BASE) && r.status() >= 400) ko('HTTP ' + r.status() + ' ' + r.url().replace(BASE, '')); });
  return { c, p };
}
const pastille = p => p.evaluate(() => { const b = document.querySelector('.bi-pill'); if (!b) return null; const r = b.getBoundingClientRect(), i = b.querySelector('img'), q = document.querySelector('#ihelp')?.getBoundingClientRect();
  return { visible: !b.hidden && getComputedStyle(b).display !== 'none' && r.width > 20, texte: b.textContent.trim(), dir: b.dir, icone: i ? i.complete && i.naturalWidth > 0 : false, croix: !!b.querySelector('[class*=close],[class*=fermer]'),
    chevauche: q ? !(r.right <= q.left || q.right <= r.left || r.bottom <= q.top || q.bottom <= r.top) : false, dansEcran: r.left >= 0 && r.right <= innerWidth }; });
const infobulle = async p => { await p.locator('.bi-pill').click(); await sleep(250); return p.evaluate(() => { const t = document.querySelector('.bi-tip'); return t && !t.hidden ? t.textContent.replace(/\s+/g, ' ').trim() : ''; }); };
(async () => {
  const b = await chromium.launch();
  const m = await (await fetch(BASE + '/manifest.json')).json(); const sz = m.icons.map(i => i.sizes + ':' + i.purpose).join();
  (m.display === 'standalone' && m.start_url && m.scope && /192x192:any/.test(sz) && /512x512:any/.test(sz) && /512x512:maskable/.test(sz)) ? ok('manifest.json : standalone, start_url, scope, icônes 192 / 512 / maskable') : ko('manifest incomplet');
  for (const i of m.icons) (await fetch(BASE + '/' + i.src)).status === 200 || ko('icône introuvable ' + i.src);
  const sw = await (await fetch(BASE + '/sw.js')).text(); /addEventListener\(\s*'fetch'/.test(sw) && !/caches\./.test(sw) ? ok('sw.js à la racine, gestionnaire fetch, sans cache') : ko('sw.js incorrect');
  // 1. Chrome / Edge / Android : un clic = installation directe
  { const { c, p } = await ctx(b); await p.goto(BASE + '/'); await p.waitForSelector('.bi-pill'); await sleep(300);
    await p.evaluate(() => { const e = new Event('beforeinstallprompt', { cancelable: true }); e.prompt = () => { window.__invite = 1; }; e.userChoice = Promise.resolve({ outcome: 'accepted' }); window.dispatchEvent(e); }); await sleep(150);
    const s = await pastille(p); (s.visible && s.icone && /Installer/.test(s.texte)) ? ok(`Chrome / Edge / Android : pastille « ${s.texte} » avec l'icône de l'application`) : ko('Chrome : ' + JSON.stringify(s));
    await p.locator('.bi-pill').click(); await sleep(200); const tip = await p.evaluate(() => { const t = document.querySelector('.bi-tip'); return t && !t.hidden; });
    (await p.evaluate(() => window.__invite)) === 1 && !tip ? ok('un clic : ouvre directement l\'installation du navigateur (pas d\'infobulle)') : ko('clic natif : prompt=' + (await p.evaluate(() => window.__invite)) + ' infobulle=' + tip); await c.close(); }
  // 2. repli : infobulle « Menu du navigateur → Installer l'application »
  for (const [nom, ua] of [['Chromium sans invitation', null], ['Firefox', 'Mozilla/5.0 (X11; Linux x86_64; rv:130.0) Gecko/20100101 Firefox/130.0']]) {
    const { c, p } = await ctx(b, ua ? { userAgent: ua } : {}); await p.goto(BASE + '/'); await p.waitForSelector('.bi-pill'); await sleep(300);
    const s = await pastille(p); const t = await infobulle(p);
    (s.visible && s.icone && !s.croix && /Menu du navigateur/.test(t) && /Installer l.application/.test(t)) ? ok(`${nom} : pastille toujours visible, infobulle « ${t} »`) : ko(nom + ' : ' + JSON.stringify(s) + ' / ' + t);
    await p.keyboard.press('Escape'); await sleep(150); (await p.evaluate(() => document.querySelector('.bi-tip').hidden)) ? 0 : ko('Échap ne ferme pas l\'infobulle'); await c.close(); }
  // 3. iPhone
  { const { c, p } = await ctx(b, devices['iPhone 13']); await p.goto(BASE + '/'); await p.waitForSelector('.bi-pill'); await sleep(300);
    const s = await pastille(p), t = await infobulle(p); (s.visible && /Partager/.test(t) && /écran d.accueil/.test(t)) ? ok(`iPhone : « ${t} »`) : ko('iPhone : ' + JSON.stringify(s) + t);
    await p.screenshot({ path: OUT + '/pastille-iphone.png' }); await c.close(); }
  // 4. déjà installée
  { const { c, p } = await ctx(b, {}, 'fr', true); await p.goto(BASE + '/'); await sleep(900); const s = await pastille(p); (s && !s.visible) ? ok('application installée (standalone) : pastille masquée') : ko('installée : ' + JSON.stringify(s)); await c.close(); }
  // 5. arabe
  { const { c, p } = await ctx(b, {}, 'ar'); await p.goto(BASE + '/'); await p.waitForSelector('.bi-pill'); await sleep(300);
    const s = await pastille(p), t = await infobulle(p); (s.dir === 'rtl' && /تثبيت/.test(s.texte) && /تثبيت التطبيق/.test(t)) ? ok(`arabe : pastille de droite à gauche « ${s.texte} », infobulle « ${t} »`) : ko('arabe : ' + JSON.stringify(s) + t); await c.close(); }
  // 6. changement de langue sans recharger : la pastille suit
  { const { c, p } = await ctx(b); await p.goto(BASE + '/'); await p.waitForSelector('.bi-pill'); await p.locator('.bdp-prefs select').first().selectOption('en'); await sleep(400);
    /Install/.test((await pastille(p)).texte) ? ok('changement de langue en direct : « Install »') : ko('pastille non traduite après changement de langue'); await c.close(); }
  // 7. clair / sombre
  for (const mode of ['light', 'dark']) { const { c, p } = await ctx(b, {}, 'fr', false, mode); await p.goto(BASE + '/'); await p.waitForSelector('.bi-pill'); await sleep(300);
    const s = await pastille(p); s.visible && s.icone ? ok(`mode ${mode === 'light' ? 'clair' : 'sombre'} : pastille visible`) : ko('mode ' + mode + ' : ' + JSON.stringify(s)); await p.screenshot({ path: `${OUT}/pastille-${mode}.png`, clip: { x: 700, y: 0, width: 400, height: 90 } }); await c.close(); }
  // 8. toutes les pages, ordinateur et téléphone
  for (const [nom, o] of [['ordinateur', {}], ['telephone', devices['Pixel 7']]]) for (const f of ['', 'groupes.html', 'historique.html', 'confidentialite.html', 'conditions.html', 'nouveautes.html']) {
    const { c, p } = await ctx(b, o); await p.goto(BASE + '/' + f); await p.waitForSelector('.bi-pill', { timeout: 8000 }).catch(() => ko(`${f || 'accueil'} ${nom} : pastille absente`)); await sleep(300);
    const s = await pastille(p); if (!s || !s.visible || !s.icone) ko(`${f || 'accueil'} ${nom} : pastille invisible ou sans icône`); else { if (s.chevauche) ko(`${f || 'accueil'} ${nom} : la pastille recouvre le bouton « ? »`); if (!s.dansEcran) ko(`${f || 'accueil'} ${nom} : pastille hors de l'écran`); if (!f) await p.screenshot({ path: `${OUT}/pastille-${nom}.png` }); }
    if (await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 2)) ko(`${f || 'accueil'} ${nom} : débordement horizontal`); await c.close(); }
  ok('pastille visible avec l\'icône sur les 6 pages, ordinateur et téléphone, sans recouvrir le bouton « ? », sans débordement');
  await b.close(); console.log(`\n${res.length} vérifications réussies, ${bad.length} problème(s)`); bad.slice(0, 20).forEach(x => console.log('  ✗', x)); process.exit(bad.length ? 1 : 0);
})();
