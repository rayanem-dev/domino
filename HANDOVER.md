# Passation : Domino multijoueur (jawladev)

**Je continuerai ce projet avec Claude dans la session jawladev une fois mon abonnement réactivé.**

## Stack
PHP + MySQL sur l'hébergement existant. Pas de WebSocket : le client interroge `api.php?action=state` toutes les 1,5 s
(renvoie `unchanged` si la version n'a pas bougé). Le serveur est l'autorité : il mélange, distribue, valide chaque coup
et ne renvoie à chaque joueur que sa propre main.

## Fichiers
- `schema.sql` : tables `users`, `rooms` (état JSON + version), `room_players`
- `config.php` : accès MySQL + `GOOGLE_CLIENT_ID`
- `db.php` : connexion PDO
- `DominoGame.php` : moteur de règles (indépendant de l'interface)
- `api.php` : endpoints (auth_google, create, join, start, state, play, draw, pass, next, mine)
- `index.html` : interface (connexion, menu, salon, table)

## Installation
1. Importer `schema.sql` dans MySQL.
2. Renseigner `config.php`.
3. Google Cloud Console → Identifiants → ID client OAuth « Application Web », ajouter l'origine JavaScript autorisée (ex. `https://jawladev.com`), coller l'ID dans `config.php`.
4. Envoyer le dossier sur le serveur (ex. `jawladev.com/domino/`, HTTPS obligatoire).

## Règles implémentées
Double-six, 7 dominos par joueur. Individuel 2-4 joueurs ou équipes 2 contre 2 (sièges 1+3 contre 2+4).
Option pioche (2-3 joueurs) ou bloqué. 1ʳᵉ manche : plus gros double (sinon plus gros domino) ouvre ; ensuite le gagnant de la manche.
Domino posé : le gagnant marque les points restants des adversaires. Bloqué : plus petite main gagne, égalité = 0 point. Objectif configurable (100 par défaut).

## Groupes et championnats (ajout)
- Importer aussi `schema_championnat.sql`.
- Un groupe a un admin, des membres avec compte ou **invités sans compte** (fans), et plusieurs championnats/saisons.
- Une partie gagnée = une équipe qui atteint le score du championnat (100 par défaut). Victoire = 1 point, défaite = 0.
  Classement : victoires, puis % de victoires, puis écart de points. Même calcul pour les duos.
- Parties du site : à la création d'une salle, choisir un championnat (mode équipes forcé) ; le résultat est enregistré automatiquement (`recordMatch`).
- Parties jouées ailleurs : l'admin les saisit dans `groupes.html` (onglet Parties). Les binômes sont libres à chaque partie.
- Statistiques : classement joueurs (J, V, D, %, écart, série), classement des duos, dernières parties. Lien public lecture seule : `groupes.html?t=TOKEN`.
- Pas encore fait : confrontations directes joueur contre joueur, graphiques d'évolution, saisie manche par manche, promotion d'un membre en admin, fusion d'un invité avec un compte.

## Mode solo (bots)
Menu « Jouer contre des bots » : 1 à 3 bots, ou par équipes avec un bot partenaire. Les bots jouent côté serveur (`runBots`). Détails dans `PASSATION_CLAUDE.md`.

## Langues et aide
Français, anglais et arabe (barre en haut de l'écran) et fenêtre d'aide. Voir `PASSATION_CLAUDE.md` pour ajouter un texte.

## Chat rapide et vocal
Importer aussi `schema_vocal.sql`. Détails et limites (HTTPS, TURN) dans `PASSATION_CLAUDE.md`.

## Historique et replay
Importer aussi `schema_historique.sql`. Page `historique.html` (replay x0,5 à x16). Détails dans `PASSATION_CLAUDE.md`.

## À faire
- Facebook : vérifier le jeton côté serveur puis appeler `loginUser('facebook', ...)` (déjà prévu). Instagram n'a plus de connexion publique : passer par Facebook Login.
- Lier `users` aux comptes existants de jawladev.com (SSO ou table de correspondance).
- Bots pour remplacer un joueur absent, chrono par tour, déconnexion/reprise.
- Classement, chat, sons, affichage en serpent de la chaîne de dominos.
- Nettoyage des vieilles salles (cron).
