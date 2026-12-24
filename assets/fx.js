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

  // ---- Ambiance et effets : thème « ancien » = oud, ney et darbouka en maqam hijaz ; thème « classic » = harpe, cloches et accords doux ----
  const theme = () => document.documentElement.dataset.table === 'classic' ? 'classic' : 'ancien';
  let reverb;
  function rev() {
    if (reverb) return reverb;
    const len = ctx.sampleRate * 3, ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3) }
    reverb = ctx.createConvolver(); reverb.buffer = ir; const g = ctx.createGain(); g.gain.value = .6; reverb.connect(g); g.connect(master); return reverb;
  }
  // Corde pincée (Karplus-Strong) : timbre proche du oud (decay .9965) ou de la harpe (decay .9985), calculé une fois par note
  const ksCache = {};
  function ks(freq, dur, decay) {
    const key = freq + '/' + dur + '/' + decay; if (ksCache[key]) return ksCache[key];
    const sr = ctx.sampleRate, n = Math.max(2, Math.round(sr / freq)), len = Math.floor(sr * dur), b = ctx.createBuffer(1, len, sr), d = b.getChannelData(0), line = new Float32Array(n);
    for (let i = 0; i < n; i++) line[i] = (Math.random() * 2 - 1) * (i < n * .5 ? 1 : .6);
    let p = 0; for (let i = 0; i < len; i++) { const a = line[p], c = line[(p + 1) % n]; line[p] = decay * (a + c) / 2; d[i] = a; p = (p + 1) % n }
    const fade = Math.floor(sr * .15); for (let i = 0; i < fade; i++) d[len - 1 - i] *= i / fade;
    return ksCache[key] = b;
  }
  const N = { D2: 73.42, A2: 110, C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, Fs3: 185, G3: 196, A3: 220, Bb3: 233.08, B3: 246.94, C4: 261.63, D4: 293.66, Eb4: 311.13, E4: 329.63, F4: 349.23,
    Fs4: 369.99, G4: 392, A4: 440, Bb4: 466.16, B4: 493.88, C5: 523.25, D5: 587.33, Eb5: 622.25, E5: 659.25, F5: 698.46, Fs5: 739.99, G5: 783.99, A5: 880, Bb5: 932.33, C6: 1046.5, D6: 1174.66 };
  const pan = p => { if (!ctx.createStereoPanner) return null; const s = ctx.createStereoPanner(); s.pan.value = p; return s };
  function vers(g, dest, p) { const pn = pan(p || 0); if (pn) { g.connect(pn); pn.connect(dest) } else g.connect(dest) }
  // corde pincée envoyée vers `dest`
  function pluck(dest, f, t, vol, dur, decay, p, lp) {
    const s = ctx.createBufferSource(); s.buffer = ks(f, dur || 2.4, decay || .9965);
    const fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = lp || 2100; const g = ctx.createGain(); g.gain.value = vol; s.connect(fl); fl.connect(g); vers(g, dest, p); s.start(t);
  }
  // ney : flûte de roseau (sinus + souffle, vibrato qui s'installe, attaque glissée d'un demi-ton)
  function ney(dest, f, t, d, vol, p) {
    const o = ctx.createOscillator(), v = ctx.createOscillator(), vg = ctx.createGain(), g = ctx.createGain(), lp = ctx.createBiquadFilter();
    o.type = 'sine'; o.frequency.setValueAtTime(f * 1.06, t); o.frequency.exponentialRampToValueAtTime(f, t + .08);
    v.frequency.value = 5.2; vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(f * .007, t + Math.min(.6, d * .6)); v.connect(vg); vg.connect(o.frequency);
    lp.type = 'lowpass'; lp.frequency.value = 2600; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .12); g.gain.setValueAtTime(vol, t + Math.max(.13, d - .2)); g.gain.exponentialRampToValueAtTime(.0001, t + d + .15);
    o.connect(lp); lp.connect(g); vers(g, dest, p); o.start(t); v.start(t); o.stop(t + d + .3); v.stop(t + d + .3);
    const sb = ctx.createBufferSource(); sb.buffer = noiseBuf; const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f * 2; bp.Q.value = 3;
    const ng = ctx.createGain(); ng.gain.setValueAtTime(.0001, t); ng.gain.exponentialRampToValueAtTime(vol * .25, t + .1); ng.gain.exponentialRampToValueAtTime(.0001, t + d + .1); sb.connect(bp); bp.connect(ng); vers(ng, dest, p); sb.start(t); sb.stop(t + d + .2);
  }
  // zil (cymbalettes) et riq (tambourin) : petits métaux brillants
  function zil(dest, t, vol) { [6200, 7400, 8800, 10400].forEach((f, i) => tone(t + i * .004, f, .5 + i * .08, 'sine', vol * .25, undefined, dest)); noise(t, .45, 'highpass', 6500, null, vol * .6, 1, dest) }
  const riq = (dest, t, vol) => noise(t, .05, 'highpass', 7000, null, vol, 1, dest);
  const dum = (dest, t, vol) => { tone(t, 95, .2, 'sine', vol, 55, dest); noise(t, .05, 'lowpass', 600, 300, vol * .35, 1, dest) };
  const tak = (dest, t, vol) => noise(t, .04, 'bandpass', 3600, 2400, vol, 2, dest);
  function cloche(dest, f, t, vol, p) { [[1, 1], [2, .25], [3, .08]].forEach(([m, v]) => { const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f * m; const g = ctx.createGain();
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol * v, t + .015); g.gain.exponentialRampToValueAtTime(.0001, t + 2.6 / m + .4); o.connect(g); vers(g, dest, p); o.start(t); o.stop(t + 3.1) }) }
  const harpe = (dest, f, t, vol, p) => pluck(dest, f, t, vol, 2.6, .9985, p, 3200);

  // ---------- Effets de début / fin de manche et de partie, dans le même univers que la musique ----------
  function sfxBus(sec) { const g = ctx.createGain(); g.gain.value = theme() === 'classic' ? 2.4 : 1; g.connect(master); const s = ctx.createGain(); s.gain.value = .45; g.connect(s); s.connect(rev()); setTimeout(() => { try { g.disconnect(); s.disconnect() } catch (e) {} }, (sec + 3) * 1000); return g }
  const SFX = {
    ancien: {
      debut(t) { const b = sfxBus(3);                                                          // dum grave, zil, trait ascendant d'oud, accord et ney
        dum(b, t, .8); zil(b, t, .4);
        ['D4', 'Eb4', 'Fs4', 'G4', 'A4', 'Bb4', 'D5'].forEach((n, i) => pluck(b, N[n], t + .12 + i * .085, .5, 1.8, .9955, i % 2 ? .25 : -.25));
        ['D5', 'A4', 'D4'].forEach(n => pluck(b, N[n], t + .85, .45, 2.4, .9965)); dum(b, t + .85, .5); tak(b, t + 1.05, .16); tak(b, t + 1.15, .16);
        ney(b, N.A4, t + .9, 1.4, .13, .3); zil(b, t + 1.0, .25) },
      manche(t, win) { const b = sfxBus(3);                                                    // descente de gamme, repos sur ré ; victoire = envolée finale
        ['D5', 'C5', 'Bb4', 'A4', 'G4', 'Fs4', 'Eb4', 'D4'].forEach((n, i) => pluck(b, N[n], t + i * .11, .45, 1.8, .996, -.15));
        pluck(b, N.D4, t + .95, .55, 3, .9968); pluck(b, N.A3, t + .95, .4, 3, .9968); dum(b, t + .95, .45); zil(b, t + .95, win ? .35 : .18);
        if (win) { ['A4', 'D5', 'Fs5'].forEach((n, i) => pluck(b, N[n], t + 1.3 + i * .1, .5, 2.2, .9962, .25)); ney(b, N.D5, t + 1.55, 1.2, .12, .3) } else ney(b, N.Eb4, t + 1.1, 1.3, .1, .2) },
      partie(t, win) { const b = sfxBus(5);                                                    // roulement de darbouka, arpège sur deux octaves, ney qui monte (ou soupire) et zil
        if (win) { for (let i = 0; i < 18; i++) tak(b, t + i * (.16 - i * .006), .1 + i * .006); dum(b, t + 1.7, .8); zil(b, t + 1.7, .5);
          ['D4', 'Eb4', 'Fs4', 'G4', 'A4', 'Bb4', 'D5', 'Eb5', 'Fs5', 'A5', 'D6'].forEach((n, i) => pluck(b, N[n], t + 1.75 + i * .075, .5, 2.4, .9962, i % 2 ? .3 : -.3));
          ney(b, N.D5, t + 2.6, 2.2, .14, .3); zil(b, t + 2.7, .4); zil(b, t + 3.2, .3); tone(t + 2.55, 55, 1.4, 'sine', .55, 40, b) }
        else { ['A4', 'G4', 'Fs4', 'Eb4', 'D4'].forEach((n, i) => pluck(b, N[n], t + i * .3, .45, 2.6, .9968, -.15)); pluck(b, N.D3, t + 1.5, .5, 3.5, .9968); ney(b, N.Eb4, t + 1.4, 2.2, .1, .25); zil(b, t + 1.5, .15) } } },
    classic: {
      debut(t) { const b = sfxBus(3); ['C4', 'E4', 'G4', 'B4', 'C5', 'E5', 'G5'].forEach((n, i) => harpe(b, N[n], t + i * .09, .3, i % 2 ? .25 : -.25));
        cloche(b, N.C6, t + .75, .14, .2); cloche(b, N.G5, t + .78, .1, -.2) },
      manche(t, win) { const b = sfxBus(3); ['G5', 'E5', 'C5', 'G4'].forEach((n, i) => harpe(b, N[n], t + i * .13, .3, -.15)); cloche(b, N.C5, t + .6, .13); cloche(b, N.E4, t + .62, .1);
        if (win) { ['E5', 'G5', 'C6'].forEach((n, i) => cloche(b, N[n], t + 1 + i * .12, .12, .25)) } },
      partie(t, win) { const b = sfxBus(5);
        if (win) { ['C4', 'E4', 'G4', 'C5', 'E5', 'G5', 'C6', 'E5', 'G5', 'C6'].forEach((n, i) => harpe(b, N[n], t + i * .1, .32, i % 2 ? .3 : -.3)); [N.C5, N.E5, N.G5, N.C6].forEach((f, i) => cloche(b, f, t + 1.2 + i * .15, .14, i % 2 ? .3 : -.3)); tone(t + 1.1, 65, 1.4, 'sine', .35, 50, b) }
        else { ['A4', 'G4', 'E4', 'D4', 'C4'].forEach((n, i) => harpe(b, N[n], t + i * .28, .28, -.15)); cloche(b, N.A3, t + 1.4, .12) } } } };
  const sfx = (nom, ...a) => play(t => SFX[theme()][nom](t + .02, ...a));
  F.debut = () => sfx('debut');
  F.finManche = win => sfx('manche', !!win);
  F.finPartie = win => sfx('partie', !!win);
  // Flash sur la table : couche transparente posée sur le plateau (ne bloque aucun clic), selon l'événement
  F.flash = kind => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = document.querySelector('.table'); if (!t) return; const r = t.getBoundingClientRect(); if (r.width < 50) return;
    const d = document.createElement('div'); d.className = 'fx-flash fx-' + kind + (theme() === 'classic' ? ' fx-classic' : '');
    d.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`; document.body.appendChild(d); setTimeout(() => d.remove(), 2000);
  };

  // ---------- Musique d'ambiance ----------
  function startMusic() {
    if (amb || !ac() || !F.on) return;
    const style = theme(), bus = ctx.createGain(); bus.gain.value = 0; bus.gain.linearRampToValueAtTime(style === 'classic' ? .85 : .6, ctx.currentTime + 4);
    bus.connect(master); const send = ctx.createGain(); send.gain.value = .55; bus.connect(send); send.connect(rev());
    const a = amb = { bus, timers: [], nodes: [], style };
    const later = (fn, ms) => { const t = setTimeout(() => amb === a && fn(), ms); a.timers.push(t) };
    const osc = (f, type, vol) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; const g = ctx.createGain(); g.gain.value = vol; o.connect(g); g.connect(bus); o.start(); a.nodes.push(o); return g };
    const tt = () => ctx.currentTime, shuffle = x => x.map(v => [Math.random(), v]).sort((p, q) => p[0] - q[0]).map(v => v[1]);
    if (style === 'ancien') {
      // Suite en ré hijaz (~2 min 30) : taqsim de ney libre · thème A à l'oud avec basse · A' avec darbouka et ney · B aigu (ney en tête) ·
      // C = même thème une quinte plus haut (la hijaz : modulation) · retour de A et cadence sur ré. Les passages suivants changent d'ordre.
      const E = .37;
      const A1 = [['A4', 4], ['Bb4', 2], ['A4', 2], ['G4', 4], ['Fs4', 4], ['G4', 2], ['A4', 2], ['G4', 2], ['Fs4', 2], ['Eb4', 4], ['D4', 4],
        ['Eb4', 2], ['Fs4', 2], ['G4', 4], ['A4', 4], ['Bb4', 4], ['A4', 2], ['G4', 2], ['Fs4', 4], ['Eb4', 4], ['D4', 8]];
      const A2 = [['D4', 4], ['Eb4', 2], ['Fs4', 2], ['G4', 4], ['A4', 4], ['Bb4', 4], ['C5', 2], ['Bb4', 2], ['A4', 4], ['G4', 4],
        ['Fs4', 2], ['G4', 2], ['A4', 4], ['Bb4', 4], ['A4', 4], ['G4', 4], ['Fs4', 4], ['Eb4', 4], ['D4', 8]];
      const B = [['D5', 6], ['C5', 2], ['Bb4', 4], ['A4', 4], ['Bb4', 2], ['C5', 2], ['D5', 4], ['Eb5', 4], ['D5', 4],
        ['C5', 2], ['Bb4', 2], ['A4', 4], ['G4', 2], ['Fs4', 2], ['Eb4', 4], ['Fs4', 4], ['G4', 4], ['A4', 6], ['G4', 2], ['A4', 4], ['Fs4', 2], ['Eb4', 2], ['D4', 8]];
      const TAQ = [['A4', 2.4], ['G4', .5], ['Fs4', .5], ['Eb4', 1.1], ['D4', 2.6], ['Eb4', .7], ['Fs4', .7], ['G4', 1.4], ['A4', .7], ['Bb4', 1.1], ['A4', .6], ['G4', .6], ['Fs4', .6], ['Eb4', .6], ['D4', 3.6]];
      osc(73.42, 'sine', .07); osc(110, 'sine', .04); osc(146.83, 'sine', .015);                // bourdon ré · la · ré
      const units = seq => seq.reduce((s, x) => s + x[1], 0);
      const degUp = n => ({ D4: 'Eb4', Eb4: 'Fs4', Fs4: 'G4', G4: 'A4', A4: 'Bb4', Bb4: 'C5', C5: 'D5', D5: 'Eb5' })[n];
      // oud : mélodie + appoggiatures + trémolo sur les notes longues ; option basse (ré / la graves, un coup par mesure)
      const oud = (seq, t0, mult, o) => { let t = t0; const vol = o.vol || .55;
        if (o.bass) for (let k = 0; k < Math.ceil(units(seq) / 8); k++) pluck(bus, (k % 2 ? N.A2 : N.D2) * 2 * mult, t0 + k * 8 * E, .3, 2.8, .997, 0, 900);
        seq.forEach(([n, u], i) => { const f = N[n] * mult;
          if (i % 5 === 2 && degUp(n)) pluck(bus, N[degUp(n)] * mult, t - .09, vol * .4, 1, .9965, -.2);
          pluck(bus, f, t, vol, 2.4, .9965, -.2); if (u >= 4) { pluck(bus, f, t + u * E * .5, vol * .47, 2.4, .9965, -.2); if (u >= 8) pluck(bus, f, t + u * E * .75, vol * .36, 2.4, .9965, -.2) }
          t += u * E }); return t };
      // ney : double les notes longues (lead = toutes les notes)
      const neys = (seq, t0, mult, lead) => { let t = t0; seq.forEach(([n, u]) => { if (lead || u >= 4) ney(bus, N[n] * mult, t, u * E, lead ? .13 : .1, .3); t += u * E }) };
      const neyLibre = (seq, t0) => { let t = t0; seq.forEach(([n, d]) => { ney(bus, N[n], t, d, .13, .3); t += d }); return t };
      // darbouka (maqsum) + riq très doux ; dernier temps : petit roulement
      const rythme = (t0, bars, fort) => { for (let k = 0; k < bars; k++) { const t = t0 + k * 8 * E;
        [[0, 'd'], [2, 't'], [3, 't'], [4, 'd'], [6, 't']].forEach(([u, c]) => c === 'd' ? dum(bus, t + u * E, .35) : tak(bus, t + u * E, .12));
        for (let u = 0; u < 8; u++) riq(bus, t + u * E, fort ? .05 : .03);
        if (k === bars - 1) [6.5, 7, 7.5].forEach(u => tak(bus, t + u * E, .1)) } };
      const piece = (premiere) => { let t = tt() + .3;
        if (premiere) t = neyLibre(TAQ, t) + .9;
        const bloc = {
          A: () => { const e = oud(A1, t, 1, { bass: 1 }); t = e + E * 2 },
          A2: () => { const e = oud(A2, t, 1, { bass: 1 }); rythme(t, 8, 0); neys(A2, t, 1, false); t = e + E * 2 },
          B: () => { const e = oud(B, t, 1, { bass: 1, vol: .42 }); neys(B, t, 1, true); rythme(t, 10, 1); t = e + E * 2 },
          C: () => { const e = oud(A1, t, 1.5, { bass: 1 }); neys(A1, t, 1.5, false); rythme(t, 8, 1); t = e + E * 2 } };
        (premiere ? ['A', 'A2', 'B', 'C'] : Math.random() < .5 ? ['A2', 'B', 'A', 'C'] : ['B', 'A', 'C', 'A2']).forEach(k => bloc[k]());
        const e = oud(A1, t, 1, { bass: 1 }); neys(A1, t, 1, false);                                   // retour du thème puis cadence
        pluck(bus, N.D3, e, .5, 3.5, .9968, 0, 1200); pluck(bus, N.D4, e + .05, .35, 3.5, .9968, -.2); zil(bus, e, .22); ney(bus, N.D5, e, 3, .09, .3);
        later(() => piece(false), (e - tt()) * 1000 + 6000 + Math.random() * 5000) };
      later(() => piece(true), 700);
    } else {
      // Thème classic : harpe en arpèges sur Do maj7 · La m7 · Fa maj7 · Sol 6, mélodie de cloches, nappe douce ; les passages suivants montent d'une octave
      const E = .42, CH = [['C3', 'E3', 'G3', 'B3', 'C4', 'E4', 'G4', 'B4'], ['A2', 'E3', 'G3', 'C4', 'E4', 'G4', 'C5', 'E4'], ['F3', 'A3', 'C4', 'E4', 'F4', 'A4', 'C5', 'E4'], ['G3', 'B3', 'D4', 'E4', 'G4', 'B4', 'D5', 'E4']];
      const MEL = [[['E5', 3], ['D5', 1], ['C5', 2], ['G4', 2]], [['C5', 2], ['D5', 2], ['E5', 3], ['D5', 1]], [['A4', 2], ['C5', 2], ['D5', 2], ['C5', 2]], [['B4', 2], ['D5', 2], ['E5', 2], ['D5', 2]]];
      const MEL2 = [[['G5', 2], ['E5', 2], ['D5', 2], ['E5', 2]], [['E5', 3], ['C5', 1], ['D5', 2], ['A4', 2]], [['C5', 2], ['D5', 2], ['A4', 2], ['C5', 2]], [['D5', 2], ['B4', 2], ['G4', 4]]];
      let pass = 0;
      const tour = () => { let t = tt() + .2; const haut = pass % 2 === 1, mel = haut ? MEL2 : MEL;
        CH.forEach((ch, c) => { const t0 = t + c * 8 * E;
          ch.forEach((n, i) => harpe(bus, (N[n] || 261.63) * (haut && i > 3 ? 1 : 1), t0 + i * E, i < 4 ? .4 : .3, i % 2 ? .25 : -.25));          // arpège
          [ch[0], ch[2], ch[4]].forEach(n => { const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = N[n]; const g = ctx.createGain();   // nappe
            g.gain.setValueAtTime(.0001, t0); g.gain.exponentialRampToValueAtTime(.08, t0 + 2); g.gain.exponentialRampToValueAtTime(.0001, t0 + 8 * E + 1.6); o.connect(g); g.connect(bus); o.start(t0); o.stop(t0 + 8 * E + 1.8) });
          let tm = t0; mel[c].forEach(([n, u]) => { cloche(bus, N[n], tm, .2, .15); tm += u * E }) });
        pass++; later(tour, 4 * 8 * E * 1000 - 200) };
      tour();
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
    if (newRound) { F.debut(); setTimeout(F.deal, 700); setTimeout(() => F.flash('debut'), 60); delay = 2300 }
    else if (n > 0) { for (let i = 0; i < n; i++) setTimeout(() => F.place(.8 + Math.random() * .3), i * 1200 + 940); delay = (n - 1) * 1200 + 940 + 250 }
    else if (v.status === 'playing' && v.boneyard < pv.boneyard) F.slide();
    else if (v.status === 'playing' && v.turn !== pv.turn && v.board.length === pv.board.length && v.boneyard === pv.boneyard && v.round === pv.round) F.knock();
    const over = v.status !== pv.status && (v.status === 'round_over' || v.status === 'game_over');
    if (over && v.last) {
      const w = v.last.win, t = v.mode === 'team', mine = w !== null && v.me >= 0 && (t ? v.me % 2 === w : v.me === w);
      setTimeout(() => { if (v.status === 'game_over') { const gw = v.gameWinner, gm = gw !== null && v.me >= 0 && (t ? v.me % 2 === gw : v.me === gw); F.finPartie(gm); F.flash(gm ? 'partie-gagne' : 'partie-perdu'); if (gm) F.confetti() }
        else { F.finManche(mine); F.flash(mine ? 'manche-gagne' : 'manche-perdu') } }, delay + 150);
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
