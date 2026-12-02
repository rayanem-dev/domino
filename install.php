<?php
/* Installateur web de Domino. Envoyer le dossier, ouvrir /install.php, remplir le formulaire.
   Crée les tables, écrit config.php, se verrouille puis tente de se supprimer. */
header('X-Content-Type-Options: nosniff');
$lock = __DIR__ . '/install.lock';
if (file_exists($lock) || file_exists(__DIR__ . '/config.php')) { http_response_code(403); exit('Déjà installé. Supprimez install.php du serveur.'); }
$h = fn($s) => htmlspecialchars((string)$s, ENT_QUOTES, 'UTF-8');
$checks = [
  'PHP 7.4 ou plus (actuel : ' . PHP_VERSION . ')' => PHP_VERSION_ID >= 70400,
  'Extension pdo_mysql' => extension_loaded('pdo_mysql'),
  'Extension curl' => extension_loaded('curl'),
  'Dossier inscriptible' => is_writable(__DIR__),
];
$err = ''; $done = false;
$v = ['host' => 'localhost', 'name' => '', 'user' => '', 'google' => '249267797347-bc018qa48ac9bk9b9kv1tfgukaf4fsof.apps.googleusercontent.com', 'turn_url' => '', 'turn_user' => ''];
if ($_SERVER['REQUEST_METHOD'] === 'POST' && !in_array(false, $checks, true)) {
  foreach ($v as $k => $_) $v[$k] = trim($_POST[$k] ?? '');
  $pass = $_POST['pass'] ?? ''; $turnPass = $_POST['turn_pass'] ?? '';
  try {
    $pdo = new PDO("mysql:host={$v['host']};dbname={$v['name']};charset=utf8mb4", $v['user'], $pass, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
    foreach (['schema', 'schema_championnat', 'schema_historique', 'schema_vocal', 'schema_invites'] as $f) {
      $sql = file_get_contents(__DIR__ . "/sql/$f.sql");
      $sql = preg_replace('/CREATE TABLE\s+(?!IF NOT EXISTS)/i', 'CREATE TABLE IF NOT EXISTS ', $sql);
      foreach (array_filter(array_map('trim', explode(';', $sql))) as $q) $pdo->exec($q);
    }
    $e = fn($s) => var_export((string)$s, true);
    $cfg = "<?php\ndefine('DB_HOST', {$e($v['host'])});\ndefine('DB_NAME', {$e($v['name'])});\ndefine('DB_USER', {$e($v['user'])});\ndefine('DB_PASS', {$e($pass)});\n"
      . "define('GOOGLE_CLIENT_ID', {$e($v['google'])});\ndefine('TURN_URL', {$e($v['turn_url'])});\ndefine('TURN_USER', {$e($v['turn_user'])});\ndefine('TURN_PASS', {$e($turnPass)});\n";
    if (file_put_contents(__DIR__ . '/config.php', $cfg) === false) throw new Exception("Impossible d'écrire config.php");
    @chmod(__DIR__ . '/config.php', 0640);
    file_put_contents($lock, date('c'));
    $done = true; $removed = @unlink(__FILE__);
  } catch (Throwable $ex) { $err = $ex->getMessage(); }
}
?><!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Installation de Domino</title>
<style>body{font-family:system-ui;background:#2b1d12;color:#f3e3c3;max-width:520px;margin:30px auto;padding:0 16px}input{width:100%;padding:9px;margin:4px 0 12px;border-radius:6px;border:1px solid #8a6a43;background:#fff8e8;box-sizing:border-box}
button{background:#c9953a;border:0;padding:12px 20px;border-radius:8px;font-weight:700;cursor:pointer}.ok{color:#9fe09f}.ko{color:#ff8a8a}.box{background:#3b2a1b;padding:14px;border-radius:10px;margin-bottom:14px}</style></head><body>
<h1>الدومينو · Installation</h1>
<?php if ($done): ?>
<div class="box"><p class="ok">✔ Installation terminée : tables créées, config.php écrit.</p>
<p><?= $removed ? 'install.php a été supprimé.' : '<b class="ko">Supprimez install.php</b> manuellement (gestionnaire de fichiers).' ?></p>
<p><a href="./" style="color:#f0c36a">Ouvrir le jeu →</a></p>
<p>Pensez à ajouter l'origine <code>https://<?= $h($_SERVER['HTTP_HOST']) ?></code> dans Google Cloud Console (ID client OAuth).</p></div>
<?php else: ?>
<div class="box"><?php foreach ($checks as $l => $ok) echo '<div class="' . ($ok ? 'ok">✔ ' : 'ko">✘ ') . $h($l) . '</div>'; ?></div>
<?php if ($err) echo '<div class="box ko">' . $h($err) . '</div>'; ?>
<form method="post" class="box">
<label>Serveur MySQL<input name="host" value="<?= $h($v['host']) ?>" required></label>
<label>Nom de la base<input name="name" value="<?= $h($v['name']) ?>" required></label>
<label>Utilisateur<input name="user" value="<?= $h($v['user']) ?>" required></label>
<label>Mot de passe<input name="pass" type="password"></label>
<label>Google Client ID<input name="google" value="<?= $h($v['google']) ?>" required></label>
<details><summary>Vocal : serveur TURN (optionnel)</summary>
<label>URL (turn:hôte:3478)<input name="turn_url" value="<?= $h($v['turn_url']) ?>"></label>
<label>Utilisateur<input name="turn_user" value="<?= $h($v['turn_user']) ?>"></label>
<label>Mot de passe<input name="turn_pass" type="password"></label></details>
<button <?= in_array(false, $checks, true) ? 'disabled' : '' ?>>Installer</button></form>
<?php endif; ?></body></html>
