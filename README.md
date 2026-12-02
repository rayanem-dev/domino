# Domino (الدومينو)

Jeu de domino multijoueur (PHP 7.4+ / MySQL), temps réel par polling. Individuel 2-4, équipes 2 contre 2, bots, championnats, replays, FR/EN/AR.

## Première installation (cPanel)
1. Créer une base MySQL et un utilisateur (cPanel → Bases de données MySQL).
2. Pousser sur `main` : le déploiement automatique envoie les fichiers (voir ci-dessous).
3. Ouvrir `https://domino.jawladev.com/install.php`, remplir le formulaire : tables et `config.php` sont créés, l'installateur se verrouille.
4. Google Cloud Console → ID client OAuth → ajouter l'origine JavaScript `https://domino.jawladev.com`.
5. Cron quotidien conseillé : `php /chemin/domino/cleanup.php`.

## Déploiement automatique
`.github/workflows/deploy.yml` : à chaque push sur `main`, GitHub Actions vérifie la syntaxe PHP, lance `tests/sim.php`, puis envoie les fichiers par FTPS. `config.php` (créé sur le serveur) n'est jamais écrasé.

Secrets à créer (GitHub → Settings → Secrets and variables → Actions) :
- `FTP_SERVER` : hôte FTP (ex. `ftp.jawladev.com`)
- `FTP_USERNAME` / `FTP_PASSWORD` : compte FTP cPanel limité au dossier du sous-domaine
- `FTP_DIR` : dossier distant, avec `/` final (ex. `/` si le compte FTP est limité, sinon `/domino.jawladev.com/`)

Tests du moteur : `php tests/sim.php`. Notes de développement : `PASSATION_CLAUDE.md`, `HANDOVER.md`.
