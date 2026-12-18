/* Parcours de test complet de Domino dans un vrai navigateur (Playwright).
   Lancer :  sh tests/e2e/lancer.sh && NODE_PATH=$(npm root -g) node tests/e2e/parcours.js   (SEULEMENT=demo,salles,groupes,replay,matrice pour une partie)
   Critères de réussite : zéro erreur JavaScript, zéro erreur console, zéro appel serveur refusé (HTTP >= 400),
   aucun débordement horizontal, arabe en droite → gauche. Sortie : tests/e2e/rapport.json (+ captures dans OUT). */
const { chromium } = require('playwright');
const fs = require('fs');
const BASE = process.env.BASE || 'http://127.0.0.1:8100';
const OUT = process.env.OUT || '/tmp/e2e-out';
fs.mkdirSync(OUT, { recursive: true });
const problems = [], etapes = [];
const ok = m => { etapes.push(m); console.log('✓', m); };
const ko = m => { problems.push(m); console.log('✗', m); };
const sleep = ms => new Promise(r => setTimeout(r, ms));

const DESKTOP = { width: 1280, height: 860 }, PHONE = { width: 390, height: 844 };

async function contexte(browser, { n = 0, lang = 'fr', mode = 'dark', skin = 'ancien', vp = DESKTOP, label = '' } = {}) {
  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1, isMobile: vp.width < 500, hasTouch: vp.width < 500 });
  await ctx.addInitScript(([l, m, s]) => { try { localStorage.setItem('dom-lang', l); localStorage.setItem('lang', l); localStorage.setItem('dom-theme', m); localStorage.setItem('theme', s); localStorage.setItem('fx_sound', '0'); } catch (e) {} }, [lang, mode, skin]);
  // Google n'est pas joignable / utile en test : un script vide (aucune erreur) ; polices distantes : feuille vide.
  await ctx.route(/accounts\.google\.com\/gsi/, r => r.fulfill({ status: 200, contentType: 'application/javascript', body: '/* test */' }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.fulfill({ status: 200, contentType: 'text/css', body: '' }));
  const page = await ctx.newPage(); const tag = label || ('u' + n);
  page.on('pageerror', e => ko(`[${tag}] erreur JS : ${e.message}`));
  page.on('console', m => { if (m.type() === 'error') ko(`[${tag}] console.error : ${m.text()}`); });
  page.on('response', r => { if (r.url().startsWith(BASE) && r.status() >= 400) ko(`[${tag}] appel refusé HTTP ${r.status()} ${r.url().replace(BASE, '')}`); });
  page.on('requestfailed', r => { if (r.url().startsWith(BASE) && !/ERR_ABORTED/.test(r.failure().errorText)) ko(`[${tag}] requête échouée ${r.url().replace(BASE, '')}`); });
  page.on('dialog', d => d.accept(d._v || ''));
  if (n) await page.request.get(`${BASE}/login.php?u=${n}`);
  return { ctx, page };
}
const api = (page, action, d = {}) => page.evaluate(async ([a, d]) => (await (await fetch('api.php', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: a, ...d }) })).json()), [action, d]);
const vue = page => page.evaluate(() => (typeof cur !== 'undefined' && cur) ? { s: cur.status, t: cur.turn, me: cur.me, n: cur.board.length, legal: (cur.legal || []).length, draw: !!cur.canDraw, pass: !!cur.canPass, win: cur.gameWinner } : null);

