<?php
// Nettoyage des vieilles salles. Cron cPanel (quotidien) : php /chemin/domino/cleanup.php
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }
require __DIR__ . '/config.php'; require __DIR__ . '/db.php';
$p = db();
$a = $p->exec("DELETE FROM rooms WHERE updated_at < NOW() - INTERVAL 7 DAY AND status <> 'playing'");
$b = $p->exec("DELETE FROM rooms WHERE updated_at < NOW() - INTERVAL 30 DAY");
$p->exec("DELETE FROM voice_signals WHERE created_at < NOW() - INTERVAL 1 DAY");
$p->exec("DELETE FROM room_players WHERE room_id NOT IN (SELECT id FROM rooms)");
echo "salles supprimées : " . ($a + $b) . "\n";
