// node tests/board.test.js : la chenille ne doit jamais faire se chevaucher deux pièces
global.window = global; global.addEventListener = () => {}; global.document = {};
require('../assets/board.js');
const K = x => x[0] < x[1] ? x[0] + '-' + x[1] : x[1] + '-' + x[0];
const rect = o => { const dbl = o.a === o.b, w = 62, h = 32, a = o.ang * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
  return [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].map(([x, y]) => [o.x + x * c - y * s, o.y + x * s + y * c]) };
const axes = P => P.map((p, i) => { const q = P[(i + 1) % 4], dx = q[1] - p[1], dy = p[0] - q[0], l = Math.hypot(dx, dy); return [dx / l, dy / l] });
const proj = (P, ax) => P.map(p => p[0] * ax[0] + p[1] * ax[1]);
const overlap = (A, B) => [...axes(A), ...axes(B)].every(ax => { const a = proj(A, ax), b = proj(B, ax); return Math.min(...a) < Math.max(...b) - 3 && Math.min(...b) < Math.max(...a) - 3 });
let bad = 0, worst = 0;
for (let g = 0; g < 3000; g++) {
  const all = []; for (let a = 0; a <= 6; a++) for (let b = a; b <= 6; b++) all.push([a, b]); all.sort(() => Math.random() - .5);
  const n = 8 + (g % 21), board = [], seed = all[0]; board.push(seed);
  for (let i = 1; i < n; i++) { const t = all[i]; Math.random() < .5 ? board.unshift(t) : board.push(t) }
  if (g % 5 == 0) { board.length = 0; for (let i = 0; i < n; i++) board.push(all[i]) }   // un seul bras possible
  const P = g % 2 ? { W: 290, H: 390 } : { W: 360, H: 360 }; const L = layoutBoard(board, K(seed), K, P); const R = L.t.map(rect);
  for (let i = 0; i < R.length; i++) for (let j = i + 1; j < R.length; j++) if (overlap(R[i], R[j])) { bad++; if (bad < 4) console.log('chevauchement', g, n, i, j) }
  const ratios = L.t.map(o => { const h = Math.abs(Math.round(o.ang / 90)) % 2 === 1; return Math.max((Math.abs(o.x - L.cx) + (h ? 16 : 31)) * L.fit / (P.W / 2), (Math.abs(o.y - L.cy) + (h ? 31 : 16)) * L.fit / (P.H / 2)) }); worst = Math.max(worst, ...ratios);
}
console.log('chevauchements:', bad, '| remplissage max de la table :', Math.round(worst * 100) + ' % (limite 100 %)'); if (bad || worst > 1) process.exit(1);
// fréquence de réduction automatique selon la taille de la chaîne
for (const [nomP, PR] of [['bureau', { W: 360, H: 360 }], ['téléphone', { W: 290, H: 390 }]]) for (const n of [10, 14, 18, 22, 28]) { let sh = 0, T = 600;
  for (let g = 0; g < T; g++) { const all = []; for (let a = 0; a <= 6; a++) for (let b = a; b <= 6; b++) all.push([a, b]); all.sort(() => Math.random() - .5);
    const board = [all[0]]; for (let i = 1; i < n; i++) Math.random() < .5 ? board.unshift(all[i]) : board.push(all[i]);
    if (layoutBoard(board, K(all[0]), K, PR).fit < .999) sh++ }
  console.log(nomP + ' · ' + n + ' pièces : réduction dans ' + Math.round(100 * sh / T) + '% des cas') }
