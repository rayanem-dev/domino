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
  function noise(t, dur, type, f0, f1, peak, q, dest) {
    const s = ctx.createBufferSource(); s.buffer = noiseBuf;
    const f = ctx.createBiquadFilter(); f.type = type; f.Q.value = q || 1; f.frequency.setValueAtTime(f0, t); if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = ctx.createGain(); env(g, t, .004, peak, dur); s.connect(f); f.connect(g); g.connect(dest || master); s.start(t, Math.random() * .2); s.stop(t + dur + .05);
  }
  function tone(t, freq, dur, type, peak, f1, dest) {
    const o = ctx.createOscillator(); o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = ctx.createGain(); env(g, t, .006, peak, dur); o.connect(g); g.connect(dest || master); o.start(t); o.stop(t + dur + .05);
  }
  const play = fn => { if (!F.on || !ac()) return; try { fn(ctx.currentTime) } catch (e) {} };

  // Domino de bois posé sur la table : claquement sec + corps grave + petit rebond
  F.place = (v = 1) => play(t => { const p = .9 + Math.random() * .25;
    noise(t, .05, 'bandpass', 2200 * p, 900, .9 * v, 1.4); tone(t, 150 * p, .12, 'sine', .8 * v, 70);
    noise(t + .045, .03, 'bandpass', 3000 * p, 1500, .35 * v, 2); });
  F.pick = () => play(t => noise(t, .03, 'bandpass', 3500, 2500, .25, 3));
  F.slide = () => play(t => noise(t, .22, 'lowpass', 500, 3200, .3, .7));          // pioche
  F.deal = () => play(t => { for (let i = 0; i < 7; i++) { noise(t + i * .14, .035, 'bandpass', 2600, 1200, .45, 1.6); tone(t + i * .14, 120 + i * 4, .06, 'sine', .3, 80) } });
  F.knock = () => play(t => { tone(t, 130, .14, 'sine', .9, 60); tone(t + .15, 125, .16, 'sine', .9, 55); noise(t, .04, 'lowpass', 900, 400, .4); noise(t + .15, .04, 'lowpass', 900, 400, .4) });
  F.chime = () => play(t => { tone(t, 784, .5, 'sine', .22); tone(t + .11, 1175, .6, 'sine', .18) });
  F.win = () => play(t => [523, 659, 784, 1047, 1319].forEach((f, i) => { tone(t + i * .11, f, .5, 'triangle', .3); tone(t + i * .11, f * 2, .35, 'sine', .08) }));
  F.lose = () => play(t => { tone(t, 392, .45, 'triangle', .25, 370); tone(t + .25, 294, .7, 'triangle', .25, 270) });
  F.round = () => play(t => [440, 554, 659].forEach((f, i) => tone(t + i * .09, f, .35, 'triangle', .22)));

  // ---- Ambiance : thème « ancien » = oud lent en maqam hijaz sur bourdon ; thème « classic » = piano doux et calme ----
  const theme = () => document.documentElement.dataset.table === 'classic' ? 'classic' : 'ancien';
  let reverb;
  function rev() {
    if (reverb) return reverb;
    const len = ctx.sampleRate * 3, ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3) }
    reverb = ctx.createConvolver(); reverb.buffer = ir; const g = ctx.createGain(); g.gain.value = .6; reverb.connect(g); g.connect(master); return reverb;
  }
  // Corde pincée (Karplus-Strong) : timbre proche du oud, calculé une fois par note
  const ksCache = {};
  function ks(freq, dur, decay) {
    const key = freq + '/' + dur; if (ksCache[key]) return ksCache[key];
    const sr = ctx.sampleRate, N = Math.max(2, Math.round(sr / freq)), len = Math.floor(sr * dur), b = ctx.createBuffer(1, len, sr), d = b.getChannelData(0), line = new Float32Array(N);
    for (let i = 0; i < N; i++) line[i] = (Math.random() * 2 - 1) * (i < N * .5 ? 1 : .6);
    let p = 0; for (let i = 0; i < len; i++) { const a = line[p], c = line[(p + 1) % N]; line[p] = decay * (a + c) / 2; d[i] = a; p = (p + 1) % N }
    const fade = Math.floor(sr * .15); for (let i = 0; i < fade; i++) d[len - 1 - i] *= i / fade;
    return ksCache[key] = b;
  }
  const N = { C3: 130.81, D3: 146.83, E3: 164.81, G3: 196, A3: 220, B3: 246.94, C4: 261.63, Eb4: 311.13, D4: 293.66, Fs4: 369.99, G4: 392, A4: 440, Bb4: 466.16, C5: 523.25, D5: 587.33, E5: 659.25, G5: 783.99, A5: 880, F3: 174.61 };
  const OUD = [
    [['A4', 1], ['G4', .5], ['Fs4', .5], ['Eb4', 1], ['D4', 2.5]],
    [['D4', .75], ['Eb4', .75], ['Fs4', 1], ['G4', 1], ['A4', 1.5], ['Bb4', .5], ['A4', 1], ['G4', 2]],
    [['Bb4', 1], ['A4', .5], ['G4', .5], ['Fs4', 1], ['Eb4', .5], ['D4', .5], ['C4', .5], ['D4', 3]],
    [['D5', 1], ['C5', .5], ['Bb4', .5], ['A4', 1.5], ['G4', .5], ['Fs4', .5], ['Eb4', 1], ['D4', 3]]];
  N.C4 = 261.63;
  function startMusic() {
    if (amb || !ac() || !F.on) return;
    const style = theme(), bus = ctx.createGain(); bus.gain.value = 0; bus.gain.linearRampToValueAtTime(style === 'classic' ? .5 : .6, ctx.currentTime + 4);
    bus.connect(master); const send = ctx.createGain(); send.gain.value = .55; bus.connect(send); send.connect(rev());
    const a = amb = { bus, timers: [], nodes: [], style };
    const later = (fn, ms) => { const t = setTimeout(() => amb === a && fn(), ms); a.timers.push(t) };
    const osc = (f, type, vol) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; const g = ctx.createGain(); g.gain.value = vol; o.connect(g); g.connect(bus); o.start(); a.nodes.push(o); return g };
    if (style === 'ancien') {
      // Pièce en ré hijaz : A (thème) – A' (variation + darbouka) – B (registre aigu, ney) – retour de A. Croche = 0,36 s.
      const E = .36, hz = Object.assign({ Eb5: 622.25, F5: 698.46, Fs5: 739.99, G3: 196, Bb3: 233.08, C4: 261.63 }, N);
      const A1 = [['A4', 4], ['Bb4', 2], ['A4', 2], ['G4', 4], ['Fs4', 4], ['G4', 2], ['A4', 2], ['G4', 2], ['Fs4', 2], ['Eb4', 4], ['D4', 4],
        ['Eb4', 2], ['Fs4', 2], ['G4', 4], ['A4', 4], ['Bb4', 4], ['A4', 2], ['G4', 2], ['Fs4', 4], ['Eb4', 4], ['D4', 8]];
      const A2 = [['D4', 4], ['Eb4', 2], ['Fs4', 2], ['G4', 4], ['A4', 4], ['Bb4', 4], ['C5', 2], ['Bb4', 2], ['A4', 4], ['G4', 4],
        ['Fs4', 2], ['G4', 2], ['A4', 4], ['Bb4', 4], ['A4', 4], ['G4', 4], ['Fs4', 4], ['Eb4', 4], ['D4', 8]];
      const B = [['D5', 6], ['C5', 2], ['Bb4', 4], ['A4', 4], ['Bb4', 2], ['C5', 2], ['D5', 4], ['Eb5', 4], ['D5', 4],
        ['C5', 2], ['Bb4', 2], ['A4', 4], ['G4', 2], ['Fs4', 2], ['Eb4', 4], ['Fs4', 4], ['G4', 4], ['A4', 6], ['G4', 2], ['A4', 4], ['Fs4', 2], ['Eb4', 2], ['D4', 8]];
      const bus2 = bus, tt = () => ctx.currentTime;
      osc(73.42, 'sine', .07); osc(110, 'sine', .04); osc(146.83, 'sine', .015);                // bourdon ré · la · ré
      const pluck = (f, t, vol, dur) => { const s = ctx.createBufferSource(); s.buffer = ks(f, dur || 2.4, .9965);
        const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2100; const g = ctx.createGain(); g.gain.value = vol; s.connect(lp); lp.connect(g); g.connect(bus2); s.start(t) };
      const degUp = n => ({ D4: 'Eb4', Eb4: 'Fs4', Fs4: 'G4', G4: 'A4', A4: 'Bb4', Bb4: 'C5', C5: 'D5', D5: 'Eb5' })[n];
      const oud = (seq, t0) => { let t = t0; seq.forEach(([n, u], i) => { const f = hz[n]; if (!f) return;
          if (i % 5 === 2 && degUp(n) && hz[degUp(n)]) pluck(hz[degUp(n)], t - .09, .22, 1);        // appoggiature
          pluck(f, t, .55); if (u >= 4) { pluck(f, t + u * E * .5, .26); if (u >= 8) pluck(f, t + u * E * .75, .2) }   // trémolo sur les notes longues
          t += u * E }); return t };
      const ney = (seq, t0) => { let t = t0; seq.forEach(([n, u], i) => { const f = hz[n] * 1, d = u * E; if (f) {
          const o = ctx.createOscillator(), v = ctx.createOscillator(), vg = ctx.createGain(), g = ctx.createGain(), lp = ctx.createBiquadFilter();
          o.type = 'sine'; o.frequency.value = f; v.frequency.value = 5.2; vg.gain.value = f * .006; v.connect(vg); vg.connect(o.frequency);
          lp.type = 'lowpass'; lp.frequency.value = 2600; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.11, t + .12); g.gain.setValueAtTime(.11, t + Math.max(.13, d - .2)); g.gain.exponentialRampToValueAtTime(.0001, t + d + .15);
          o.connect(lp); lp.connect(g); g.connect(bus2); o.start(t); v.start(t); o.stop(t + d + .3); v.stop(t + d + .3);
          const sb = ctx.createBufferSource(); sb.buffer = noiseBuf; const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f * 2; bp.Q.value = 3;
          const ng = ctx.createGain(); ng.gain.setValueAtTime(.0001, t); ng.gain.exponentialRampToValueAtTime(.025, t + .1); ng.gain.exponentialRampToValueAtTime(.0001, t + d + .1); sb.connect(bp); bp.connect(ng); ng.connect(bus2); sb.start(t); sb.stop(t + d + .2) }
          t += d }); return t };
      // darbouka très douce : maqsum (dum . tak . dum . tak .) sur 8 croches
      const drum = (t0, bars) => { for (let k = 0; k < bars; k++) { const t = t0 + k * 8 * E;
        [[0, 'd'], [2, 't'], [3, 't'], [4, 'd'], [6, 't']].forEach(([u, c]) => { const tm = t + u * E;
          if (c === 'd') { tone(tm, 95, .18, 'sine', .35, 55, bus2); noise(tm, .05, 'lowpass', 600, 300, .12, 1, bus2) } else noise(tm, .04, 'bandpass', 3600, 2400, .12, 2, bus2) }) } };
      const piece = () => { let t = tt() + .3;
        const endA = oud(A1, t); const endA2 = oud(A2, endA + E * 2); drum(endA + E * 2, 5);
        const endB = oud(B, endA2 + E * 2); ney(B, endA2 + E * 2); drum(endA2 + E * 2, 6);
        const endR = oud(A1, endB + E * 2); pluck(hz.D3, endR, .4, 3);
        later(piece, (endR - tt()) * 1000 + 5000 + Math.random() * 4000) };
      later(piece, 800);
    } else {
      const chords = [['C3', 'E3', 'G3', 'B3'], ['A3', 'C4', 'E3', 'G3'], ['F3', 'A3', 'C4', 'E3'], ['G3', 'B3', 'D4', 'E3']]; let ci = 0;
      const pad = () => { const t = ctx.currentTime, ch = chords[ci++ % 4];
        ch.forEach(n => { const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = N[n]; const g = ctx.createGain();
          g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.07, t + 3); g.gain.exponentialRampToValueAtTime(.0001, t + 9.5); o.connect(g); g.connect(bus); o.start(t); o.stop(t + 10) });
        later(pad, 8000) };
      const bell = () => { const f = [N.C5, N.D5, N.E5, N.G5, N.A5][(Math.random() * 5) | 0], t = ctx.currentTime;
        [[1, .12], [2, .03]].forEach(([m, v]) => { const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f * m; const g = ctx.createGain();
          g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + 3); o.connect(g); g.connect(bus); o.start(t); o.stop(t + 3.1) });
        later(bell, 2600 + Math.random() * 3200) };
      pad(); later(bell, 2500);
    }
  }
  function stopMusic() { if (!amb) return; const a = amb; amb = null; a.timers.forEach(clearTimeout);
    if (ctx) { a.bus.gain.cancelScheduledValues(ctx.currentTime); a.bus.gain.setValueAtTime(a.bus.gain.value, ctx.currentTime); a.bus.gain.linearRampToValueAtTime(0, ctx.currentTime + 1) }
    setTimeout(() => { a.nodes.forEach(o => { try { o.stop() } catch (e) {} }); a.bus.disconnect() }, 1200) }
  // changement de thème en cours de partie : la musique s'adapte
  new MutationObserver(() => { if (amb && amb.style !== theme()) { stopMusic(); setTimeout(() => F.music && F.on && startMusic(), 1300) } })
    .observe(document.documentElement, { attributes: true, attributeFilter: ['data-table'] });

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
    if (newRound) { F.deal(); delay = 1500 }
    else if (n > 0) { for (let i = 0; i < n; i++) setTimeout(() => F.place(.8 + Math.random() * .3), i * 1200 + 940); delay = (n - 1) * 1200 + 940 + 250 }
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
    b.innerHTML = '<button id="fxs" class="alt"></button><button id="fxm" class="alt"></button><button id="fxt" class="alt"></button>'; document.body.appendChild(b);
    const upd = () => { const s = b.children[0], m = b.children[1]; s.textContent = F.on ? '🔊' : '🔇'; m.textContent = F.music ? '🎵' : '🎶'; m.style.opacity = F.music ? 1 : .55; s.title = t('Son'); m.title = t('Musique d’ambiance'); const th = b.children[2]; th.textContent = '🎨'; th.title = t('Changer de thème') };
    b.children[0].onclick = () => { F.on = !F.on; SET('fx_sound', F.on ? 1 : 0); if (!F.on) stopMusic(); else if (F.music) startMusic(); upd(); if (F.on) F.pick() };
    b.children[1].onclick = () => { F.music = !F.music; SET('fx_music', F.music ? 1 : 0); ac(); if (F.music && F.on) startMusic(); else stopMusic(); upd() };
    b.children[2].onclick = () => { const nt = theme() === 'classic' ? 'ancien' : 'classic'; if (window.setTheme) window.setTheme(nt); else document.documentElement.dataset.table = nt;
      const r = document.querySelector('input[name=theme][value=' + nt + ']'); if (r) r.checked = true; F.pick() };
    upd(); window.addEventListener('langchange', upd);
  }
  if (document.body) bar(); else addEventListener('DOMContentLoaded', bar);
})();
