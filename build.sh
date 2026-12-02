#!/bin/sh
# Produit dist/domino-install.zip : un seul paquet à envoyer sur le serveur.
set -e; cd "$(dirname "$0")"; mkdir -p dist; rm -f dist/domino-install.zip
zip -qr dist/domino-install.zip .htaccess *.php *.html manifest.webmanifest assets sql README.md -x config.php config.example.php
echo "dist/domino-install.zip"
