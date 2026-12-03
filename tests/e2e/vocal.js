/* Vocal AUTOMATIQUE : 2 à 4 joueurs entrent dans la salle (micro simulé) ; sans aucun clic ils doivent tous être « connectés » entre eux.
   Puis un joueur quitte le vocal (✖) : il n'est pas ré-enrôlé, les autres restent connectés. NODE_PATH=$(npm root -g) node tests/e2e/vocal.js [nb_joueurs] */
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://127.0.0.1:8100', N = +(process.argv[2] || 2), sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required'] });
  const errs = []; const pages = [];
  for (let n = 1; n <= N; n++) {
    const ctx = await b.newContext({ viewport: { width: 1100, height: 900 }, permissions: ['microphone'] });
    await ctx.addInitScript(() => { try { localStorage.setItem('dom-lang', 'fr'); localStorage.setItem('fx_sound', '0') } catch (e) {} });
    await ctx.route(/accounts\.google\.com\/gsi/, r => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' }));
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(`u${n}: ${e.message}`)); await p.request.get(`${BASE}/login.php?u=${n}`); pages.push(p);
  }
  const [p1] = pages; await p1.goto(BASE + '/'); await p1.waitForSelector('#menu:not(.hide)');
  await p1.locator(`input[name=max][value="${Math.max(2, N)}"]`).check({ force: true }); await p1.locator('button[onclick="create()"]').click(); await p1.waitForSelector('.code');
  const code = (await p1.locator('.code').innerText()).trim();
  for (const p of pages.slice(1)) await p.goto(`${BASE}/?room=${code}`);
  for (const p of pages) await p.waitForSelector('.code, .table', { timeout: 15000 });
  if (N >= 2) { await sleep(2500); await p1.locator('button[onclick="act(\'start\')"]').click(); await sleep(2000); }
  const t0 = Date.now(); const etat = async () => Promise.all(pages.map(p => p.evaluate(() => [...document.querySelectorAll('#voice .dot')].map(d => d.classList.contains('ok')))));
  let ok = false, e;
  for (let i = 0; i < 40 && !ok; i++) { await sleep(1000); e = await etat(); ok = e.every(a => a.length === N - 1 && a.every(Boolean)); }
  console.log(ok ? `✓ vocal automatique : ${N} joueurs connectés entre eux en ${((Date.now() - t0) / 1000).toFixed(1)} s, sans aucun clic` : '✗ vocal : connexions ' + JSON.stringify(e));
  let ok2 = true;
  if (ok && N >= 3) {   // le dernier joueur quitte : pas de ré-enrôlement automatique, les autres gardent leur connexion
    const pl = pages[N - 1]; await pl.locator('#voice button[onclick="voiceLeave()"]').click(); await sleep(7000);
    const reste = await pl.locator('#voice button[onclick="voiceJoin()"]').count();
    const autres = await Promise.all(pages.slice(0, N - 1).map(p => p.evaluate(() => [...document.querySelectorAll('#voice .dot')].filter(d => d.classList.contains('ok')).length)));
    ok2 = reste === 1 && autres.every(n => n === N - 2);
    console.log(ok2 ? '✓ celui qui quitte le vocal n\'est pas ré-enrôlé ; les autres restent connectés entre eux' : '✗ après sortie : bouton rejoindre=' + reste + ', connexions des autres=' + JSON.stringify(autres));
  }
  ok = ok && ok2;
  if (errs.length) console.log('erreurs JS :', JSON.stringify(errs));
  await b.close(); process.exit(ok && !errs.length ? 0 : 1);
})();
