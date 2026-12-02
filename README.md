# Domino (الدومينو)

Jeu de domino multijoueur (PHP 7.4+ / MySQL), temps réel par polling. Individuel 2-4, équipes 2 contre 2, bots, championnats, replays, FR/EN/AR.

## Installation (cPanel)
1. Créer une base MySQL et un utilisateur (cPanel → Bases de données MySQL).
2. `./build.sh` → envoyer `dist/domino-install.zip` dans le dossier du sous-domaine et l'extraire.
3. Ouvrir `https://votre-domaine/install.php`, remplir le formulaire : tables et `config.php` sont créés, l'installateur se supprime.
4. Google Cloud Console → ID client OAuth → ajouter l'origine JavaScript `https://votre-domaine`.
5. Cron quotidien conseillé : `php /chemin/domino/cleanup.php`.

Tests du moteur : `php tests/sim.php`. Notes de développement : `PASSATION_CLAUDE.md`, `HANDOVER.md`.
