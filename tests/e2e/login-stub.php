<?php
// ⚠ TEST UNIQUEMENT (copié par lancer.sh dans le dossier de test, jamais déployé : tests/ est exclu du déploiement).
// /login.php?u=N : crée (si besoin) l'utilisateur fictif N et ouvre sa session, sans Google.
session_start(); require __DIR__ . '/config.php'; require __DIR__ . '/db.php';
$names = ['Karim', 'Lina', 'Samir', 'Yasmine', 'Nadia', 'Rachid', 'Amel', 'Walid', 'Sofiane', 'Dalila'];
$n = max(1, min(10, (int)($_GET['u'] ?? 1)));
$p = db(); $p->prepare("INSERT IGNORE INTO users(provider,provider_uid,name) VALUES('test',?,?)")->execute(["t$n", $names[$n - 1]]);
$s = $p->prepare("SELECT id FROM users WHERE provider='test' AND provider_uid=?"); $s->execute(["t$n"]);
$_SESSION['uid'] = (int)$s->fetchColumn(); echo 'ok';
