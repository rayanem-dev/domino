# Passation — Domino (https://domino.jawladev.com/)

État au **2 décembre 2026**, version **2026.12.02.1**. Jeu **gratuit**. Ce document complète `CLAUDE.md` (règles de travail) ; l'historique du développement est dans `PASSATION_CLAUDE.md` et `HANDOVER.md`.

## 1. Ce que fait le produit
- **Jeu** : double-six, 7 pièces par joueur ; individuel 2 à 4 joueurs ou **équipes 2 contre 2** ; règle « bloqué » ou « avec pioche » ; objectif de points réglable. Plateau en **chenille** (la chaîne tourne au bord de la table, les doubles sont posés en travers), animations lentes, sons et musique d'ambiance (WebAudio, aucun fichier audio), thèmes de table **bois sculpté** / **ivoire classique**.
- **Démo sans compte** : « Jouer sans compte » crée un invité temporaire (`provider='guest'`) limité aux parties contre des bots.
- **En ligne** (connexion Google) : salles avec code, reprise de partie, chat rapide, vocal WebRTC, clôture de la salle par son créateur.
- **Groupes et championnats** (« journaux ») : invitation par lien (entrée directe après connexion) ou par e-mail, rôles admin, saisons, saisie manuelle des scores, classements triables, duos, lien public en lecture seule, publication du résultat décidée par le créateur de la partie, suppression de saison / de journal.
- **Historique et replay** (x0,5 à x16) réservés aux joueurs de la partie.
- **Trois langues** FR / EN / AR (RTL), clair / sombre, installable (PWA), pages Confidentialité, Conditions, Nouveautés.

## 2. Architecture
| Fichier | Rôle |
|---|---|
| `DominoGame.php` | moteur de règles (indépendant de l'interface), bots, vue par joueur, enregistrement des coups (replay) |
| `api.php` | toute l'API (POST + JSON). `needUser()` / `needAccount()` (comptes Google uniquement) |
| `db.php`, `sql/*.sql` | PDO ; création automatique des tables manquantes (`ensureSchema`, marqueur `.schema_v2`) |
| `install.php` | installateur web (formulaire → tables + `config.php`, puis verrouillage) ; `config.example.php` |
| `cleanup.php` | cron : vieilles salles, invités de la démo (CLI uniquement) |
| `index.html` | jeu : connexion, menu, salon, table ; `groupes.html` ; `historique.html` |
| `assets/board.js` | chenille (calcul des positions, recentrage, test de non-chevauchement) |
| `assets/fx.js` | sons, musique (oud hijaz / piano), confettis, bouton 🎨 |
| `assets/i18n.js` | traductions FR/EN/AR + aide ; `assets/theme.css` (bois, ivoire, clair) |
| `assets/pied.js` | configuration unique de `basdepage` + `boutoninstaller` (version) |
| `version.json`, `manifest.json`, `icon-*.png`, `sw.js`, `.htaccess` | contrat avec la vitrine |

Tables : `users`, `rooms` (état JSON + version), `room_players`, `dgroups`, `group_members`, `championships`, `matches`, `game_history(_players)`, `voice_*`, `group_invites`.

## 3. Contrat avec la vitrine jawladev.com
`https://domino.jawladev.com/` en HTTPS ; `version.json` (`{"version":"AAAA.MM.JJ.n"}` = version affichée) et `icon-512.png` lisibles par `https://jawladev.com` (CORS) ; `manifest.json` avec icônes 192 / 512 / maskable ; aucune adresse `github.io` ; « JawlaDev » du copyright → https://jawladev.com/. Démo en un clic : « Jouer sans compte ». Le kit commercial est dans `kit/`.

## 4. Publier une nouvelle version
1. Développer sur une branche, lancer les tests (voir `CLAUDE.md`).
2. `node tools/version.js` + entrée dans `nouveautes.html` (3 langues).
3. Fusionner sur `main` : le workflow teste puis publie par FTPS. Vérifier ensuite le pied de page : **✓** = site à jour.
4. Régénérer le kit si l'interface a changé : `python3 tools/kit/generer.py`.

## 5. Réglages côté hébergement / Google
- GitHub → Settings → Secrets and variables → Actions : `FTP_USERNAME`, `FTP_PASSWORD`, `FTP_DIR` (obligatoire), `FTP_SERVER` si besoin.
- cPanel : sous-domaine + HTTPS (AutoSSL), PHP ≥ 7.4 avec `pdo_mysql` et `curl`, base MySQL dédiée, cron quotidien `cleanup.php`, adresse **domino@jawladev.com** créée (contact public et expéditeur `noreply@`).
- Google Cloud Console : ID client OAuth « Application Web », origine JavaScript autorisée `https://domino.jawladev.com`.

### Vocal : serveur relais TURN (indispensable sur les réseaux mobiles)
Le vocal est du WebRTC en maillage, **automatique** dès qu'une salle compte 2 joueurs humains (chacun peut couper son micro ou quitter ; s'il quitte il n'est plus rejoint). Sur Wi-Fi ou réseaux simples la connexion directe (STUN) suffit. Sur 4G/5G (NAT « symétrique », CGNAT) ou derrière certains pare-feu elle échoue : le joueur voit « connexion… » puis « réseau bloqué ». La solution est un serveur **TURN** (relais audio). Sans en héberger un soi-même (coturn), un compte gratuit chez un fournisseur TURN (Metered, Cloudflare Realtime…) donne une adresse et des identifiants. Les saisir dans `config.php` sur le serveur (ou dans le formulaire de `install.php`) :
```php
define('TURN_URL', 'turn:EXEMPLE.net:80,turn:EXEMPLE.net:443?transport=tcp,turns:EXEMPLE.net:443?transport=tcp'); // plusieurs adresses séparées par des virgules
define('TURN_USER', '…'); define('TURN_PASS', '…');
```
Aucun redéploiement : `config.php` n'est jamais écrasé. Test local : `node tests/e2e/vocal.js 3` (micro simulé).

## 6. Points de vigilance
- **Ne jamais modifier** `assets/basdepage.js`, `assets/boutoninstaller.js`, `sw.js` (copies de `lib`).
- Un salon en attente n'a pas encore de `rec` : toute lecture de l'état doit supposer ce cas (bogue corrigé le 2 décembre, test `tests/lobby.php`).
- Éviter les noms de fonctions globales qui existent sur les éléments HTML (`click`, `focus`…).
- Traductions EN / AR à faire relire par un locuteur natif.
- L'envoi d'e-mails d'invitation utilise `mail()` : à vérifier sur l'hébergement (sinon le lien se partage à la main).

## 7. Reste à faire (idées)
Connexion Facebook ; fusion d'un invité de groupe avec un compte ; chrono par tour ; reprise après déconnexion ; règles du domino algérien par équipes à confirmer ; statistiques graphiques ; export des classements.
