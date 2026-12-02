/* Plateau en « chenille » : la chaîne part de la 1re pièce et s'étire des deux côtés ;
   au bord de la table elle tourne (bras droit vers le bas, bras gauche vers le haut).
   Les doubles sont posés en travers du sens de la chaîne. Nécessite half() et K() définies par la page. */
(function () {
  const U = 31, HX = 190, REF = 520;            // U = demi-domino (px logiques) ; HX = limite de pose ; REF = largeur logique de la table
  const DIR = { E: [1, 0, 0], S: [0, 1, 90], W: [-1, 0, 180], N: [0, -1, 270] };
  const OPP = { E: 'W', W: 'E', S: 'N', N: 'S' };

  function arm(tiles, idxs, dir, turn, x, y, swap, out) {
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

  window.layoutBoard = function (board, seedKey, K) {
    const n = board.length, out = new Array(n); if (!n) return { t: [], fit: 1 };
    let si = board.findIndex(x => K(x) === seedKey); if (si < 0) si = n >> 1;
    const [p, q] = board[si], dbl = p === q, a = dbl ? U : 2 * U;
    out[si] = { x: 0, y: 0, ang: dbl ? 90 : 0, a: p, b: q };
    const R = []; for (let i = si + 1; i < n; i++) R.push(i);
    const L = []; for (let i = si - 1; i >= 0; i--) L.push(i);
    arm(board, R, 'E', 'S', a / 2, 0, false, out);                   // vers la droite, ordre normal
    arm(board, L, 'W', 'N', -a / 2, 0, true, out);                   // vers la gauche : demi-faces inversées
    let m = 1; out.forEach(o => { const h = Math.abs(Math.round(o.ang / 90)) % 2 === 1;   // pièce tournée de 90° : largeur et hauteur échangées
      m = Math.max(m, Math.abs(o.x) + (h ? 16 : U), Math.abs(o.y) + (h ? U : 16)) });
    return { t: out, fit: Math.min(1, (REF / 2 - 4) / m) };
  };

  // new: tableau des clés nouvelles (ordre de pose) ; rend le balisage du plateau
  window.boardHtml = function (board, seedKey, K, fresh, step, hiKey) {
    if (!board.length) return '<div class="bd"><small class="empty">' + (window.tr ? tr('Table vide') : 'Table vide') + '</small></div>';
    const L = layoutBoard(board, seedKey, K);
    return '<div class="bd"><div class="bdi" data-fit="' + L.fit + '">' + L.t.map((o, i) => {
      const k = K(board[i]), j = fresh.indexOf(k), jit = (((board[i][0] * 13 + board[i][1] * 7) % 9) - 4) * .25;
      return `<div class="t bt ${j >= 0 ? 'drop' : ''} ${k === hiKey ? 'ok' : ''}" style="left:${(o.x - U).toFixed(1)}px;top:${(o.y - 16).toFixed(1)}px;--r:${(o.ang + jit).toFixed(2)}deg;--d:${(Math.max(j, 0) * step).toFixed(2)}s">${half(o.a)}${half(o.b)}</div>`;
    }).join('') + '</div></div>';
  };

  window.fitBoard = function () {
    const t = document.querySelector('.table'), b = t && t.querySelector('.bdi'); if (!b) return;
    b.style.transform = 'scale(' + (t.clientWidth / REF * (+b.dataset.fit || 1)).toFixed(3) + ')';
  };
  addEventListener('resize', () => window.fitBoard());
})();
