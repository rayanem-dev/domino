#!/bin/sh
# Monte une copie de l'application dans un dossier de test, sur une base MySQL vierge, avec des utilisateurs fictifs.
# Usage : [DB=domino_e2e] [PORT=8100] sh tests/e2e/lancer.sh [dossier_de_travail]   → affiche l'adresse ; arrêt : pkill -f "php -S 127.0.0.1:8100"
set -e
ROOT=$(cd "$(dirname "$0")/../.." && pwd); WORK=${1:-/tmp/domino-e2e}; DB=${DB:-domino_e2e}; PORT=${PORT:-8100}
pgrep mariadbd >/dev/null 2>&1 || pgrep mysqld >/dev/null 2>&1 || { mkdir -p /run/mysqld; chown mysql /run/mysqld 2>/dev/null || true; (nohup mysqld_safe --user=mysql >/tmp/mysql-e2e.log 2>&1 &); sleep 8; }
mysql -e "DROP DATABASE IF EXISTS $DB; CREATE DATABASE $DB CHARACTER SET utf8mb4; CREATE USER IF NOT EXISTS 'dom'@'localhost' IDENTIFIED BY 'dompass'; GRANT ALL ON $DB.* TO 'dom'@'localhost';"
pkill -f "php -S 127.0.0.1:$PORT" 2>/dev/null || true
rm -rf "$WORK"; mkdir -p "$WORK"; cd "$ROOT"
cp -r *.php *.html *.json sw.js *.png .htaccess assets sql "$WORK"/ 2>/dev/null || true
rm -f "$WORK/config.example.php"
cat > "$WORK/config.php" <<EOF
<?php
define('DB_HOST','localhost');define('DB_NAME','$DB');define('DB_USER','dom');define('DB_PASS','dompass');
define('GOOGLE_CLIENT_ID','test.apps.googleusercontent.com');define('TURN_URL','');define('TURN_USER','');define('TURN_PASS','');
EOF
cp tests/e2e/login-stub.php "$WORK/login.php"
(cd "$WORK" && nohup php -S 127.0.0.1:$PORT >/tmp/php-$PORT.log 2>&1 &)
sleep 1; echo "http://127.0.0.1:$PORT"
