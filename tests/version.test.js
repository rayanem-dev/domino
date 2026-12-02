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
// briques de la bibliothèque : copiées telles quelles (comparées à lib si présente)
for (const [mine, lib] of [['assets/basdepage.js', '../lib/basdepage/basdepage.js'], ['assets/boutoninstaller.js', '../lib/boutoninstaller/boutoninstaller.js'], ['sw.js', '../lib/boutoninstaller/sw.js']]) {
  if (fs.existsSync(root + lib)) assert.strictEqual(fs.readFileSync(root + mine, 'utf8'), fs.readFileSync(root + lib, 'utf8'), mine + ' a été modifié (copie telle quelle de lib)');
}
assert(!/caches|CacheStorage/.test(fs.readFileSync(root + 'sw.js', 'utf8').replace(/\/\/.*$/gm, '')), 'sw.js : aucun cache');
const ht = fs.readFileSync(root + '.htaccess', 'utf8');
for (const k of ['RewriteCond %{HTTPS} off', 'Cache-Control "no-cache"', 'Access-Control-Allow-Origin "https://jawladev.com"', 'Strict-Transport-Security', 'X-Content-Type-Options', 'X-Frame-Options', 'Referrer-Policy', 'Permissions-Policy']) assert(ht.includes(k), '.htaccess : ' + k + ' manquant');
console.log('contrat vitrine OK — version ' + v);
