// node tests/version.test.js : contrat vitrine. La version affichée doit TOUJOURS être égale à version.json.
const fs = require('fs'), assert = require('assert');
const root = __dirname + '/../';
const v = JSON.parse(fs.readFileSync(root + 'version.json', 'utf8')).version;
assert(/^\d{4}\.\d{2}\.\d{2}\.\d+$/.test(v), 'version.json : format AAAA.MM.JJ.n attendu, trouvé ' + v);
assert.deepStrictEqual(Object.keys(JSON.parse(fs.readFileSync(root + 'version.json', 'utf8'))), ['version'], 'version.json ne contient que "version"');
const pied = fs.readFileSync(root + 'assets/pied.js', 'utf8');
const m = /var VERSION = '([^']+)'/.exec(pied); assert(m, 'assets/pied.js : VERSION introuvable');
assert.strictEqual(m[1], v, 'assets/pied.js (' + m[1] + ') ≠ version.json (' + v + ')');
assert(fs.readFileSync(root + 'nouveautes.html', 'utf8').includes(v), 'nouveautes.html doit mentionner la version ' + v);
// notes de version publiques lues par la vitrine : nouveautes.json, même numéro que version.json
const nv = JSON.parse(fs.readFileSync(root + 'nouveautes.json', 'utf8'));
assert(Array.isArray(nv.versions) && nv.versions.length >= 1 && nv.versions.length <= 20, 'nouveautes.json : 1 à 20 versions');
assert.strictEqual(nv.versions[0].version, v, 'nouveautes.json : la version la plus récente (' + nv.versions[0].version + ') ≠ version.json (' + v + ') — lancer node tools/nouveautes.js');
for (const e of nv.versions) {
  assert(/^\d{4}\.\d{2}\.\d{2}\.\d+$/.test(e.version) && /^\d{4}-\d{2}-\d{2}$/.test(e.date), 'nouveautes.json : format de version / date : ' + e.version);
  for (const l of ['fr', 'en', 'ar']) assert(Array.isArray(e[l]) && e[l].length >= 1 && e[l].length <= 3 && e[l].every(x => typeof x === 'string' && x.trim() && x.length < 200), 'nouveautes.json : phrases ' + l + ' de ' + e.version);
  assert(!/serveur|base de donn|mysql|admin|sécurité|security|\bsql\b/i.test(JSON.stringify([e.fr, e.en])), 'nouveautes.json : pas de détail technique (' + e.version + ')');
}
assert.deepStrictEqual(nv.versions.map(e => e.version), [...nv.versions.map(e => e.version)].sort().reverse(), 'nouveautes.json : la plus récente en premier');
for (const f of ['index.html', 'groupes.html', 'historique.html', 'confidentialite.html', 'conditions.html', 'nouveautes.html']) {
  const h = fs.readFileSync(root + f, 'utf8');
  assert(h.includes('assets/pied.js') && h.includes('assets/basdepage.js') && h.includes('assets/boutoninstaller.js'), f + ' : pied de page / bouton Installer manquants');
  assert(!/github\.io|raw\.githubusercontent/.test(h), f + ' : adresse github.io interdite');
}
const man = JSON.parse(fs.readFileSync(root + 'manifest.json', 'utf8'));
const sizes = man.icons.map(i => i.sizes + ':' + i.purpose).join(',');
assert(sizes.includes('192x192:any') && sizes.includes('512x512:any') && sizes.includes('512x512:maskable'), 'manifest.json : icônes 192 / 512 / maskable');
for (const i of man.icons) assert(fs.existsSync(root + i.src), 'icône absente : ' + i.src);
assert(fs.existsSync(root + 'icon-512.png'), 'icon-512.png à la racine');
// briques de la bibliothèque : copiées telles quelles. Si ../lib est présent ET à la même version que notre copie, le fichier doit être identique ; si lib est plus récent : simple avis.
const bq = JSON.parse(fs.readFileSync(root + 'assets/briques.json', 'utf8'));
for (const [mine, lib, brique] of [['assets/basdepage.js', '../lib/basdepage/basdepage.js', 'basdepage'], ['assets/boutoninstaller.js', '../lib/boutoninstaller/boutoninstaller.js', 'boutoninstaller'], ['sw.js', '../lib/boutoninstaller/sw.js', 'boutoninstaller']]) {
  if (!fs.existsSync(root + lib)) continue;
  const vl = JSON.parse(fs.readFileSync(root + lib.replace(/[^/]+$/, 'version.json'), 'utf8')).version;
  if (vl === bq[brique]) assert.strictEqual(fs.readFileSync(root + mine, 'utf8'), fs.readFileSync(root + lib, 'utf8'), mine + ' (brique ' + brique + ' ' + vl + ') a été modifié : copie telle quelle de lib exigée');
  else if (mine !== 'sw.js') console.log('ℹ mise à jour disponible : ' + brique + ' ' + bq[brique] + ' → ' + vl + ' (lib)');
}
assert(!/caches|CacheStorage/.test(fs.readFileSync(root + 'sw.js', 'utf8').replace(/\/\/.*$/gm, '')), 'sw.js : aucun cache');
const ht = fs.readFileSync(root + '.htaccess', 'utf8');
for (const k of ['RewriteCond %{HTTPS} off', 'Cache-Control "no-cache"', 'Access-Control-Allow-Origin "https://jawladev.com"', 'Strict-Transport-Security', 'X-Content-Type-Options', 'X-Frame-Options', 'Referrer-Policy', 'Permissions-Policy', 'nouveautes\\.json']) assert(ht.includes(k), '.htaccess : ' + k + ' manquant');
console.log('contrat vitrine OK — version ' + v);
