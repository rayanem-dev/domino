# Fiche de passation pour Claude : Domino multijoueur (domino.jawladev.com)

Claude, ce fichier est ta mémoire du projet. Lis-le en entier avant d'agir.
Le propriétaire (jawladev.com) reprend le travail avec toi dans la session jawladev, une fois son abonnement réactivé.

## 1. Ta mission

1. **Créer le dépôt Git** du projet (GitHub ou GitLab, nom suggéré : `jawladev-domino`), avec le code de ce dossier.
2. **Déployer le jeu** sur l'hébergement PHP/MySQL du propriétaire, à l'adresse **https://domino.jawladev.com**.
3. **Rattacher le jeu à la vitrine jawladev.com** (qui présente déjà ses autres applications) : ajouter une entrée « Domino » qui pointe vers le sous-domaine, dans le même style que les autres applis.

Ne commence pas à coder avant d'avoir posé les questions de la section 6.

## 2. Contexte

- Le propriétaire a un hébergement **PHP + MySQL mutualisé**. Pas de WebSocket ni de processus permanent : le temps réel se fait par **polling** (toutes les 1,5 s).
- La vitrine **jawladev.com** gère ses applications existantes. Le jeu vivra sur un sous-domaine séparé, `domino.jawladev.com`.
- Connexion par **Google** pour commencer. Facebook ensuite (Instagram n'a plus de connexion publique : passer par Facebook Login).
- Public visé : joueurs de domino, notamment le domino par équipes 2 contre 2 très joué en Algérie, et un groupe de fans qui veulent suivre leurs statistiques sans forcément jouer sur le site.

## 3. Ce qui a été fait (code livré dans ce dossier)

| Fichier | Rôle |
|---|---|
| `schema.sql` | Tables `users`, `rooms` (état JSON + version), `room_players` |
| `schema_championnat.sql` | Tables `dgroups`, `group_members`, `championships`, `matches` |
| `config.php` | Accès MySQL et `GOOGLE_CLIENT_ID` (valeurs à remplir) |
| `db.php` | Connexion PDO |
| `DominoGame.php` | Moteur de règles, indépendant de l'interface |
| `api.php` | Toutes les actions de l'API (JSON) |
| `index.html` | Jeu : connexion Google, menu, salon, table de jeu |
| `groupes.html` | Groupes, championnats, saisie des parties, statistiques, page publique |
| `HANDOVER.md` | Première note de passation (installation et règles) |

### Jeu
- Double-six, 7 dominos par joueur. **Individuel 2 à 4 joueurs** ou **équipes 2 contre 2** (sièges 1+3 contre 2+4).
- Option **pioche** (2-3 joueurs) ou **bloqué**. Score à atteindre configurable (100 par défaut).
- 1ʳᵉ manche : le plus gros double (sinon le plus gros domino) ouvre. Ensuite le gagnant de la manche.
- Domino posé : le gagnant marque les points restants chez les adversaires. Partie bloquée : la plus petite main (ou équipe) gagne, égalité = 0 point.
- Salles avec code, reprise de partie via « Mes parties ».

### Mode solo contre des bots (ajouté après les premiers essais)
- Menu « Jouer contre des bots » : toi contre 1 bot, toi + 2 ou 3 bots, ou par équipes (toi + 1 bot contre 2 bots). Pas de championnat en solo.
- `DominoGame::addBots()`, `runBots()` et `botPick()` : les bots jouent côté serveur, à la suite, dès que c'est leur tour (après chaque action humaine). Stratégie simple : se débarrasser des gros dominos et garder des bouts présents en main.
- Les bots ont un `uid` négatif et `bot => true` dans `players`.

### Bug corrigé après le premier essai du propriétaire
- Les dominos jouables étaient surlignés mais **impossibles à poser** : la fonction globale `click()` était masquée dans l'attribut `onclick` d'un `<div>` par `HTMLElement.click()`. Renommée `pick()`. Éviter les noms de fonctions globales qui existent déjà sur les éléments HTML (`click`, `focus`, `submit`...).
- Avec l'option **pioche**, un joueur sans coup possible pioche jusqu'à pouvoir jouer : sa main peut donc dépasser 7 dominos, c'est normal. L'interface affiche maintenant « Ta main : N dominos » et un conseil à chaque tour. À confirmer avec le propriétaire si le cas se reproduit en mode « Bloqué ».

### Thème visuel et icône
- La photo fournie par le propriétaire (domino en bois sculpté, calligraphie « الدومينو », étoile mauresque) sert de fond de toutes les pages (`assets/fond.jpg`). `assets/bois.jpg` en est un détail découpé (texture de la table).
- `assets/theme.css` (chargé après le CSS de chaque page) applique le thème. Deux variantes au choix dans le menu, mémorisées dans `localStorage` : **bois sculpté** (défaut : table en bois avec étoile mauresque, pièces en bois aux pastilles creusées) et **ivoire classique** (feutre vert, pièces ivoire), via `html[data-theme]`.
- Icône du jeu pour la vitrine : `assets/icone-512.png` (aussi `icone-192.png`, `apple-touch-icon.png`, `icone-maskable-512.png`, `favicon.ico` et la source `icone-domino.svg`). `manifest.webmanifest` rend le jeu installable sur mobile.

### Historique et replay (style « replay » de Clash of Clans)
- Le moteur enregistre dans `state.rec` : pour chaque manche, les mains distribuées et la liste des coups (`p` posé, `d` pioché, `x` passe) + le résultat (`end`). Ces données **ne sont jamais envoyées** par `view()` pendant la partie.
- À la fin d'une partie (`game_over`), `mutate()` appelle `saveHistory()` : une ligne dans `game_history` (+ `game_history_players` pour les joueurs humains) ; `state.hid` permet d'afficher « Revoir la partie ». Tables : `schema_historique.sql`. Seules les parties **terminées** après la mise en service sont enregistrées.
- API : `history_list` (40 dernières parties du joueur) et `history_get` (réservé aux joueurs de la partie).
- `historique.html` : liste des parties et lecteur de replay (lecture/pause, vitesses x0,5 / x1 / x2 / x4 / x8 / x16, curseur, saut de manche, option « Voir les mains »). Le lecteur reconstitue la table à partir des coups.
- Pistes : lien de replay partageable (public), replays dans la page des groupes/championnats, statistiques tirées de l'historique, purge des vieux historiques.

### Chat rapide et vocal ouvert
- **Chat rapide** : 12 messages prédéfinis (`QUICK` dans `index.html`, indices validés dans `DominoGame::chat`), stockés dans `state.chat` et diffusés par le polling habituel, 1 message / 2 s par joueur, petit « ding » à la réception. Pas de texte libre (pas de modération à gérer).
- **Vocal ouvert** (`assets/voice.js`) : WebRTC en maillage (≤ 4 joueurs), micro ouvert dès qu'un joueur clique « Rejoindre le vocal », coupure du micro et coupure locale d'un joueur. Signalisation par `api.php` (`voice_join`, `voice_poll`, `voice_signal`, `voice_leave`) avec les tables de `schema_vocal.sql`, réservée aux joueurs de la salle. Le joueur dont l'identifiant est le plus petit envoie l'offre.
- **Limites à connaître** : HTTPS obligatoire (micro) ; STUN public seulement par défaut, donc la connexion peut échouer sur certains réseaux (mobile, CGNAT) : prévoir un serveur **TURN** (`TURN_URL`, `TURN_USER`, `TURN_PASS` dans `config.php`). Non testé : ni PHP ni micro n'étaient disponibles pour le développement. Par équipes, le vocal ouvert permet aux partenaires de se coordonner : décision de règle à valider avec le propriétaire.

### Trois langues (FR, EN, AR) et aide
- `assets/i18n.js` (chargé par `index.html` et `groupes.html`) : barre FR / EN / عربي + bouton « ? » en haut de l'écran, langue mémorisée dans `localStorage` (par défaut : langue du navigateur, sinon français). L'arabe passe la page en `dir="rtl"` ; la table et la main restent en `ltr` pour que la chaîne de dominos garde le même sens.
- Fonction `tr('texte français', {params})` : le **texte français sert de clé** du dictionnaire `D`. Pour ajouter un texte : l'écrire en français dans le code via `tr(...)`, puis ajouter son entrée `[anglais, arabe]` dans `D`. Les textes statiques du HTML sont traduits automatiquement par `applyStatic()`.
- Les messages d'erreur du serveur restent en français dans `api.php` et `DominoGame.php` ; le client les traduit grâce au même dictionnaire (toute nouvelle erreur doit y être ajoutée). Le journal de partie est stocké en codes (`p:3-4`, `d`, `x`) et traduit à l'affichage.
- Aide : fenêtre « Comment jouer » (9 rubriques, dans `H`) dans les trois langues.
- **Les traductions arabes et anglaises ont été rédigées par Claude : à faire relire par un locuteur natif** (le propriétaire) avant la mise en ligne.

### Icône (retravaillée)
- `assets/icone-domino.svg` : domino sculpté, étoile mauresque sur la moitié haute, « الدومينو » et « DOMINO » sur la moitié basse (le mot latin est le même en français et en anglais). Texte converti en tracés : le SVG ne dépend d'aucune police.
- Version sans texte, plus lisible en petit : `icone-domino-simple.svg` / `icone-simple-512.png` (source du `favicon.ico`).

### Championnats et statistiques
- Groupes avec admin, membres avec compte ou **invités sans compte** (pour les fans).
- Plusieurs championnats (saisons) par groupe, ouverts ou clos par l'admin.
- Une partie est gagnée par l'équipe qui atteint le score du championnat. **Victoire = 1 point, défaite = 0.** Classement : victoires, puis % de victoires, puis écart de points. Même calcul pour les duos.
- Parties du site : choix du championnat à la création de la salle (mode équipes forcé), résultat enregistré automatiquement (`recordMatch`).
- Parties jouées ailleurs : saisie par l'admin dans `groupes.html` (4 joueurs, scores, date).
- Statistiques : classement joueurs (J, V, D, %, écart, série), classement des duos, dernières parties.
- Lien public en lecture seule pour les fans : `groupes.html?t=TOKEN`.

### Choix techniques à connaître
- Le **serveur est l'autorité** : il mélange, distribue et valide chaque coup. Un joueur ne reçoit que sa propre main.
- L'état complet d'une partie est un JSON dans `rooms.state`, avec un numéro `version`. Le client interroge `state` et reçoit `unchanged` si rien n'a bougé.
- Les modifications passent par `mutate()` (transaction avec `SELECT ... FOR UPDATE`) pour éviter les conflits entre joueurs.
- `users` est indexée par (`provider`, `provider_uid`) : ajouter un fournisseur = vérifier son jeton côté serveur puis appeler `loginUser()`.

## 4. Important : le PHP n'a jamais été exécuté

L'environnement de rédaction n'avait pas PHP : seule la syntaxe JavaScript des deux pages a été vérifiée (Node). Le premier essai du propriétaire a déjà révélé un bug d'interface (voir plus haut), il peut en rester d'autres. Avant tout déploiement :
1. Vérifier la syntaxe PHP (`php -l` sur chaque fichier). PHP **7.4 ou plus** requis, avec les extensions `pdo_mysql` et `curl`.
2. Tester en local ou sur un sous-domaine de test une partie complète à 2, 3 puis 4 joueurs, en individuel puis par équipes, avec pioche puis bloqué.
3. Tester le flux championnat : salle liée à un championnat, fin de partie, enregistrement automatique, statistiques.
4. Corriger ce qui casse avant d'ajouter quoi que ce soit.

### Points de sécurité à traiter
- `api.php` fusionne `$_GET` et le corps JSON : les actions qui modifient des données peuvent donc être déclenchées par une simple URL. **Restreindre ces actions à POST** (protection CSRF), en plus du cookie `SameSite=Lax`.
- Mettre `config.php` hors de la racine web, ou le bloquer par `.htaccess`. Ne jamais le commiter avec les vrais identifiants : créer un `config.example.php` et ajouter `config.php` au `.gitignore`.
- Ne pas laisser `schema*.sql` ni les fichiers `.md` accessibles publiquement sur le serveur.
- Limiter les appels (rate limit simple) et nettoyer les vieilles salles par cron.

## 5. Plan de déploiement sur domino.jawladev.com

1. **Dépôt** : créer le repo, ajouter `.gitignore` (`config.php`), `config.example.php`, un `README.md` court, puis pousser le code.
2. **Sous-domaine** : créer `domino.jawladev.com` dans le panneau de l'hébergeur, pointant vers un dossier dédié, avec **HTTPS** actif (obligatoire pour la connexion Google et les cookies sécurisés).
3. **Base MySQL** : créer une base et un utilisateur dédiés, importer `schema.sql` puis `schema_championnat.sql`.
4. **Configuration** : copier `config.example.php` en `config.php` sur le serveur et renseigner la base et le `GOOGLE_CLIENT_ID`.
5. **Google** : dans Google Cloud Console, créer un ID client OAuth « Application Web » et ajouter l'origine JavaScript autorisée `https://domino.jawladev.com`.
6. **Envoi des fichiers** : par Git sur le serveur si l'hébergeur le permet, sinon par FTP ou le gestionnaire de fichiers.
7. **Essai réel** : connexion Google, création de salle, partie à plusieurs comptes sur plusieurs appareils, puis groupe et championnat.
8. **Vitrine** : ajouter l'entrée Domino sur jawladev.com (voir questions ci-dessous), puis vérifier le lien depuis la vitrine.

## 6. Questions à poser au propriétaire avant de commencer

1. Quel hébergeur et quel panneau (cPanel, Plesk, autre) ? Accès SSH, Git ou FTP seulement ?
2. Quelle version de PHP est disponible, et peut-on la choisir par sous-domaine ?
3. Où héberger le dépôt (GitHub, GitLab) et quel nom lui donner ?
4. Comment la vitrine jawladev.com liste-t-elle ses applications (page statique, base de données, CMS) ? Peux-tu voir son code pour copier le style ?
5. Existe-t-il déjà un projet Google Cloud / un ID client OAuth pour jawladev, ou faut-il en créer un ?
6. Les comptes existants de jawladev.com doivent-ils être reliés au jeu (connexion unique) ou le jeu reste-t-il indépendant ?
7. Le nom d'affichage et le logo à utiliser sur la vitrine ?

## 7. Backlog (après le déploiement)

- Confrontations directes joueur contre joueur et duo contre duo.
- Graphiques d'évolution des statistiques.
- Saisie des parties manche par manche.
- Promotion d'un membre en admin, fusion d'un joueur invité avec son compte Google.
- Bots pour remplacer un joueur absent, chrono par tour, reprise après déconnexion. Effets sonores (domino posé, etc.) : seul un « ding » de message existe pour l'instant.
- Connexion Facebook, éventuel lien avec les comptes de jawladev.com.
- Classement général, chat, sons, affichage de la chaîne de dominos en serpent.
- Si le polling devient lourd : passer à SSE, ou à un service temps réel (Pusher, Ably) en gardant le moteur PHP tel quel.
- Règles du domino algérien par équipes à confirmer avec le propriétaire (le moteur applique des règles génériques, voir `HANDOVER.md`).

## 8. Message de reprise à coller au début de la session

> Claude, lis `PASSATION_CLAUDE.md` dans le projet domino. Pose-moi d'abord les questions de la section 6, puis crée le dépôt Git, prépare le déploiement PHP/MySQL sur domino.jawladev.com et rattache le jeu à la vitrine jawladev.com. Avant de déployer, vérifie la syntaxe PHP et teste une partie complète.
