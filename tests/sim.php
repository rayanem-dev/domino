<?php
// Simulation : parties complètes, tous les joueurs jouent via le moteur. php tests/sim.php
require __DIR__ . '/../DominoGame.php';
$fail = 0; $games = 0;
foreach ([['ind',2],['ind',3],['ind',4],['team',4]] as [$mode,$n]) foreach ([true,false] as $draw) for ($g = 0; $g < 200; $g++) {
  $users = []; for ($i = 1; $i <= $n; $i++) $users[] = ['id' => $i, 'name' => "J$i"];
  if ($mode === 'team' || $n < 2) {}
  if ($draw && $n == 4) continue; // pioche : 2-3 joueurs
  $s = DominoGame::newRoom(['mode'=>$mode,'max'=>$n,'draw'=>$draw,'target'=>100], $users[0]);
  for ($i = 1; $i < $n; $i++) DominoGame::join($s, $users[$i]);
  try {
    DominoGame::start($s); $steps = 0;
    while ($s['status'] !== 'game_over') {
      if (++$steps > 20000) throw new Exception('boucle infinie');
      if ($s['status'] === 'round_over') { DominoGame::nextRound($s); continue; }
      $seat = $s['turn']; $m = DominoGame::legal($s, $seat);
      $tot = array_sum(array_map('count', $s['hands'])) + count($s['boneyard']) + count($s['board']);
      if ($tot != ($s["draw"] ? 28 : 7*$n)) throw new Exception("dominos=$tot");
      if ($m) { $mv = $m[array_rand($m)]; DominoGame::play($s, $seat, $mv['a'], $mv['b'], $mv['side']); }
      elseif ($s['draw'] && $s['boneyard']) DominoGame::draw($s, $seat);
      else DominoGame::pass($s, $seat);
    }
    if (max($s['scores']) < 100) throw new Exception('fin sans atteindre le score');
    $games++;
  } catch (Throwable $e) { $fail++; if ($fail < 6) echo "ECHEC $mode/$n/draw=$draw : ", $e->getMessage(), "\n"; }
}
echo "parties ok: $games, echecs: $fail\n";
