#!/usr/bin/env node
/* Génère, à partir du journal des versions (tools/journal.json, source unique), :
     • nouveautes.json  — notes de version PUBLIQUES lues par la vitrine : {"versions":[{version,date,fr,en,ar}]}, la plus récente en premier, 20 versions au plus ;
     • le contenu de nouveautes.html (3 langues).
   La version la plus récente du journal doit être EXACTEMENT celle de version.json (sinon erreur : on n'oublie plus de publier les notes).
   Rédaction : une ou deux phrases courtes par version, pour un client (aucun détail technique : ni sécurité du serveur, ni administration, ni base de données).
   Usage : node tools/nouveautes.js   (appelé à chaque livraison ; tests/version.test.js vérifie le résultat) */
const fs = require('fs'), root = __dirname + '/../';
const journal = JSON.parse(fs.readFileSync(__dirname + '/journal.json', 'utf8'));
const v = JSON.parse(fs.readFileSync(root + 'version.json', 'utf8')).version;
if (!journal.length || journal[0].version !== v) { console.error(`✗ La version la plus récente du journal (${journal[0] && journal[0].version}) doit être ${v} : ajoutez une entrée EN TÊTE de tools/journal.json.`); process.exit(1); }
const versions = journal.slice(0, 20).map(e => {
  if (!/^\d{4}\.\d{2}\.\d{2}\.\d+$/.test(e.version) || !/^\d{4}-\d{2}-\d{2}$/.test(e.date)) throw new Error('version / date invalides : ' + e.version + ' ' + e.date);
  for (const l of ['fr', 'en', 'ar']) if (!Array.isArray(e[l]) || !e[l].length || e[l].some(t => typeof t !== 'string' || !t.trim())) throw new Error(`${e.version} : phrases ${l} manquantes`);
  return { version: e.version, date: e.date, fr: e.fr, en: e.en, ar: e.ar };
});
fs.writeFileSync(root + 'nouveautes.json', JSON.stringify({ versions }, null, 1) + '\n');
// nouveautes.html : même journal, trois langues (une seule affichée selon la langue choisie)
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const titres = { fr: 'Nouveautés', en: "What's new", ar: 'المستجدات' };
let html = fs.readFileSync(root + 'nouveautes.html', 'utf8');
for (const l of ['fr', 'en', 'ar']) {
  const bloc = `<h1>${titres[l]}</h1>\n` + versions.map(e => `<h2>${e.version} · ${e.date}</h2><ul>\n${e[l].map(t => `<li>${esc(t)}</li>`).join('\n')}</ul>`).join('\n') + '\n';
  const re = new RegExp(`(<div data-l="${l}" lang="${l}" dir="(?:ltr|rtl)">)[\\s\\S]*?(</div>)`);
  if (!re.test(html)) throw new Error('nouveautes.html : bloc ' + l + ' introuvable');
  html = html.replace(re, (_, a, b) => a + bloc + b);
}
fs.writeFileSync(root + 'nouveautes.html', html);
console.log(`✓ nouveautes.json (${versions.length} versions, la plus récente : ${v}) et nouveautes.html générés`);
