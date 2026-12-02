# Kit vitrine — Domino (https://domino.jawladev.com/)

Jeu **gratuit** · version 2026.12.02.1 · contact : domino@jawladev.com et le formulaire de la vitrine https://jawladev.com/ · signature « JawlaDev ».
Pseudos fictifs uniquement. QR code → https://domino.jawladev.com/. Règles de contenu : voir `CLAUDE.md` (section « Règles produit »).

| Dossier / fichier | Contenu |
|---|---|
| `presentations/Domino-presentation-<fr|en|ar>.pptx` | présentation de 10 diapositives (l'arabe de droite à gauche) |
| `manuels/Domino-manuel-<fr|en|ar>.pdf` | manuel illustré (7 pages) |
| `flyers/Domino-flyer-A5-recto-verso-<fr|en|ar>.pdf` | flyer A5, 2 pages (recto / verso), QR code |
| `depliants/Domino-depliant-A4-2-plis-<fr|en|ar>.pdf` | dépliant A4 à 2 plis (3 volets), page extérieure puis page intérieure |
| `emails/Domino-email-0N-*-<fr|en|ar>.html` | 4 e-mails prêts à envoyer : premier contact, direction, relance, message court (l'objet est dans `<title>`) |
| `captures/<fr|ar|en>-01..06-*.png` | 6 écrans : accueil, table de jeu, équipes, championnat, classement, replay (FR + AR ; EN pour les documents anglais) ; `-02-table-seule` = la table seule |
| `visuels/Domino-visuel-<carre|story|paysage>-<fr|en|ar>.png` | visuels réseaux sociaux : carré 1080×1080, story 1080×1920, paysage 1200×630 |
| `logo/` | icône 512 / 192 / maskable, SVG, logos horizontaux (3 langues), `qr-domino.png` |
| `fiche-vitrine.md` | texte de fiche : accroche, description, 6 thèmes de fonctions, en 3 langues |

Les e-mails chargent le logo depuis https://domino.jawladev.com/icon-192.png (visible une fois le site publié).

## Régénérer
Voir l'en-tête de `tools/kit/captures.js` (captures), puis `python3 tools/kit/generer.py` (documents) et `python3 tools/kit/controle.py` (contrôle par extraction de texte).