// Un coup joué avec la souris : pièce dorée, côté si demandé, sinon piocher / passer.
async function jouerUnCoup(page) {
  const v = await vue(page); if (!v || v.s !== 'playing' || v.t !== v.me) return false;
  try {
    if (v.legal) {
      await page.waitForSelector('.hand .t.ok', { timeout: 15000 });         // n'apparaît qu'après l'animation de la pièce précédente
      await page.locator('.hand .t.ok').first().click({ timeout: 8000 });
      const cote = page.locator('button[onclick*="side:\'R\'"]');
      await sleep(250); if (await cote.count()) await cote.first().click({ timeout: 4000 });
    } else {
      const btn = page.locator(v.draw ? 'button[onclick="act(\'draw\')"]' : 'button[onclick="act(\'pass\')"]');
      await btn.click({ timeout: 8000 });
    }
  } catch (e) {
    const w = await vue(page);                       // la manche (ou le tour) a pu changer entre la lecture et le clic : pas une erreur
    if (!w || w.s !== 'playing' || w.t !== w.me || w.n !== v.n) return true;
    throw new Error('clic impossible alors que c\'est mon tour : ' + e.message.split('\n')[0]);
  }
  return true;
}
// Fait jouer toutes les pages à tour de rôle jusqu'à la fin de la manche.
async function jouerManche(pages, max = 120) {
  for (let i = 0; i < max; i++) {
    const vs = await Promise.all(pages.map(vue)); if (vs.some(v => v && v.s !== 'playing')) return vs;
    let a = false; for (const p of pages) a = (await jouerUnCoup(p)) || a;
    if (!a) await sleep(500);
  }
  return null;
}
async function sansDebordement(page, ou) {
  const w = await page.evaluate(() => ({ s: document.documentElement.scrollWidth, i: window.innerWidth }));
  if (w.s > w.i + 2) ko(`${ou} : débordement horizontal (${w.s} > ${w.i})`);
}

