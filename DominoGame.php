<?php
/*
 * PASSATION : moteur de règles (le serveur est l'autorité, les mains restent secrètes).
 * Je continuerai ce projet avec Claude dans la session jawladev une fois mon abonnement réactivé.
 * Voir HANDOVER.md pour l'état d'avancement.
 *
 * Variantes : mode 'ind' (2-4 joueurs) ou 'team' (4 joueurs, sièges 0+2 contre 1+3),
 * 'draw' = pioche (2-3 joueurs) sinon jeu bloqué, 'target' = score à atteindre.
 */
class DominoGame {
  static function pl($u) { return ['uid' => (int)$u['id'], 'name' => $u['name'], 'avatar' => $u['avatar'] ?? '']; }
  static function seat($s, $uid) { foreach ($s['players'] as $i => $p) if ($p['uid'] == $uid) return $i; return -1; }

  static function newRoom($o, $u) {
    $mode = ($o['mode'] ?? 'ind') === 'team' ? 'team' : 'ind';
    $max = $mode === 'team' ? 4 : max(2, min(4, (int)($o['max'] ?? 4)));
    return ['mode' => $mode, 'max' => $max, 'draw' => !empty($o['draw']),
      'target' => max(20, min(500, (int)($o['target'] ?? 100))), 'status' => 'lobby',
      'players' => [self::pl($u)], 'hands' => [], 'boneyard' => [], 'board' => [], 'ends' => null,
      'turn' => 0, 'passes' => 0, 'scores' => [], 'round' => 0, 'starter' => null, 'must' => null,
      'last' => null, 'log' => []];
  }

  static function join(&$s, $u) {
    if (self::seat($s, $u['id']) >= 0) return;
    if ($s['status'] !== 'lobby') throw new Exception('Partie déjà commencée');
    if (count($s['players']) >= $s['max']) throw new Exception('Salle pleine');
    $s['players'][] = self::pl($u);
  }

  static function start(&$s) {
    $n = count($s['players']);
    if ($s['status'] !== 'lobby') throw new Exception('Partie déjà commencée');
    if ($s['mode'] === 'team' && $n != 4) throw new Exception('Il faut 4 joueurs pour jouer par équipes');
    if ($n < 2) throw new Exception('Il faut au moins 2 joueurs');
    $s['max'] = $n;
    $s['scores'] = $s['mode'] === 'team' ? [0, 0] : array_fill(0, $n, 0);
    self::deal($s);
  }

  static function deal(&$s) {
    $n = count($s['players']); $t = [];
    for ($a = 0; $a <= 6; $a++) for ($b = $a; $b <= 6; $b++) $t[] = [$a, $b];
    shuffle($t);
    $s['hands'] = [];
    for ($i = 0; $i < $n; $i++) $s['hands'][] = array_splice($t, 0, 7);
    $s['boneyard'] = $s['draw'] ? $t : [];
    $s['board'] = []; $s['ends'] = null; $s['passes'] = 0; $s['round']++;
    $s['status'] = 'playing'; $s['last'] = null; $s['must'] = null;
    if ($s['starter'] === null) { // 1ère manche : plus gros double, sinon plus gros domino
      $best = -1; $seat = 0;
      foreach ($s['hands'] as $i => $h) foreach ($h as $x) {
        $k = ($x[0] == $x[1] ? 100 : 0) + $x[0] + $x[1];
        if ($k > $best) { $best = $k; $seat = $i; $s['must'] = $x; }
      }
      $s['starter'] = $seat;
    }
    $s['turn'] = $s['starter'];
    $s['rec'][] = ['hands' => $s['hands'], 'start' => $s['starter'], 'ev' => []]; // historique : mains distribuées
  }

  // Historique : p = posé (siège, a, b, côté), d = pioché (siège, a, b), x = passe (siège)
  static function ev(&$s, $e) { $s['rec'][count($s['rec']) - 1]['ev'][] = $e; }

  static function nextRound(&$s) {
    if ($s['status'] !== 'round_over') throw new Exception('Manche non terminée');
    self::deal($s);
  }

  static function legal($s, $seat) {
    $m = [];
    foreach ($s['hands'][$seat] as $x) {
      if (!$s['board']) {
        if ($s['must'] && $x !== $s['must']) continue;
        $m[] = ['a' => $x[0], 'b' => $x[1], 'side' => 'R'];
        continue;
      }
      foreach (['L' => 0, 'R' => 1] as $side => $k)
        if ($x[0] == $s['ends'][$k] || $x[1] == $s['ends'][$k]) $m[] = ['a' => $x[0], 'b' => $x[1], 'side' => $side];
    }
    return $m;
  }

