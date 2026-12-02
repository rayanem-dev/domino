/* Effets de jeu : sons synthétisés (aucun fichier audio), ambiance musicale optionnelle, confettis.
   Tout passe par WebAudio : léger, hors-ligne, et coupé par le bouton 🔊. */
(function () {
  const LS = k => { try { return localStorage.getItem(k) } catch (e) { return null } };
  const SET = (k, v) => { try { localStorage.setItem(k, v) } catch (e) {} };
  let ctx, master, noiseBuf, amb = null;
  const F = window.FX = { on: LS('fx_sound') !== '0', music: LS('fx_music') === '1' };

  function ac() {
    if (!ctx) {
      const C = window.AudioContext || window.webkitAudioContext; if (!C) return null;
      ctx = new C(); master = ctx.createGain(); master.gain.value = .55; master.connect(ctx.destination);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * .5, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  ['pointerdown', 'keydown'].forEach(e => addEventListener(e, () => { if (ac() && F.on && F.music && !amb) startMusic() }, { passive: true }));

  function env(g, t, a, peak, dec) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec); }
  function noise(t, dur, type, f0, f1, peak, q) {
    const s = ctx.createBufferSource(); s.buffer = noiseBuf;
    const f = ctx.createBiquadFilter(); f.type = type; f.Q.value = q || 1; f.frequency.setValueAtTime(f0, t); if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = ctx.createGain(); env(g, t, .004, peak, dur); s.connect(f); f.connect(g); g.connect(master); s.start(t, Math.random() * .2); s.stop(t + dur + .05);
  }
  function tone(t, freq, dur, type, peak, f1) {
    const o = ctx.createOscillator(); o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = ctx.createGain(); env(g, t, .006, peak, dur); o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + .05);
  }
  const play = fn => { if (!F.on || !ac()) return; try { fn(ctx.currentTime) } catch (e) {} };

  // Domino de bois posé sur la table : claquement sec + corps grave + petit rebond
  F.place = (v = 1) => play(t => { const p = .9 + Math.random() * .25;
    noise(t, .05, 'bandpass', 2200 * p, 900, .9 * v, 1.4); tone(t, 150 * p, .12, 'sine', .8 * v, 70);
    noise(t + .045, .03, 'bandpass', 3000 * p, 1500, .35 * v, 2); });
  F.pick = () => play(t => noise(t, .03, 'bandpass', 3500, 2500, .25, 3));
  F.slide = () => play(t => noise(t, .22, 'lowpass', 500, 3200, .3, .7));          // pioche
  F.deal = () => play(t => { for (let i = 0; i < 7; i++) { noise(t + i * .07, .035, 'bandpass', 2600, 1200, .45, 1.6); tone(t + i * .07, 120 + i * 4, .06, 'sine', .3, 80) } });
  F.knock = () => play(t => { tone(t, 130, .14, 'sine', .9, 60); tone(t + .15, 125, .16, 'sine', .9, 55); noise(t, .04, 'lowpass', 900, 400, .4); noise(t + .15, .04, 'lowpass', 900, 400, .4) });
  F.chime = () => play(t => { tone(t, 784, .5, 'sine', .22); tone(t + .11, 1175, .6, 'sine', .18) });
  F.win = () => play(t => [523, 659, 784, 1047, 1319].forEach((f, i) => { tone(t + i * .11, f, .5, 'triangle', .3); tone(t + i * .11, f * 2, .35, 'sine', .08) }));
  F.lose = () => play(t => { tone(t, 392, .45, 'triangle', .25, 370); tone(t + .25, 294, .7, 'triangle', .25, 270) });
  F.round = () => play(t => [440, 554, 659].forEach((f, i) => tone(t + i * .09, f, .35, 'triangle', .22)));

  // Ambiance : bourdon doux + notes d'oud lointaines (gamme hijaz)
  const HIJAZ = [293.66, 311.13, 369.99, 392, 440, 466.16, 523.25, 587.33];
  function startMusic() {
    if (amb || !ac()) return;
    const g = ctx.createGain(); g.gain.value = 0; g.gain.linearRampToValueAtTime(.18, ctx.currentTime + 3); g.connect(master);
    const drones = [73.42, 110, 146.83].map((f, i) => { const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f; o.detune.value = i * 4 - 4;
      const og = ctx.createGain(); og.gain.value = .5 / (i + 1); o.connect(og); og.connect(g); o.start(); return o });
    const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = .12; lg.gain.value = .06; lfo.connect(lg); lg.connect(g.gain); lfo.start();
    let n = 3, timer;
    const pluck = () => { if (!amb) return; const t = ctx.currentTime;
      n = Math.max(0, Math.min(HIJAZ.length - 1, n + Math.round((Math.random() - .5) * 4)));
      const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = HIJAZ[n];
      const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(2400, t); f.frequency.exponentialRampToValueAtTime(500, t + 1.4);
      const pg = ctx.createGain(); env(pg, t, .01, .22, 1.6); o.connect(f); f.connect(pg); pg.connect(g); o.start(t); o.stop(t + 1.8);
      timer = setTimeout(pluck, 1800 + Math.random() * 4200); amb.timer = timer };
    amb = { g, drones, lfo, timer: null }; pluck();
  }
  function stopMusic() { if (!amb) return; const a = amb; amb = null; clearTimeout(a.timer); a.g.gain.cancelScheduledValues(ctx.currentTime); a.g.gain.linearRampToValueAtTime(0, ctx.currentTime + .6);
    setTimeout(() => { a.drones.forEach(o => o.stop()); a.lfo.stop(); a.g.disconnect() }, 800) }

  // Confettis dorés (victoire)
  F.confetti = () => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const c = document.createElement('canvas'); c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:99';
    c.width = innerWidth; c.height = innerHeight; document.body.appendChild(c); const x = c.getContext('2d');
    const col = ['#f0c878', '#d3a24f', '#fff3c9', '#c0392b', '#2e86c1', '#f5f0e1'];
    const P = Array.from({ length: 140 }, () => ({ x: c.width / 2 + (Math.random() - .5) * 200, y: c.height * .55, vx: (Math.random() - .5) * 14, vy: -Math.random() * 16 - 4, r: Math.random() * 6 + 3, a: Math.random() * 6, va: (Math.random() - .5) * .4, c: col[(Math.random() * col.length) | 0] }));
    let f = 0; (function step() { x.clearRect(0, 0, c.width, c.height);
      P.forEach(p => { p.vy += .35; p.x += p.vx; p.y += p.vy; p.vx *= .99; p.a += p.va; x.save(); x.translate(p.x, p.y); x.rotate(p.a); x.fillStyle = p.c; x.fillRect(-p.r, -p.r / 2, p.r * 2, p.r); x.restore() });
      if (++f < 150) requestAnimationFrame(step); else c.remove() })();
  };

  // Réaction aux changements d'état (pv = ancienne vue, v = nouvelle vue)
  F.events = (pv, v) => {
    if (!pv) return;
    const n = v.board.length - pv.board.length, newRound = v.round !== pv.round && v.status === 'playing';
    let delay = 0;
    if (newRound) { F.deal(); delay = 600 }
    else if (n > 0) { for (let i = 0; i < n; i++) setTimeout(() => F.place(.8 + Math.random() * .3), i * 280); delay = n * 280 + 120 }
    else if (v.status === 'playing' && v.boneyard < pv.boneyard) F.slide();
    else if (v.status === 'playing' && v.turn !== pv.turn && v.board.length === pv.board.length && v.boneyard === pv.boneyard && v.round === pv.round) F.knock();
    const over = v.status !== pv.status && (v.status === 'round_over' || v.status === 'game_over');
    if (over && v.last) {
      const w = v.last.win, t = v.mode === 'team', mine = w !== null && v.me >= 0 && (t ? v.me % 2 === w : v.me === w);
      setTimeout(() => { if (v.status === 'game_over') { const gw = v.gameWinner, gm = gw !== null && v.me >= 0 && (t ? v.me % 2 === gw : v.me === gw); gm ? (F.win(), F.confetti()) : F.lose() } else mine ? F.win() : F.round() }, delay + 150);
    } else if (v.status === 'playing' && v.me >= 0 && v.turn === v.me && (pv.turn !== pv.me || v.round !== pv.round)) setTimeout(F.chime, delay + 80);
  };

  // Boutons son / musique
  function bar() {
    const b = document.createElement('div'); b.id = 'fxbar';
    const t = s => (window.tr ? window.tr(s) : s);
    b.innerHTML = '<button id="fxs" class="alt"></button><button id="fxm" class="alt"></button>'; document.body.appendChild(b);
    const upd = () => { const s = b.children[0], m = b.children[1]; s.textContent = F.on ? '🔊' : '🔇'; m.textContent = F.music ? '🎵' : '🎶'; m.style.opacity = F.music ? 1 : .55; s.title = t('Son'); m.title = t('Musique d’ambiance') };
    b.children[0].onclick = () => { F.on = !F.on; SET('fx_sound', F.on ? 1 : 0); if (!F.on) stopMusic(); else if (F.music) startMusic(); upd(); if (F.on) F.pick() };
    b.children[1].onclick = () => { F.music = !F.music; SET('fx_music', F.music ? 1 : 0); ac(); if (F.music && F.on) startMusic(); else stopMusic(); upd() };
    upd(); window.addEventListener('langchange', upd);
  }
  if (document.body) bar(); else addEventListener('DOMContentLoaded', bar);
})();
