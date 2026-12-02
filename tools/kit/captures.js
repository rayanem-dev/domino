/* Captures propres du kit : 6 écrans × (FR + AR, + EN pour les documents anglais), données 100 % fictives (pseudos du jeu d'essai, aucun vrai nom ni photo).
   Prérequis : DB=domino_kit PORT=8101 sh tests/e2e/lancer.sh /tmp/domino-kit
   Lancer    : BASE=http://127.0.0.1:8101 NODE_PATH=$(npm root -g) node tools/kit/captures.js
   Sortie    : kit/captures/<fr|ar>-0N-<nom>.png */
const { chromium } = require('playwright');
const fs = require('fs');
const BASE = process.env.BASE || 'http://127.0.0.1:8101';
const OUT = __dirname + '/../../kit/captures';
fs.mkdirSync(OUT, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const VP = { width: 1280, height: 800 };

async function ctxFor(browser, n, lang) {
  const ctx = await browser.newContext({ viewport: VP, deviceScaleFactor: 1.5 });
  await ctx.addInitScript(l => { try { localStorage.setItem('dom-lang', l); localStorage.setItem('lang', l); localStorage.setItem('dom-theme', 'dark'); localStorage.setItem('theme', 'ancien'); localStorage.setItem('fx_sound', '0'); } catch (e) {} }, lang);
  await ctx.route(/accounts\.google\.com\/gsi/, r => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.fulfill({ status: 200, contentType: 'text/css', body: '' }));
  const page = await ctx.newPage();
  page.on('dialog', d => d.accept(''));
  await page.request.get(`${BASE}/login.php?u=${n}`);
  return { ctx, page };
}
const api = (page, action, d = {}) => page.evaluate(async ([a, d]) => (await (await fetch('api.php', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: a, ...d }) })).json()), [action, d]);
const view = async (page, code) => (await api(page, 'state', { code })).view;
// Joue un coup pour le joueur de cette page (premier coup légal, ou piocher / passer).
async function coup(page, code) {
  const v = await view(page, code); if (!v || v.status !== 'playing' || v.turn !== v.me) return false;
  if (v.legal.length) { const m = v.legal[(Math.random() * v.legal.length) | 0]; await api(page, 'play', { code, a: m.a, b: m.b, side: m.side }); }
  else if (v.canDraw) await api(page, 'draw', { code }); else await api(page, 'pass', { code });
  return true;
}
async function jouerJusque(pages, code, cond, max = 400) {
  for (let i = 0; i < max; i++) {
    const v = await view(pages[0], code); if (cond(v)) return v;
    if (v.status === 'round_over') { await api(pages[0], 'next', { code }); continue; }
    let a = false; for (const p of pages) a = (await coup(p, code)) || a; if (!a) await sleep(150);
  }
  throw new Error('condition non atteinte');
}
async function shoot(page, nom, h = 800, full = false) {
  await page.addStyleTag({ content: '#fxbar{display:none!important}' });
  await page.setViewportSize({ width: 1280, height: h }); await sleep(2400); await page.screenshot({ path: `${OUT}/${nom}.png`, fullPage: full }); console.log('capture', nom);
}