  static function chk($s, $seat) {
    if ($s['status'] !== 'playing') throw new Exception('Pas de manche en cours');
    if ($seat < 0 || $s['turn'] !== $seat) throw new Exception("Ce n'est pas ton tour");
  }

  static function log(&$s, $seat, $msg) {
    $s['log'][] = ['seat' => $seat, 'msg' => $msg];
    $s['log'] = array_slice($s['log'], -20);
  }

  static function play(&$s, $seat, $a, $b, $side) {
    self::chk($s, $seat);
    if ($a > $b) [$a, $b] = [$b, $a];
    $ok = false;
    foreach (self::legal($s, $seat) as $m) if ($m['a'] == $a && $m['b'] == $b && $m['side'] === $side) $ok = true;
    if (!$ok) throw new Exception('Coup illégal');
    $h = &$s['hands'][$seat];
    foreach ($h as $i => $x) if ($x[0] == $a && $x[1] == $b) { array_splice($h, $i, 1); break; }
    unset($h);
    if (!$s['board']) { $s['board'][] = [$a, $b]; $s['ends'] = [$a, $b]; }
    elseif ($side === 'L') { $e = $s['ends'][0]; $o = $a == $e ? $b : $a; array_unshift($s['board'], [$o, $e]); $s['ends'][0] = $o; }
    else { $e = $s['ends'][1]; $o = $a == $e ? $b : $a; $s['board'][] = [$e, $o]; $s['ends'][1] = $o; }
    $s['passes'] = 0;
    self::ev($s, ['p', $seat, $a, $b, $side]);
    self::log($s, $seat, "p:$a-$b");
    if (!$s['hands'][$seat]) self::endRound($s, $seat, false);
    else $s['turn'] = ($seat + 1) % count($s['players']);
  }

  static function draw(&$s, $seat) {
    self::chk($s, $seat);
    if (!$s['draw'] || !$s['boneyard']) throw new Exception('Pioche impossible');
    if (self::legal($s, $seat)) throw new Exception('Tu as un coup à jouer');
    $t = array_pop($s['boneyard']); $s['hands'][$seat][] = $t;
    self::ev($s, ['d', $seat, $t[0], $t[1]]);
    self::log($s, $seat, 'd');
  }

  static function pass(&$s, $seat) {
    self::chk($s, $seat);
    if (self::legal($s, $seat)) throw new Exception('Tu as un coup à jouer');
    if ($s['draw'] && $s['boneyard']) throw new Exception('Tu dois piocher');
    $s['passes']++;
    self::ev($s, ['x', $seat]);
    self::log($s, $seat, 'x');
    if ($s['passes'] >= count($s['players'])) self::endRound($s, null, true);
    else $s['turn'] = ($seat + 1) % count($s['players']);
  }

  // Domino posé : le gagnant marque les points restants chez les adversaires.
  // Partie bloquée : la plus petite main (ou équipe) gagne, égalité = 0 point.
  static function endRound(&$s, $w, $blocked) {
    $p = array_map(fn($h) => array_sum(array_map('array_sum', $h)), $s['hands']);
    $pts = 0; $win = null;
    if ($s['mode'] === 'team') {
      $t = [$p[0] + $p[2], $p[1] + $p[3]];
      if (!$blocked) $win = $w % 2;
      elseif ($t[0] != $t[1]) { $win = $t[0] < $t[1] ? 0 : 1; $w = ($p[$win] <= $p[$win + 2]) ? $win : $win + 2; }
      else $w = null;
      if ($win !== null) { $pts = $t[1 - $win]; $s['scores'][$win] += $pts; }
    } else {
      if ($blocked) { $c = array_keys($p, min($p)); $w = count($c) == 1 ? $c[0] : null; }
      if ($w !== null) { $pts = array_sum($p) - $p[$w]; $s['scores'][$w] += $pts; $win = $w; }
    }
    $s['last'] = ['winner' => $w, 'win' => $win, 'points' => $pts, 'blocked' => $blocked, 'hands' => $s['hands']];
    $s['rec'][count($s['rec']) - 1]['end'] = ['winner' => $w, 'win' => $win, 'points' => $pts, 'blocked' => $blocked, 'scores' => $s['scores']];
    if ($w !== null) $s['starter'] = $w;
    $mx = max($s['scores']);
    if ($mx >= $s['target']) { $s['status'] = 'game_over'; $s['gameWinner'] = array_search($mx, $s['scores']); }
    else $s['status'] = 'round_over';
  }

