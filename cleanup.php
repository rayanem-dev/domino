<?php
// Nettoyage des vieilles salles. Cron cPanel (quotidien) : php /chemin/domino/cleanup.php
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }
require __DIR__ . '/config.php'; require __DIR__ . '/db.php';
$p = db();
$a = $p->exec("DELETE FROM rooms WHERE updated_at < NOW() - INTERVAL 7 DAY AND status <> 'playing'");
$b = $p->exec("DELETE FROM rooms WHERE updated_at < NOW() - INTERVAL 30 DAY");
$p->exec("DELETE FROM voice_signals WHERE created_at < NOW() - INTERVAL 1 DAY");
$p->exec("DELETE FROM room_players WHERE room_id NOT IN (SELECT id FROM rooms)");
// Démo « Jouer sans compte » : les invités de plus de 2 jours et leurs parties disparaissent.
$g = "SELECT id FROM users WHERE provider='guest' AND created_at < NOW() - INTERVAL 2 DAY";
$p->exec("DELETE FROM room_players WHERE user_id IN ($g)");
$p->exec("DELETE FROM rooms WHERE host_id IN ($g)");
$p->exec("DELETE FROM game_history WHERE solo=1 AND id IN (SELECT history_id FROM game_history_players WHERE user_id IN ($g))");
$p->exec("DELETE FROM game_history_players WHERE user_id IN ($g)");
$gu = $p->exec("DELETE FROM users WHERE provider='guest' AND created_at < NOW() - INTERVAL 2 DAY");
echo "invités supprimés : $gu\n";
echo "salles supprimées : " . ($a + $b) . "\n";
