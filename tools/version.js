#!/usr/bin/env node
/* Change la version de Domino partout où elle doit être égale : version.json et assets/pied.js (version affichée dans le pied de page).
   Usage :  node tools/version.js           → AAAA.MM.JJ.n du jour (n = 1, ou n+1 si déjà publiée aujourd'hui)
            node tools/version.js 2026.12.05.1 → version explicite
   Ensuite : ajouter une entrée en tête de tools/journal.json, puis  node tools/nouveautes.js  (génère nouveautes.json + nouveautes.html) et  node tests/version.test.js */
const fs = require('fs'), root = __dirname + '/../';
const cur = JSON.parse(fs.readFileSync(root + 'version.json', 'utf8')).version;
const d = new Date(), j = d.getFullYear() + '.' + String(d.getMonth() + 1).padStart(2, '0') + '.' + String(d.getDate()).padStart(2, '0');
const next = process.argv[2] || (cur.startsWith(j + '.') ? j + '.' + (parseInt(cur.split('.')[3], 10) + 1) : j + '.1');
if (!/^\d{4}\.\d{2}\.\d{2}\.\d+$/.test(next)) { console.error('Format attendu : AAAA.MM.JJ.n'); process.exit(1); }
fs.writeFileSync(root + 'version.json', JSON.stringify({ version: next }) + '\n');
const p = root + 'assets/pied.js'; fs.writeFileSync(p, fs.readFileSync(p, 'utf8').replace(/var VERSION = '[^']+'/, "var VERSION = '" + next + "'"));
console.log(cur + ' → ' + next + '\nÀ faire : ajouter l\'entrée EN TÊTE de tools/journal.json (1-2 phrases pour un client, FR / EN / AR), puis node tools/nouveautes.js && node tests/version.test.js');
