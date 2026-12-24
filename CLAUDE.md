# Domino (الدومينو) — https://domino.jawladev.com/

Jeu de domino multijoueur **gratuit** de JawlaDev, présenté sur la vitrine https://jawladev.com/. PHP 7.4+ / MySQL, sans framework, temps réel par polling (1,5 s). Dépôt : `rayanem-dev/domino`. **Ne toucher à aucun autre dépôt** (`rayanem-dev/lib` se lit, ne se modifie pas).

## Langue
- **Répondre et écrire les commits en français.**
- Interface en **trois langues : français, anglais, arabe** (l'arabe s'écrit de droite à gauche, `html[dir=rtl]`).

## Traductions FR / EN / AR
- Moteur : `assets/i18n.js`. Le **texte français sert de clé** : écrire `tr('Texte français', {n: 3})` dans le code, puis ajouter `"Texte français":["English","العربية"]` dans le dictionnaire `D`. Les textes statiques du HTML sont traduits par `applyStatic()`.
- Les messages d'erreur du serveur (`api.php`, `DominoGame.php`) restent en français ; le client les traduit avec le même dictionnaire : **toute nouvelle erreur doit y être ajoutée**.
- La langue se choisit dans le pied de page (`basdepage`), clé de stockage `dom-lang`. Les pages `confidentialite.html`, `conditions.html`, `nouveautes.html` contiennent les trois langues (`data-l="fr|en|ar"`, une seule affichée).
- Les traductions anglaises et arabes ont été rédigées par Claude : à faire relire par un locuteur natif avant toute diffusion large.

## Version (contrat avec la vitrine)
- Format **`AAAA.MM.JJ.n`** (ex. `2026.12.02.1`). `version.json` (`{"version":"…"}`) est **toujours égal à la version affichée** dans le pied de page (`var VERSION` de `assets/pied.js`).
- Changer la version avec **`node tools/version.js`** (met les deux fichiers à jour), puis ajouter l'entrée **en tête de `tools/journal.json`** (1 ou 2 phrases courtes pour un client, FR / EN / AR, aucun détail technique) et lancer **`node tools/nouveautes.js`** : il génère `nouveautes.json` (notes publiques lues par la vitrine, 20 versions au plus, la plus récente en premier, **même numéro que `version.json`**) et `nouveautes.html`. `node tests/version.test.js` échoue si l'un diverge ; le déploiement régénère aussi `nouveautes.json` depuis le journal. `nouveautes.json` doit répondre 200 (non refusé par `.htaccess`) ; pas besoin de CORS.

## Thèmes (ne pas confondre)
- `html[data-theme="light|dark"]` : mode clair / sombre, posé par `basdepage` (bascule soleil/lune en bas à droite).
- `html[data-table="ancien|classic"]` : table de jeu « bois sculpté » ou « ivoire classique » (menu, bouton 🎨), stocké sous `theme`.

