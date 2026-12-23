/* Aucun élément fixe / collant visible ne doit en recouvrir un autre (pastille Installer, « ? », boutons son / musique / thème, vocal, sélecteurs de basdepage, …).
   Mesure par RECTANGLES sur tous les écrans : connexion, menu (invité et compte), salon, partie (solo et à deux avec vocal), résultats de manche, groupes, historique, pages légales.
   390 px et ordinateur, FR / AR / EN, clair / sombre. Ignore les couches pointer-events:none. NODE_PATH=$(npm root -g) node tests/e2e/recouvrement.js */
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://127.0.0.1:8100', sleep = ms => new Promise(r => setTimeout(r, ms));
const PHONE = { width: 390, height: 844 }, DESK = { width: 1280, height: 860 };
const problemes = []; let mesures = 0;
const MESURE = () => {
  const vis = e => { for (let n = e; n && n.nodeType === 1; n = n.parentElement) { const s = getComputedStyle(n); if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity === 0 || s.pointerEvents === 'none' && n === e) return false; } return true; };
  const el = [...document.querySelectorAll('body *')].filter(e => { const s = getComputedStyle(e); return (s.position === 'fixed' || s.position === 'sticky') && vis(e); })
    .filter(e => { const r = e.getBoundingClientRect(); return r.width > 4 && r.height > 4 && getComputedStyle(e).pointerEvents !== 'none' && r.bottom > 0 && r.right > 0 && r.left < innerWidth && r.top < innerHeight; });
  const nom = e => (e.id ? '#' + e.id : '') + (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.') : '') || e.tagName.toLowerCase();
  const sel = el.filter(a => !el.some(b => b !== a && b.contains(a)));                         // on garde les éléments les plus externes
  const out = [];
  for (let i = 0; i < sel.length; i++) for (let j = i + 1; j < sel.length; j++) {
    const a = sel[i], b = sel[j]; if (a.contains(b) || b.contains(a)) continue;
    const r = a.getBoundingClientRect(), q = b.getBoundingClientRect(); const w = Math.min(r.right, q.right) - Math.max(r.left, q.left), h = Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top);
    if (w > 1 && h > 1) out.push(`${nom(a)} × ${nom(b)} (${Math.round(w)}×${Math.round(h)} px)`);
  }
  return { n: sel.length, out };
};
async function ctx(b, vp, lang, mode, extra = {}) {
  const c = await b.newContext({ viewport: vp, deviceScaleFactor: 1, isMobile: vp.width < 500, hasTouch: vp.width < 500, permissions: ['microphone'], ...extra });
  await c.addInitScript(([l, m]) => { try { localStorage.setItem('dom-lang', l); localStorage.setItem('lang', l); localStorage.setItem('dom-theme', m); localStorage.setItem('fx_sound', '0'); } catch (e) {} }, [lang, mode]);
  await c.route(/accounts\.google\.com\/gsi/, r => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' }));
  return c;
}
async function mesurer(p, tag) { await sleep(700); const r = await p.evaluate(MESURE); mesures++; r.out.forEach(o => problemes.push(`${tag} : ${o}`)); }
(async () => {
  const b = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
  for (const vp of [PHONE, DESK]) for (const lang of ['fr', 'ar', 'en']) for (const mode of ['dark', 'light']) {
    const T = `${vp.width}px ${lang} ${mode}`;
    // connexion + invité
    let c = await ctx(b, vp, lang, mode); let p = await c.newPage(); p.on('pageerror', e => problemes.push(`${T} : erreur JS ${e.message}`));
    await p.goto(BASE + '/'); await p.waitForSelector('#guestbtn'); await mesurer(p, `${T} · connexion`);
    await p.click('#guestbtn'); await p.waitForSelector('#menu:not(.hide)'); await mesurer(p, `${T} · menu invité`);
    await p.evaluate(async () => { const j = await api('create', { solo: 1, mode: 'ind', bots: 1, draw: 1, target: 20 }); enter(j.code); }); await p.waitForSelector('.table .bd');
    await mesurer(p, `${T} · salle solo (début)`);
    for (let i = 0; i < 25; i++) { await p.evaluate(async () => { const v = cur; if (v.status === 'playing' && v.turn === v.me) { if (v.legal.length) { const m = v.legal[0]; await act('play', { a: m.a, b: m.b, side: m.side }); } else if (v.canDraw) await act('draw'); else await act('pass'); } }); await sleep(450); if (await p.evaluate(() => cur.board.length >= 8)) break; }
    await mesurer(p, `${T} · partie en cours`);
    for (let i = 0; i < 300 && (await p.evaluate(() => cur.status)) === 'playing'; i++) { await p.evaluate(async () => { const v = cur; if (v.turn === v.me) { if (v.legal.length) { const m = v.legal[0]; await act('play', { a: m.a, b: m.b, side: m.side }); } else if (v.canDraw) await act('draw'); else await act('pass'); } }); await sleep(120); }
    await sleep(2500); await mesurer(p, `${T} · résultats (${await p.evaluate(() => cur.status)})`);
    await c.close();
    // compte : menu, salon + partie à deux avec vocal
    const c1 = await ctx(b, vp, lang, mode), c2 = await ctx(b, vp, lang, mode); const p1 = await c1.newPage(), p2 = await c2.newPage();
    for (const [pp, n] of [[p1, 1], [p2, 2]]) { pp.on('pageerror', e => problemes.push(`${T} : erreur JS ${e.message}`)); await pp.request.get(`${BASE}/login.php?u=${n}`); }
    await p1.goto(BASE + '/'); await p1.waitForSelector('#menu:not(.hide)'); await mesurer(p1, `${T} · menu compte`);
    await p1.locator('input[name=max][value="2"]').check({ force: true }); await p1.locator('button[onclick="create()"]').click(); await p1.waitForSelector('.code');
    const code = (await p1.locator('.code').innerText()).trim(); await mesurer(p1, `${T} · salon`);
    await p2.goto(`${BASE}/?room=${code}`); await p2.waitForSelector('.code, .table'); await sleep(2500);
    await p1.locator('button[onclick="act(\'start\')"]').click(); await sleep(5000); await mesurer(p1, `${T} · partie à deux avec vocal`);
    await c1.close(); await c2.close();
    // pages
    c = await ctx(b, vp, lang, mode); p = await c.newPage(); await p.request.get(`${BASE}/login.php?u=1`);
    for (const f of ['groupes.html', 'historique.html', 'confidentialite.html', 'conditions.html', 'nouveautes.html']) { await p.goto(`${BASE}/${f}`); await sleep(300); await mesurer(p, `${T} · ${f}`); }
    await c.close(); process.stdout.write('.');
  }
  await b.close();
  const uniques = [...new Set(problemes)];
  console.log(`\n${mesures} écrans mesurés (rectangles des éléments fixed / sticky visibles) : ${uniques.length ? uniques.length + ' recouvrement(s)' : 'aucun recouvrement'}`);
  uniques.slice(0, 40).forEach(x => console.log('  ✗', x)); process.exit(uniques.length ? 1 : 0);
})().catch(e => { console.error('ÉCHEC', e); process.exit(2); });