(async () => {
  const browser = await chromium.launch();
  const U = []; for (let n = 1; n <= 8; n++) U.push(await ctxFor(browser, n, 'fr'));
  const P = U.map(x => x.page); for (const p of P) await p.goto(BASE + '/');
  await sleep(800);

  // ── Groupe « Les Amis du Café » : 8 membres, saison, 16 parties saisies
  const gid = (await api(P[0], 'group_create', { name: 'Les Amis du Café' })).id;
  const code = (await api(P[0], 'group_view', { id: gid })).group.code;
  for (let i = 1; i < 8; i++) await api(P[i], 'group_join', { code });
  const champ = (await api(P[0], 'champ_create', { id: gid, name: 'Saison d\'hiver 2026', target: 100 })).id;
  const mem = (await api(P[0], 'group_view', { id: gid })).members.map(m => m.id);
  const parties = [[0, 1, 2, 3, 100, 62], [4, 5, 6, 7, 100, 48], [0, 2, 1, 3, 87, 100], [4, 6, 5, 7, 100, 71], [0, 3, 4, 7, 100, 55], [1, 2, 5, 6, 93, 100],
    [0, 1, 4, 5, 100, 80], [2, 3, 6, 7, 100, 36], [0, 4, 1, 5, 100, 67], [2, 6, 3, 7, 100, 59], [0, 5, 2, 7, 76, 100], [1, 4, 3, 6, 100, 82], [0, 6, 1, 7, 100, 44], [2, 4, 3, 5, 100, 90], [0, 7, 2, 6, 100, 63], [1, 3, 4, 6, 100, 51]];
  for (const [a1, a2, b1, b2, sa, sb] of parties) await api(P[0], 'match_add', { champ, a1: mem[a1], a2: mem[a2], b1: mem[b1], b2: mem[b2], score_a: sa, score_b: sb, date: '2026-11-' + String(10 + parties.findIndex(x => x[0] === a1 && x[1] === a2 && x[4] === sa)).padStart(2, '0') });

  // ── Table de jeu : solo contre 2 bots, chaîne bien visible
  const solo = (await api(P[0], 'create', { solo: 1, mode: 'ind', bots: 2, draw: 0, target: 100 })).code;
  await jouerJusque([P[0]], solo, v => v.board.length >= 11 && v.turn === v.me && v.status === 'playing', 120);

  // ── Équipes 2 contre 2 : manche terminée puis nouvelle manche en cours, scores affichés
  const eq = (await api(P[0], 'create', { mode: 'team' })).code;
  for (const i of [1, 2, 3]) await api(P[i], 'join', { code: eq });
  await api(P[0], 'start', { code: eq });
  await jouerJusque(P.slice(0, 4), eq, v => v.status === 'round_over', 300);
  await api(P[0], 'next', { code: eq });
  await jouerJusque(P.slice(0, 4), eq, v => v.board.length >= 10 && v.status === 'playing' && v.turn === v.me, 300);

  // ── Replay : partie solo courte menée à son terme
  const rp = (await api(P[1], 'create', { solo: 1, mode: 'ind', bots: 1, draw: 1, target: 20 })).code;
  await jouerJusque([P[1]], rp, v => v.status === 'game_over', 600);
  const hid = (await view(P[1], rp)).hid;

  for (const lang of ['fr', 'ar', 'en']) {
    const { ctx, page } = await ctxFor(browser, 1, lang);
    // 1 accueil
    await page.goto(BASE + '/'); await page.waitForSelector('#menu:not(.hide)'); await shoot(page, `${lang}-01-accueil`);
    // 2 table de jeu (solo)
    await page.evaluate(c => enter(c), solo); await page.waitForSelector('.bdi .t'); await shoot(page, `${lang}-02-table`, 900, true);
    await page.locator('.table').screenshot({ path: `${OUT}/${lang}-02-table-seule.png` });
    // 3 équipes
    await page.evaluate(c => enter(c), eq); await page.waitForSelector('.bdi .t'); await shoot(page, `${lang}-03-equipes`, 900, true);
    // 4 championnat : journal (saison + dernières parties) ; 5 classement
    await page.goto(BASE + `/groupes.html?g=${gid}&tab=games`); await page.waitForSelector('table'); await shoot(page, `${lang}-04-championnat`);
    await page.goto(BASE + `/groupes.html?g=${gid}`); await page.waitForSelector('table'); await shoot(page, `${lang}-05-classement`);
    // 6 replay : à mi-parcours de la 1re manche
    const r2 = await ctxFor(browser, 2, lang);
    await r2.page.goto(BASE + `/historique.html?id=${hid}`); await r2.page.waitForSelector('#pp');
    await r2.page.evaluate(() => { go(Math.max(3, Math.floor(steps.length * 0.45))); });
    await shoot(r2.page, `${lang}-06-replay`, 900, true); await r2.ctx.close();
    await ctx.close();
  }
  for (const x of U) await x.ctx.close();
  await browser.close(); console.log('terminé');
})().catch(e => { console.error('ÉCHEC', e); process.exit(1); });
