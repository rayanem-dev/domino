/* Plateau en « chenille » : la chaîne part de la 1re pièce et s'étire des deux côtés ;
   au bord de la table elle tourne (bras droit vers le bas, bras gauche vers le haut).
   Les doubles sont posés en travers du sens de la chaîne. Nécessite half() et K() définies par la page. */
(function () {
  // U = demi-domino (px logiques). Profil = taille logique de la table : plus elle est petite, plus les pièces apparaissent grandes.
  // Téléphone : table en portrait (plus de place en hauteur, pièces ~35 % plus grandes qu'avec le profil carré d'avant).
  const U = 31, PROFILS = { bureau: { W: 360, H: 360 }, tel: { W: 290, H: 390 } };
  const mq = window.matchMedia ? matchMedia('(max-width:640px)') : null;
  const profil = () => (mq && mq.matches) ? PROFILS.tel : PROFILS.bureau;
  if (mq && mq.addEventListener) mq.addEventListener('change', () => document.dispatchEvent(new Event('boardprofile')));
  const DIR = { E: [1, 0, 0], S: [0, 1, 90], W: [-1, 0, 180], N: [0, -1, 270] };
  const OPP = { E: 'W', W: 'E', S: 'N', N: 'S' };

  function arm(tiles, idxs, dir, turn, x, y, swap, out, HX) {
    for (const i of idxs) {
      const [p, q] = tiles[i], dbl = p === q, a = dbl ? U : 2 * U;
      let [dx, dy, ang] = DIR[dir];
      if ((dx > 0 && x + a > HX) || (dx < 0 && x - a < -HX)) {      // bord atteint : on tourne puis on repart en sens inverse
        const [tx, ty, tang] = DIR[turn];
        if (dbl) out[i] = { x: x + dx * U, y: y + ty * U * .5, ang: tang + 90, a: p, b: q };
        else out[i] = { x: x + dx * U * .5, y: y + ty * U, ang: tang, a: swap ? q : p, b: swap ? p : q };
        x = dbl ? x + dx * U : x; y += ty * 2 * U; dir = OPP[dir]; continue;
      }
      out[i] = { x: x + dx * a / 2, y: y + dy * a / 2, ang: dbl ? ang + 90 : ang, a: swap ? q : p, b: swap ? p : q };
      x += dx * a; y += dy * a;
    }
  }

  window.layoutBoard = function (board, seedKey, K, P) {
    P = P || profil(); const HX = P.W / 2 - 2 * U - 5;
    const n = board.length, out = new Array(n); if (!n) return { t: [], fit: 1 };
    let si = board.findIndex(x => K(x) === seedKey); if (si < 0) si = n >> 1;
    const [p, q] = board[si], dbl = p === q, a = dbl ? U : 2 * U;
    out[si] = { x: 0, y: 0, ang: dbl ? 90 : 0, a: p, b: q };
    const R = []; for (let i = si + 1; i < n; i++) R.push(i);
    const L = []; for (let i = si - 1; i >= 0; i--) L.push(i);
    arm(board, R, 'E', 'S', a / 2, 0, false, out, HX);                   // vers la droite, ordre normal
    arm(board, L, 'W', 'N', -a / 2, 0, true, out, HX);                   // vers la gauche : demi-faces inversées
    let m = 1, x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    out.forEach(o => { const h = Math.abs(Math.round(o.ang / 90)) % 2 === 1, hw = h ? 16 : U, hh = h ? U : 16;
      x0 = Math.min(x0, o.x - hw); x1 = Math.max(x1, o.x + hw); y0 = Math.min(y0, o.y - hh); y1 = Math.max(y1, o.y + hh) });
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;                          // la chaîne est recentrée sur la table
    const mx = Math.max(x1 - cx, cx - x0, 1), my = Math.max(y1 - cy, cy - y0, 1);
    return { t: out, fit: Math.min(1, (P.W / 2 - 4) / mx, (P.H / 2 - 4) / my), cx, cy, W: P.W };
  };

  // new: tableau des clés nouvelles (ordre de pose) ; rend le balisage du plateau
  window.boardHtml = function (board, seedKey, K, fresh, step, hiKey) {
    if (!board.length) return '<div class="bd"><small class="empty">' + (window.tr ? tr('Table vide') : 'Table vide') + '</small></div>';
    const L = layoutBoard(board, seedKey, K);
    const nu = fresh.map(k => board.findIndex(x => K(x) === k)).filter(i => i >= 0), land = fresh.length ? (fresh.length - 1) * step + .95 : 0;
    return '<div class="bd"><div class="bdi" data-fit="' + L.fit + '" data-w="' + L.W + '" data-cx="' + L.cx.toFixed(1) + '" data-cy="' + L.cy.toFixed(1) + '">' + L.t.map((o, i) => {
      const k = K(board[i]), j = fresh.indexOf(k), jit = (((board[i][0] * 13 + board[i][1] * 7) % 9) - 4) * .25;
      const dist = nu.length ? Math.min(...nu.map(n => Math.abs(n - i))) : 0;
      return `<div class="t bt ${j >= 0 ? 'drop' : nu.length ? 'nudge' : ''} ${k === hiKey ? 'ok' : ''}" style="left:${(o.x - U).toFixed(1)}px;top:${(o.y - 16).toFixed(1)}px;--r:${(o.ang + jit).toFixed(2)}deg;--d:${(j >= 0 ? j * step : land + dist * .05).toFixed(2)}s">${half(o.a)}${half(o.b)}</div>`;
    }).join('') + '</div></div>';
  };

  let last = null;     // dernière transformation appliquée : sert de point de départ pour glisser
  window.fitBoard = function (reset) {
    const t = document.querySelector('.table'), b = t && t.querySelector('.bdi'); if (!b) return;
    const k = t.clientWidth / (+b.dataset.w || 400) * (+b.dataset.fit || 1), tr = 'translate(' + (-(+b.dataset.cx) * k).toFixed(1) + 'px,' + (-(+b.dataset.cy) * k).toFixed(1) + 'px) scale(' + k.toFixed(3) + ')';
    if (last && !reset) { b.style.transition = 'none'; b.style.transform = last; b.getBoundingClientRect(); b.style.transition = ''; }
    b.style.transform = tr; last = tr;
  };
  addEventListener('resize', () => window.fitBoard(true));
})();