## Briques de la bibliothèque `rayanem-dev/lib` (copiées **telles quelles**, ne pas les modifier)
- `assets/basdepage.js` (pied de page : version ✓/⚠/?, copyright « © 2026 JawlaDev » → https://jawladev.com/, Confidentialité, Conditions, ↻ Actualiser, langue, clair/sombre).
- `assets/boutoninstaller.js` + `sw.js` (bouton « Installer », service worker **sans cache**).
- Toute la configuration est dans `assets/pied.js`. Pour mettre à jour une brique : recopier le fichier depuis `lib` **et mettre sa version dans `assets/briques.json`** ; `tests/version.test.js` exige l'identité avec `../lib` quand les versions sont les mêmes, et signale « mise à jour disponible » quand `lib` est plus récent.

## Tests (à lancer avant chaque livraison)
```bash
for f in *.php; do php -l "$f"; done
php tests/sim.php            # 1200 parties simulées (moteur)
node tests/board.test.js     # chenille : aucun chevauchement
node tests/version.test.js   # contrat vitrine
sh tests/e2e/lancer.sh && NODE_PATH=$(npm root -g) node tests/e2e/parcours.js   # parcours complet dans un navigateur
NODE_PATH=$(npm root -g) node tests/e2e/vocal.js 3   # vocal automatique (micro simulé)
NODE_PATH=$(npm root -g) node tests/e2e/installer.js   # pastille « Installer » (5 cas)
NODE_PATH=$(npm root -g) node tests/e2e/choix-cote.js   # gauche / droite non demandé si les bouts sont identiques
NODE_PATH=$(npm root -g) node tests/e2e/sons.js  # musique (2 thèmes), effets de début / fin, flashs sur la table : rendu hors ligne + niveaux
NODE_PATH=$(npm root -g) node tests/e2e/recouvrement.js  # aucun élément fixed / sticky n'en recouvre un autre (156 écrans : 390 px et ordinateur, FR/AR/EN, clair/sombre)
```
Le parcours (Playwright + MariaDB locale, utilisateurs fictifs) vérifie : accueil, démo sans compte, solo contre bots, salle à 2, équipes 2 contre 2, groupes + invitation par lien, championnat, journal, classement, historique/replay, FR/AR/EN × bois/ivoire × clair/sombre × téléphone/ordinateur. **Critère : zéro erreur JavaScript, zéro appel API refusé (HTTP ≥ 400).**

## Déploiement
- `.github/workflows/deploy.yml` : à chaque push sur **`main`** → tests puis envoi FTPS vers `https://domino.jawladev.com/`. Secrets : `FTP_USERNAME`, `FTP_PASSWORD` (+ `FTP_SERVER` si différent) ; `FTP_DIR` (variable **ou** secret) est **obligatoire**, sans valeur par défaut. Jamais d'identifiant dans le dépôt.
- Premier démarrage : `install.php` (formulaire MySQL → crée les tables et `config.php`, puis se verrouille). Les tables manquantes sont aussi créées automatiquement (`db.php`, marqueur `.schema_v2`).
- Cron cPanel conseillé (quotidien) : `php …/cleanup.php` (vieilles salles, invités de la démo).
- `.htaccess` (modèle `lib/hebergement/htaccess.modele`) : HTTPS obligatoire, `no-cache` sur `index.html`, `sw.js`, `version.json`, `manifest.json`, CORS `https://jawladev.com` sur `version.json` et `icon-512.png`, en-têtes de sécurité (micro autorisé pour le vocal), fichiers serveur refusés. **Aucune adresse `github.io`** nulle part.

## Règles produit
- Le serveur est l'autorité (mélange, distribution, validation) ; un joueur ne reçoit que sa main. L'API n'accepte que **POST + JSON**.
- Démo « Jouer sans compte » : invité temporaire (`provider='guest'`), **parties contre des bots uniquement** ; salles en ligne, groupes, championnats et vocal refusés côté serveur (`needAccount()`).
- Contact public : **domino@jawladev.com** et le formulaire de la vitrine. **Jamais de téléphone, de WhatsApp ni d'adresse gmail personnelle** (kit, e-mails, pages légales). Signature « JawlaDev ». Pseudos fictifs uniquement dans les captures et le kit.
- Le jeu est **gratuit** (aucun achat, aucune mise).

## Kit vitrine
**Règle du propriétaire : ne PAS régénérer le kit (captures, manuels, présentations, flyers, visuels) à chaque correctif. On corrige d'abord tout le code ; le kit se refait une seule fois, à la fin, sur demande explicite.** (Les textes du kit peuvent être mis à jour à ce moment-là, y compris ce qui a changé depuis la dernière génération : invitation de salle par lien, vocal automatique, pièces plus grandes, icône.)
`kit/` (voir `kit/LISEZMOI.md`) : présentation PowerPoint, manuels PDF, flyer A5, dépliant A4, e-mails HTML, captures, logo, texte de fiche, visuels réseaux sociaux. Régénérer avec `python3 tools/kit/generer.py` après un changement visible du jeu.

## Voir aussi
`docs/PASSATION.md` (état du projet, architecture, reprise), `PASSATION_CLAUDE.md` et `HANDOVER.md` (historique du développement).