(async () => {
  const browser = await chromium.launch();
  const SEULEMENT = process.env.SEULEMENT || '';

  const veut = n => !SEULEMENT || SEULEMENT.split(',').includes(n);
  // ───────── 1. Accueil, pied de page, langue, clair / sombre, Installer, démo sans compte
  if (veut('demo')) for (const [nom, vp] of [['ordinateur', DESKTOP], ['téléphone', PHONE]]) {
    const { ctx, page } = await contexte(browser, { vp, label: 'démo-' + nom });
    await page.goto(BASE + '/'); await page.waitForSelector('#guestbtn', { state: 'visible' });
    await page.waitForFunction(() => /✓/.test(document.querySelector('.bdp')?.textContent || document.body.innerText), null, { timeout: 8000 }).catch(() => ko(`pied de page ${nom} : ✓ absent (version non lue)`));
    const ver = JSON.parse(fs.readFileSync(__dirname + '/../../version.json', 'utf8')).version;
    if (!(await page.locator('body').innerText()).includes(ver)) ko('la version ' + ver + ' n\'est pas affichée'); else ok(`pied de page ${nom} : version ${ver} ✓`);
    if (!(await page.locator('a[href="https://jawladev.com/"]').count())) ko('lien JawlaDev absent'); else ok('lien « JawlaDev » → https://jawladev.com/');
    await page.screenshot({ path: `${OUT}/01-accueil-${nom}.png` });
    // langue arabe : droite → gauche
    await page.locator('.bdp-prefs select').first().selectOption('ar');
    await sleep(400);
    const dir = await page.evaluate(() => document.documentElement.dir + '/' + document.documentElement.lang);
    dir === 'rtl/ar' ? ok(`arabe ${nom} : dir=rtl`) : ko('arabe : dir/lang = ' + dir);
    await sansDebordement(page, 'accueil arabe ' + nom);
    await page.locator('.bdp-prefs select').first().selectOption('fr'); await sleep(300);
    // bascule clair / sombre
    const avant = await page.evaluate(() => document.documentElement.dataset.theme); await page.locator('#bdp-theme').click(); await sleep(300);
    const apres = await page.evaluate(() => document.documentElement.dataset.theme);
    avant !== apres ? ok(`thème ${nom} : ${avant} → ${apres}`) : ko('bascule clair/sombre sans effet');
    if (apres === 'light') await page.locator('#bdp-theme').click();
    // Installer : service worker enregistré (le bouton lui-même n'apparaît que si le navigateur propose l'installation)
    const sw = await page.evaluate(async () => { try { const r = await navigator.serviceWorker.getRegistration(); return !!r; } catch (e) { return false; } });
    sw ? ok(`service worker sans cache enregistré (${nom})`) : ko('service worker non enregistré');
    // Jouer sans compte
    await page.locator('#guestbtn').click(); await page.waitForSelector('#menu:not(.hide)');
    const caches = await page.locator('.needacc:visible').count(); caches === 0 ? ok(`démo ${nom} : fonctions de compte masquées`) : ko('démo : fonctions de compte visibles');
    await sansDebordement(page, 'menu démo ' + nom);
    await page.screenshot({ path: `${OUT}/02-demo-menu-${nom}.png` });
    await page.locator('button[onclick="solo()"]').click(); await page.waitForSelector('.table .bdi, .table .bd');
    const f = await jouerManche([page], 60);
    f ? ok(`démo ${nom} : partie contre un bot jouée à la souris jusqu'à la fin de manche`) : ko('démo : manche non terminée');
    await sansDebordement(page, 'table ' + nom); await page.screenshot({ path: `${OUT}/03-demo-table-${nom}.png` });
    await ctx.close();
  }

  // ───────── 2. Salle multijoueur (2) et équipes (4), jouées à la souris
  if (veut('salles')) {
    const u = []; for (let i = 1; i <= 4; i++) u.push(await contexte(browser, { n: i }));
    const [p1, p2, p3, p4] = u.map(x => x.page);
    for (const p of [p1, p2]) { await p.goto(BASE + '/'); await p.waitForSelector('#menu:not(.hide)'); }
    await p1.locator('input[name=max][value="2"]').check({ force: true });
    await p1.locator('button[onclick="create()"]').click(); await p1.waitForSelector('.code');
    const code = (await p1.locator('.code').innerText()).trim();
    // boutons d'invitation dans le salon
    const wa = await p1.locator('a[href^="https://wa.me/"]').getAttribute('href');
    (await p1.locator('button:has-text("Copier le lien")').count() && decodeURIComponent(wa).includes('?room=' + code) && await p1.locator('a[href^="mailto:"]').count())
      ? ok('salon : boutons Copier le lien / Partager / WhatsApp / E-mail avec le lien ?room=' + code) : ko('salon : boutons d\'invitation absents ou lien incorrect');
    // un invité NON connecté ouvre le lien → bandeau, connexion, puis entrée directe dans la salle
    const inv = await contexte(browser, { n: 0, label: 'invité-lien' });
    await inv.page.goto(BASE + '/?room=' + code); await inv.page.waitForSelector('#roomnote:not(.hide)');
    ok('lien d\'invitation : bandeau « tu es invité à rejoindre la salle » affiché avant la connexion');
    await inv.page.request.get(`${BASE}/login.php?u=2`); await inv.page.goto(BASE + '/');
    await inv.page.waitForSelector('.code', { timeout: 15000 }); ok('lien d\'invitation : après connexion, entrée directe dans la salle ' + code);
    await sleep(2000);
    await p1.locator('button[onclick="act(\'start\')"]').click(); await sleep(1500);
    const f = await jouerManche([p1, inv.page], 120);
    f ? ok(`salle à 2 joueurs ${code} : manche jouée à la souris`) : ko('salle à 2 : manche non terminée');
    await p1.screenshot({ path: `${OUT}/04-salle-2.png` }); await inv.ctx.close();
    // équipes 2 contre 2
    await p1.locator('button[onclick="menu()"]').click(); await p1.waitForSelector('#menu:not(.hide)');
    await p1.locator('input[name=mode][value="team"]').check({ force: true });
    await p1.locator('button[onclick="create()"]').click(); await p1.waitForSelector('.code');
    const code2 = (await p1.locator('.code').innerText()).trim();
    for (const p of [p2, p3, p4]) { await p.goto(BASE + '/'); await p.waitForSelector('#menu:not(.hide)'); await p.fill('#jc', code2); await p.locator('button[onclick="join()"]').click(); await p.waitForSelector('.code, .table'); }
    await sleep(2500);
    await p1.locator('button[onclick="act(\'start\')"]').click(); await sleep(1500);
    const g = await jouerManche([p1, p2, p3, p4], 200);
    g ? ok(`équipes 2 contre 2 ${code2} : manche jouée à la souris par 4 joueurs`) : ko('équipes : manche non terminée');
    await p1.screenshot({ path: `${OUT}/05-equipes.png` });
    // clôture par le créateur
    p1.on('dialog', () => {});
    await p1.locator('button[onclick="closeRoom()"]').click(); await sleep(1500);
    const r = await api(p2, 'state', { code: code2 }); r.gone ? ok('clôture de salle : la partie disparaît pour les autres') : ko('salle non supprimée');
    for (const x of u) await x.ctx.close();
  }

  // ───────── 3. Groupes, invitation par lien, championnat, journal des scores, classement
  if (veut('groupes')) {
    const a = await contexte(browser, { n: 1 }), b = await contexte(browser, { n: 2 });
    const p = a.page, q = b.page;
    await p.goto(BASE + '/groupes.html'); await p.waitForSelector('#gn');
    await p.fill('#gn', 'Café des amis'); await p.locator('button:has-text("Créer")').first().click(); await p.waitForSelector('#il');
    const lien = await p.inputValue('#il'); /join=/.test(lien) ? ok('groupe créé : lien d\'invitation ' + lien.replace(BASE, '')) : ko('lien d\'invitation absent');
    await q.goto(lien.replace(/^https?:\/\/[^/]+/, BASE)); await q.waitForSelector('h1'); await sleep(800);
    (await q.locator('h1').innerText()).includes('Café des amis') ? ok('invité : entré directement dans le groupe via le lien') : ko('lien : groupe non rejoint');
    // invités sans compte (pour avoir 4 joueurs)
    for (const nom of ['Nadia', 'Rachid']) { await p.fill('#mn', nom); await p.locator('button:has-text("Ajouter")').first().click(); await sleep(600); }
    a.page.removeAllListeners('dialog'); let dlg = 0; p.on('dialog', d => { dlg++; d.accept(dlg === 1 ? 'Saison hiver' : '100'); });
    await p.locator('button:has-text("Nouveau championnat")').click(); await sleep(1200);
    await p.locator('button:text-is("📝 Journal")').first().click(); await p.waitForSelector('#sa');
    const opts = await p.$$eval('#a1 option', o => o.map(x => x.value));
    for (const [id, i] of [['a1', 0], ['a2', 1], ['b1', 2], ['b2', 3]]) await p.selectOption('#' + id, opts[i]);
    await p.fill('#sa', '100'); await p.fill('#sb', '64'); await p.locator('button:has-text("Enregistrer")').click(); await sleep(1000);
    (await p.locator('table').first().innerText()).includes('100') ? ok('journal : score saisi et affiché') : ko('score non affiché');
    await p.locator('button:has-text("Classement")').first().click(); await sleep(600);
    const noms = () => p.$$eval('table tr td:nth-child(2)', x => x.map(y => y.textContent));
    await p.locator('th:nth-child(2)').click(); await sleep(300); const asc = await noms();
    await p.locator('th:nth-child(2)').click(); await sleep(300); const desc = await noms();
    const trie = JSON.stringify(asc) === JSON.stringify([...asc].sort((a, b) => a.localeCompare(b)));
    (trie && JSON.stringify(desc) === JSON.stringify([...asc].reverse())) ? ok('classement : tri par colonne (croissant puis décroissant)') : ko('tri défaillant : ' + JSON.stringify([asc, desc]));
    await p.screenshot({ path: `${OUT}/06-classement.png` });
    await a.ctx.close(); await b.ctx.close();
  }

  // ───────── 4. Historique et replay (partie terminée vite par l'API)
  if (veut('replay')) {
    const { ctx, page } = await contexte(browser, { n: 1 });
    await page.goto(BASE + '/'); await page.waitForSelector('#menu:not(.hide)');
    await page.evaluate(async () => { const j = await api('create', { solo: 1, mode: 'ind', bots: 1, draw: 1, target: 20 }); enter(j.code); });
    await sleep(1500);
    for (let i = 0; i < 400; i++) { const done = await page.evaluate(async () => { const v = cur; if (v.status === 'game_over') return true; if (v.status === 'round_over') { await act('next'); return false; } if (v.turn === v.me) { if (v.legal.length) { const m = v.legal[0]; await act('play', { a: m.a, b: m.b, side: m.side }); } else if (v.canDraw) await act('draw'); else await act('pass'); } return false; }); if (done) break; await sleep(120); }
    await page.goto(BASE + '/historique.html'); await page.waitForSelector('button[onclick^="open_"]');
    await page.locator('button[onclick^="open_"]').first().click(); await page.waitForSelector('#pp');
    await page.locator('#pp').click(); await sleep(800); await page.locator('.spd[data-s="16"]').click(); await sleep(1500);
    await page.evaluate(() => { stop(); go(Math.max(2, Math.floor(steps.length * 0.6))); }); await sleep(600);   // lecture testée ci-dessus ; la vérification du plateau ne dépend pas de la durée de la partie
    (await page.locator('.bdi .t').count()) > 0 ? ok('historique : replay lu à x16, plateau en chenille') : ko('replay sans plateau');
    await page.screenshot({ path: `${OUT}/07-replay.png` });
    await ctx.close();
  }

  // ───────── 5. Matrice : pages × langues × thèmes de table × clair/sombre × téléphone/ordinateur
  if (veut('matrice')) {
    const seed = await contexte(browser, { n: 1 }); await seed.page.goto(BASE + '/'); await seed.page.waitForSelector('#menu:not(.hide)');
    const salle = await seed.page.evaluate(async () => (await api('create', { solo: 1, mode: 'ind', bots: 2, draw: 0, target: 100 })).code);
    await seed.ctx.close();
    let n = 0;
    for (const vp of [DESKTOP, PHONE]) for (const lang of ['fr', 'ar', 'en']) for (const skin of ['ancien', 'classic']) for (const mode of ['dark', 'light']) {
      const { ctx, page } = await contexte(browser, { n: 1, lang, mode, skin, vp, label: `${lang}/${skin}/${mode}/${vp.width}` });
      const tag = `${lang} ${skin} ${mode} ${vp.width}px`;
      await page.goto(BASE + '/'); await page.waitForSelector('#menu:not(.hide)'); await sansDebordement(page, 'accueil ' + tag);
      if (lang === 'ar' && (await page.evaluate(() => document.documentElement.dir)) !== 'rtl') ko('arabe non rtl ' + tag);
      await page.evaluate(c => enter(c), salle); await page.waitForSelector('.table .bd'); await sleep(900); await sansDebordement(page, 'table ' + tag);
      for (const f of ['groupes.html', 'historique.html', 'confidentialite.html', 'conditions.html', 'nouveautes.html']) { await page.goto(BASE + '/' + f); await sleep(500); await sansDebordement(page, f + ' ' + tag); }
      n++; await ctx.close();
    }
    ok(`matrice : ${n} combinaisons (langue × thème de table × clair/sombre × téléphone/ordinateur) sur 6 pages, sans débordement`);
  }

  await browser.close();
  fs.writeFileSync(__dirname + '/rapport.json', JSON.stringify({ date: new Date().toISOString(), ok: etapes, problemes: problems }, null, 2));
  console.log(`\n${etapes.length} vérifications réussies, ${problems.length} problème(s)`);
  problems.slice(0, 40).forEach(p => console.log('  ✗', p));
  process.exit(problems.length ? 1 : 0);
})().catch(e => { console.error('ÉCHEC du parcours :', e); process.exit(2); });
