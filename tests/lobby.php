<?php
// php tests/lobby.php : la vue d'un salon (avant le début de la partie, sans « rec ») ne doit jamais planter.
require __DIR__ . '/../DominoGame.php';
$s = DominoGame::newRoom(['mode' => 'ind', 'max' => 3], ['id' => 1, 'name' => 'A']);
DominoGame::join($s, ['id' => 2, 'name' => 'B']);
foreach ([0, 1, -1] as $seat) { $v = DominoGame::view($s, $seat); assert($v['seed'] === null && $v['status'] === 'lobby'); }
DominoGame::join($s, ['id' => 3, 'name' => 'C']); DominoGame::start($s);
$v = DominoGame::view($s, 0); assert($v['seed'] === null || count($v['seed']) === 2);
echo "vue salon : OK\n";