  // ---------- Bots (mode solo) ----------
  static function addBots(&$s, $n) {
    $names = ['Amine', 'Lila', 'Samir'];
    for ($i = 0; $i < $n; $i++) $s['players'][] = ['uid' => -1 - $i, 'name' => 'Bot ' . $names[$i], 'avatar' => '', 'bot' => true];
  }

  // Les bots jouent à la suite jusqu'au tour d'un humain (ou la fin de la manche).
  static function runBots(&$s) {
    for ($i = 0; $i < 300 && $s['status'] === 'playing' && !empty($s['players'][$s['turn']]['bot']); $i++) {
      $seat = $s['turn']; $m = self::legal($s, $seat);
      if ($m) { $mv = self::botPick($s, $seat, $m); self::play($s, $seat, $mv['a'], $mv['b'], $mv['side']); }
      elseif ($s['draw'] && $s['boneyard']) self::draw($s, $seat);
      else self::pass($s, $seat);
    }
  }

  // Préfère se débarrasser des gros dominos et garder des bouts qu'il possède en main.
  static function botPick($s, $seat, $m) {
    $best = $m[0]; $bs = -1;
    foreach ($m as $mv) {
      $score = $mv['a'] + $mv['b'] + ($mv['a'] == $mv['b'] ? 3 : 0);
      if ($s['board']) {
        $e = $s['ends'][$mv['side'] === 'L' ? 0 : 1]; $o = $mv['a'] == $e ? $mv['b'] : $mv['a']; $cnt = 0;
        foreach ($s['hands'][$seat] as $x) {
          if ($x[0] == $mv['a'] && $x[1] == $mv['b']) continue;
          $cnt += ($x[0] == $o ? 1 : 0) + ($x[1] == $o ? 1 : 0);
        }
        $score += 2 * $cnt;
      }
      $score += mt_rand(0, 10) / 10;
      if ($score > $bs) { $bs = $score; $best = $mv; }
    }
    return $best;
  }

  // Chat rapide : seuls des messages prédéfinis (indices 0 à 11), 1 message / 2 s par joueur.
  static function chat(&$s, $seat, $k) {
    if ($seat < 0) throw new Exception('Tu ne joues pas dans cette salle');
    $k = (int)$k; if ($k < 0 || $k > 11) throw new Exception('Message invalide');
    $now = time();
    foreach (array_reverse($s['chat'] ?? []) as $m) { if ($m['seat'] === $seat) { if ($now - $m['t'] < 2) throw new Exception('Trop vite, attends un instant'); break; } }
    $s['chatn'] = ($s['chatn'] ?? 0) + 1;
    $s['chat'][] = ['id' => $s['chatn'], 'seat' => $seat, 'k' => $k, 't' => $now];
    $s['chat'] = array_slice($s['chat'], -30);
  }

  // Première pièce posée de la manche en cours (point de départ de la chenille) ; null au salon ou avant le 1er coup.
  static function seed($s) {
    $rec = $s['rec'] ?? []; if (!$rec) return null;
    $e = end($rec)['ev'][0] ?? null;
    return ($e && $e[0] === 'p') ? [$e[2], $e[3]] : null;
  }

  static function view($s, $seat) {
    $v = ['mode' => $s['mode'], 'max' => $s['max'], 'draw' => $s['draw'], 'target' => $s['target'],
      'status' => $s['status'], 'players' => $s['players'], 'scores' => $s['scores'], 'round' => $s['round'],
      'turn' => $s['turn'], 'board' => $s['board'], 'ends' => $s['ends'], 'boneyard' => count($s['boneyard']),
      'counts' => array_map('count', $s['hands']), 'last' => $s['last'], 'log' => array_slice($s['log'], -6),
      'me' => $seat, 'gameWinner' => $s['gameWinner'] ?? null, 'hand' => [], 'legal' => [], 'chat' => array_slice($s['chat'] ?? [], -15), 'hid' => $s['hid'] ?? null, 'seed' => self::seed($s), 'champ' => $s['champ'] ?? null, 'published' => $s['published'] ?? null];
    if ($s['status'] === 'playing' && $seat >= 0) {
      $v['hand'] = $s['hands'][$seat];
      if ($s['turn'] === $seat) {
        $v['legal'] = self::legal($s, $seat);
        $v['canDraw'] = !$v['legal'] && $s['draw'] && $s['boneyard'];
        $v['canPass'] = !$v['legal'] && !$v['canDraw'];
      }
    }
    if ($s['status'] !== 'playing' && $seat >= 0 && $s['hands']) $v['hand'] = $s['hands'][$seat];
    return $v;
  }
}
