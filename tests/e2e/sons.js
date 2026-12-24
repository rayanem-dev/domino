/* Sons : rend hors ligne (OfflineAudioContext) la musique d'ambiance (2 thèmes) et les effets de début / fin de manche / partie, puis contrôle :
   pas d'erreur, signal non nul, aucune saturation (crête < 1). Contrôle aussi les flashs sur la table (créés, sans clic bloqué, supprimés).
   NODE_PATH=$(npm root -g) node tests/e2e/sons.js */
const { chromium } = require('playwright'); const BASE = process.env.BASE || 'http://127.0.0.1:8100';
(async () => {
  const b = await chromium.launch(); const bad = [];
  for (const theme of ['ancien', 'classic']) {
    const c = await b.newContext({ viewport: { width: 1100, height: 900 } });
    await c.addInitScript(([t]) => { try { localStorage.setItem('dom-lang', 'fr'); localStorage.setItem('theme', t); localStorage.setItem('fx_sound', '1'); } catch (e) {}
      OfflineAudioContext.prototype.resume = () => Promise.resolve(); window.__ctxs = []; window.AudioContext = function () { const x = new OfflineAudioContext(2, 44100 * 200, 44100); window.__ctxs.push(x); return x; }; }, [theme]);
    await c.route(/accounts\.google\.com\/gsi/, r => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' }));
    const p = await c.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); await p.goto(BASE + '/'); await p.waitForSelector('#guestbtn');
    const r = await p.evaluate(async () => {
      const out = {}; FX.on = true; FX.music = true;
      // effets : chacun rendu seul (contexte propre) pour mesurer sa durée et sa crête
      const mesure = async (nom, fn) => { window.__ctxs.length = 0; document.getElementById('fxm') && 0; FX_RESET(); fn(); const x = window.__ctxs[0]; const buf = await x.startRendering(); const d = buf.getChannelData(0); let pk = 0, last = 0; for (let i = 0; i < d.length; i++) { const a = Math.abs(d[i]); if (a > pk) pk = a; if (a > .003) last = i } out[nom] = { crete: +pk.toFixed(2), duree: +(last / 44100).toFixed(1) }; };
      return out;
    }).catch(e => ({ err: e.message }));
    // l'état audio du module est interne : on teste via l'API publique, un contexte par essai (rechargement de page)
    const essais = [['debut', "FX.debut()"], ['manche gagnée', "FX.finManche(true)"], ['manche perdue', "FX.finManche(false)"], ['partie gagnée', "FX.finPartie(true)"], ['partie perdue', "FX.finPartie(false)"], ['musique (2 min 40)', "document.getElementById('fxm').click()"]];
    for (const [nom, js] of essais) {
      await p.reload(); await p.waitForSelector('#guestbtn');
      const m = await p.evaluate(async js => { FX.on = true; if (js.includes('fxm')) { FX.music = false } eval(js); await new Promise(r => setTimeout(r, 1500)); const x = window.__ctxs[0]; if (!x) return { err: 'aucun contexte audio' };
        const buf = await x.startRendering(); const d = buf.getChannelData(0); let pk = 0, last = 0, e = 0; for (let i = 0; i < d.length; i++) { const a = Math.abs(d[i]); e += d[i] * d[i]; if (a > pk) pk = a; if (a > .003) last = i } return { crete: +pk.toFixed(2), duree: +(last / 44100).toFixed(1), rms: +Math.sqrt(e / d.length).toFixed(4) } }, js);
      const ok = !m.err && m.crete > .02 && m.crete < 1 && (nom.startsWith('musique') ? m.duree > (theme === 'ancien' ? 100 : 10) && m.rms > (theme === 'ancien' ? .01 : .006) : m.duree > .8);
      console.log(ok ? '✓' : '✗', theme.padEnd(7), nom.padEnd(20), JSON.stringify(m)); if (!ok) bad.push(theme + ' ' + nom + ' ' + JSON.stringify(m));
    }
    if (errs.length) bad.push(theme + ' erreurs JS : ' + errs.join(' | ')); await c.close();
  }
  // flashs visuels (page jeu, sans audio) : créés, au bon endroit, sans bloquer les clics, puis supprimés
  { const c = await b.newContext({ viewport: { width: 1100, height: 900 } }); await c.addInitScript(() => { try { localStorage.setItem('dom-lang', 'fr'); localStorage.setItem('fx_sound', '0'); } catch (e) {} });
    await c.route(/accounts\.google\.com\/gsi/, r => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' })); const p = await c.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto(BASE + '/'); await p.waitForSelector('#guestbtn'); await p.click('#guestbtn'); await p.waitForSelector('#menu:not(.hide)'); await p.click('button[onclick="solo()"]'); await p.waitForSelector('.table .bd'); await new Promise(r => setTimeout(r, 800));
    for (const k of ['debut', 'manche-gagne', 'manche-perdu', 'partie-gagne', 'partie-perdu']) {
      const r = await p.evaluate(async k => { FX.flash(k); await new Promise(r => setTimeout(r, 300)); const f = document.querySelector('.fx-flash'), t = document.querySelector('.table').getBoundingClientRect(); if (!f) return { err: 'absent' };
        const q = f.getBoundingClientRect(); const res = { sur_table: Math.abs(q.left - t.left) < 2 && Math.abs(q.width - t.width) < 2, clics: getComputedStyle(f).pointerEvents === 'none', anim: getComputedStyle(f, '::before').animationName }; await new Promise(r => setTimeout(r, 2200)); res.supprime = !document.querySelector('.fx-flash'); return res }, k);
      const ok = !r.err && r.sur_table && r.clics && r.supprime && /fxburst/.test(r.anim); console.log(ok ? '✓' : '✗', 'flash', k.padEnd(14), JSON.stringify(r)); if (!ok) bad.push('flash ' + k + ' ' + JSON.stringify(r)); }
    // branchement réel : début de manche, fin de manche gagnée, fin de partie perdue
    const base = { board: [], boneyard: 0, turn: 0, me: 0, mode: 'ind', last: null, gameWinner: null, round: 1 };
    const cas = [['début de manche', { ...base, status: 'lobby', round: 0 }, { ...base, status: 'playing', round: 1 }, 'fx-debut'],
      ['fin de manche gagnée', { ...base, status: 'playing' }, { ...base, status: 'round_over', last: { win: 0 } }, 'fx-manche-gagne'],
      ['fin de partie perdue', { ...base, status: 'playing' }, { ...base, status: 'game_over', last: { win: 1 }, gameWinner: 1 }, 'fx-partie-perdu']];
    for (const [nom, pv, v, cl] of cas) { const r = await p.evaluate(async ([pv, v, cl]) => { FX.events(pv, v); for (let i = 0; i < 30; i++) { await new Promise(r => setTimeout(r, 100)); if (document.querySelector('.' + cl)) return true } return false }, [pv, v, cl]);
      console.log(r ? '✓' : '✗', 'événement', nom.padEnd(22), '→ flash', cl); if (!r) bad.push('événement ' + nom); await p.waitForTimeout(2200); }
    if (errs.length) bad.push('flash erreurs JS : ' + errs.join(' | ')); await c.close(); }
  await b.close(); console.log(bad.length ? `\n${bad.length} problème(s)` : '\nsons et flashs : OK'); process.exit(bad.length ? 1 : 0);
})();
