<?php
function db() {
  static $pdo;
  if (!$pdo) {
    $pdo = new PDO('mysql:host=' . DB_HOST . ';dbname=' . DB_NAME . ';charset=utf8mb4', DB_USER, DB_PASS,
      [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC]);
    ensureSchema($pdo);
  }
  return $pdo;
}

// Migration automatique : crée les tables manquantes (installations plus anciennes). Une fois par version.
function ensureSchema($pdo) {
  $marker = __DIR__ . '/.schema_v2';
  if (file_exists($marker)) return;
  foreach (['schema', 'schema_championnat', 'schema_historique', 'schema_vocal', 'schema_invites'] as $f) {
    $sql = @file_get_contents(__DIR__ . "/sql/$f.sql"); if ($sql === false) return;
    $sql = preg_replace('/CREATE TABLE\s+(?!IF NOT EXISTS)/i', 'CREATE TABLE IF NOT EXISTS ', $sql);
    foreach (array_filter(array_map('trim', explode(';', $sql))) as $q) $pdo->exec($q);
  }
  @file_put_contents($marker, date('c'));
}
