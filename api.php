<?php
/*
 * PASSATION : API du jeu de domino multijoueur (PHP + MySQL, polling toutes les 1,5 s).
 * Je continuerai ce projet avec Claude dans la session jawladev une fois mon abonnement réactivé.
 * Voir HANDOVER.md.
 */
require __DIR__ . '/config.php';
require __DIR__ . '/db.php';
require __DIR__ . '/DominoGame.php';
session_set_cookie_params(['lifetime' => 86400 * 30, 'path' => '/', 'secure' => !empty($_SERVER['HTTPS']), 'httponly' => true, 'samesite' => 'Lax']);
session_start();
header('Content-Type: application/json; charset=utf-8');

// Anti-CSRF : uniquement POST, corps JSON (pas de paramètres d'URL), même origine.
header('X-Content-Type-Options: nosniff');
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') { http_response_code(405); echo json_encode(['error' => 'Méthode non autorisée']); exit; }
if (stripos($_SERVER['CONTENT_TYPE'] ?? '', 'application/json') !== 0) { http_response_code(415); echo json_encode(['error' => 'JSON requis']); exit; }
$in = json_decode(file_get_contents('php://input'), true);
if (!is_array($in)) $in = [];
$act = $in['action'] ?? '';
$code = strtoupper(trim($in['code'] ?? ''));

set_exception_handler(function ($e) {
  error_log('domino: ' . $e);
  http_response_code(500); header('Content-Type: application/json; charset=utf-8');
  echo json_encode(['error' => 'Erreur serveur, réessaie dans un instant']); exit;
});
function out($d, $c = 200) { http_response_code($c); echo json_encode($d); exit; }
function fail($m, $c = 400) { out(['error' => $m], $c); }
function me() {
  if (empty($_SESSION['uid'])) return null;
  $s = db()->prepare('SELECT id,name,avatar,provider FROM users WHERE id=?'); $s->execute([$_SESSION['uid']]);
  $u = $s->fetch(); if (!$u) return null;
  $u['guest'] = $u['provider'] === 'guest'; unset($u['provider']); return $u;   // invité de la démo : parties contre des bots uniquement
}
function needUser() { $u = me(); if (!$u) fail('Non connecté', 401); return $u; }
// Fonctions réservées aux comptes Google (salles en ligne, groupes, championnats, vocal).
function needAccount() { $u = needUser(); if (!empty($u['guest'])) fail('Réservé aux comptes Google : connecte-toi pour utiliser cette fonction', 403); return $u; }

// Réutilisable pour Facebook & co : vérifier le jeton côté serveur, puis appeler loginUser().
function loginUser($prov, $uid, $name, $email, $avatar) {
  $p = db();
  $p->prepare('INSERT INTO users(provider,provider_uid,name,email,avatar) VALUES(?,?,?,?,?)
    ON DUPLICATE KEY UPDATE name=VALUES(name),email=VALUES(email),avatar=VALUES(avatar)')->execute([$prov, $uid, $name, $email, $avatar]);
  $s = $p->prepare('SELECT id FROM users WHERE provider=? AND provider_uid=?'); $s->execute([$prov, $uid]);
  session_regenerate_id(true);
  $_SESSION['uid'] = (int)$s->fetchColumn();
}

// Enregistre la partie terminée (mains + tous les coups) pour le replay.
function saveHistory($st, $code) {
  $pdo = db();
  $pl = array_map(fn($p) => ['uid' => $p['uid'], 'name' => $p['name'], 'bot' => !empty($p['bot'])], $st['players']);
  $pdo->prepare('INSERT IGNORE INTO game_history(room_code,mode,draw,target,solo,champ_id,players,scores,winner,rounds,data) VALUES(?,?,?,?,?,?,?,?,?,?,?)')
    ->execute([$code, $st['mode'], $st['draw'] ? 1 : 0, $st['target'], !empty($st['solo']) ? 1 : 0, $st['champ'] ?? null, json_encode($pl), json_encode($st['scores']), $st['gameWinner'] ?? null, count($st['rec']), json_encode($st['rec'])]);
  $q = $pdo->prepare('SELECT id FROM game_history WHERE room_code=?'); $q->execute([$code]); $id = (int)$q->fetchColumn();
  foreach ($st['players'] as $p) if ($p['uid'] > 0) $pdo->prepare('INSERT IGNORE INTO game_history_players(history_id,user_id) VALUES(?,?)')->execute([$id, $p['uid']]);
  return $id;
}

function mutate($code, $fn) {
  $pdo = db(); $pdo->beginTransaction();
  $s = $pdo->prepare('SELECT * FROM rooms WHERE code=? FOR UPDATE'); $s->execute([$code]); $r = $s->fetch();
  if (!$r) { $pdo->rollBack(); fail('Salle introuvable', 404); }
  $st = json_decode($r['state'], true);
  try { $fn($st, $r); } catch (Exception $e) { $pdo->rollBack(); fail($e->getMessage()); }
  if (($st['status'] ?? '') === 'game_over' && empty($st['saved'])) { $st['hid'] = saveHistory($st, $code); $st['saved'] = true; }
  $pdo->prepare('UPDATE rooms SET state=?,status=?,version=version+1 WHERE id=?')->execute([json_encode($st), $st['status'], $r['id']]);
  $pdo->commit();
}

// ---------- Championnats ----------
function member($gid, $uid) { $s = db()->prepare('SELECT * FROM group_members WHERE group_id=? AND user_id=?'); $s->execute([$gid, $uid]); return $s->fetch(); }
function needMember($gid) { $u = needAccount(); $m = member($gid, $u['id']); if (!$m) fail('Tu ne fais pas partie de ce groupe', 403); return $m; }
function needAdmin($gid) { $m = needMember($gid); if ($m['role'] !== 'admin') fail("Réservé à l'admin du groupe", 403); return $m; }
function rnd($n) { $c = ''; for ($k = 0; $k < $n; $k++) $c .= 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[random_int(0, 31)]; return $c; }
function champ($id) { $s = db()->prepare('SELECT * FROM championships WHERE id=?'); $s->execute([$id]); $c = $s->fetch(); if (!$c) fail('Championnat introuvable', 404); return $c; }
function ensureMember($gid, $u) {
  $m = member($gid, $u['id']); if ($m) return (int)$m['id'];
  db()->prepare('INSERT INTO group_members(group_id,user_id,name,role) VALUES(?,?,?,"member")')->execute([$gid, $u['id'], $u['name']]);
  return (int)db()->lastInsertId();
}
// Partie du site gagnée (équipes) -> enregistrée automatiquement dans le championnat
function recordMatch($st, $code) {
  $c = champ($st['champ']); $ids = [];
  foreach ($st['players'] as $p) $ids[] = ensureMember($c['group_id'], ['id' => $p['uid'], 'name' => $p['name']]);
  db()->prepare('INSERT IGNORE INTO matches(championship_id,group_id,played_at,a1,a2,b1,b2,score_a,score_b,source,room_code) VALUES(?,?,CURDATE(),?,?,?,?,?,?,"site",?)')
    ->execute([$c['id'], $c['group_id'], $ids[0], $ids[2], $ids[1], $ids[3], $st['scores'][0], $st['scores'][1], $code]);
}
// Victoire = 1 point, défaite = 0. Départage : % de victoires puis écart de points.
function buildStats($gid, $cid) {
  $pdo = db(); $nm = []; $P = []; $D = []; $res = [];
  foreach ($pdo->query('SELECT id,name FROM group_members WHERE group_id=' . (int)$gid) as $r) {
    $nm[$r['id']] = $r['name']; $P[$r['id']] = ['id' => (int)$r['id'], 'name' => $r['name'], 'j' => 0, 'v' => 0, 'pf' => 0, 'pa' => 0];
  }
  $q = $pdo->prepare('SELECT m.*,c.name champ FROM matches m JOIN championships c ON c.id=m.championship_id WHERE m.group_id=?' . ($cid ? ' AND m.championship_id=?' : '') . ' ORDER BY m.played_at,m.id');
  $q->execute($cid ? [$gid, $cid] : [$gid]); $ms = $q->fetchAll();
  foreach ($ms as $m) {
    $sa = (int)$m['score_a']; $sb = (int)$m['score_b']; $wa = $sa > $sb;
    foreach ([[[$m['a1'], $m['a2']], $sa, $sb, $wa], [[$m['b1'], $m['b2']], $sb, $sa, !$wa]] as [$pair, $f, $a, $w]) {
      foreach ($pair as $p) { $P[$p]['j']++; $P[$p]['v'] += $w ? 1 : 0; $P[$p]['pf'] += $f; $P[$p]['pa'] += $a; $res[$p][] = $w ? 'V' : 'D'; }
      sort($pair); $k = implode('-', $pair);
      $D[$k] ??= ['name' => ($nm[$pair[0]] ?? '?') . ' + ' . ($nm[$pair[1]] ?? '?'), 'j' => 0, 'v' => 0, 'pf' => 0, 'pa' => 0];
      $D[$k]['j']++; $D[$k]['v'] += $w ? 1 : 0; $D[$k]['pf'] += $f; $D[$k]['pa'] += $a;
    }
  }
  $fin = function ($x) { $x['d'] = $x['j'] - $x['v']; $x['pct'] = $x['j'] ? (int)round(100 * $x['v'] / $x['j']) : 0; $x['diff'] = $x['pf'] - $x['pa']; return $x; };
  $cmp = fn($a, $b) => [$b['v'], $b['pct'], $b['diff']] <=> [$a['v'], $a['pct'], $a['diff']];
  $P = array_map($fin, array_values($P)); $D = array_map($fin, array_values($D));
  foreach ($P as &$p) {
    $r = $res[$p['id']] ?? []; $n = 0; $last = end($r);
    for ($i = count($r) - 1; $i >= 0 && $r[$i] === $last; $i--) $n++;
    $p['streak'] = $r ? $last . $n : '-'; $p['form'] = implode('', array_slice($r, -5));
  } unset($p);
  usort($P, $cmp); usort($D, $cmp);
  $recent = [];
  foreach (array_slice(array_reverse($ms), 0, 30) as $m) $recent[] = ['id' => (int)$m['id'], 'date' => $m['played_at'], 'champ' => $m['champ'], 'source' => $m['source'],
    'a' => ($nm[$m['a1']] ?? '?') . ' + ' . ($nm[$m['a2']] ?? '?'), 'b' => ($nm[$m['b1']] ?? '?') . ' + ' . ($nm[$m['b2']] ?? '?'), 'sa' => (int)$m['score_a'], 'sb' => (int)$m['score_b']];
  return ['players' => $P, 'duos' => $D, 'recent' => $recent, 'total' => count($ms)];
}

switch ($act) {
  case 'config':
    $ice = [['urls' => ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302', 'stun:stun.cloudflare.com:3478']]];
    // TURN (relais) : une ou plusieurs adresses séparées par des virgules, ex. 'turn:turn.exemple.com:3478,turns:turn.exemple.com:443?transport=tcp'
    if (defined('TURN_URL') && TURN_URL) $ice[] = ['urls' => array_values(array_filter(array_map('trim', explode(',', TURN_URL)))), 'username' => TURN_USER, 'credential' => TURN_PASS];
    out(['google_client_id' => GOOGLE_CLIENT_ID, 'ice' => $ice]);
  case 'me': out(['user' => me()]);
  case 'logout': session_destroy(); out(['ok' => 1]);

  case 'auth_google':
    $ch = curl_init('https://oauth2.googleapis.com/tokeninfo?id_token=' . urlencode($in['credential'] ?? ''));
    curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => 1, CURLOPT_TIMEOUT => 10]);
    $r = json_decode(curl_exec($ch), true);
    if (!$r || ($r['aud'] ?? '') !== GOOGLE_CLIENT_ID || !in_array($r['iss'] ?? '', ['accounts.google.com', 'https://accounts.google.com'])) fail('Connexion Google refusée', 401);
    loginUser('google', $r['sub'], $r['name'] ?? 'Joueur', $r['email'] ?? null, $r['picture'] ?? null);
    out(['ok' => 1]);

  case 'auth_guest': // démo sans compte : un invité temporaire, uniquement des parties contre des bots, aucune donnée réelle
    $n = db()->query("SELECT COUNT(*) FROM users WHERE provider='guest' AND created_at > NOW() - INTERVAL 1 HOUR")->fetchColumn();
    if ($n >= 300) fail('Trop de démos en ce moment, réessaie dans un instant', 429);
    loginUser('guest', bin2hex(random_bytes(8)), 'Invité ' . random_int(1000, 9999), null, null);
    out(['ok' => 1]);

  case 'create':
    $u = needUser(); $pdo = db();
    if (!empty($u['guest']) && empty($in['solo'])) fail('Réservé aux comptes Google : connecte-toi pour utiliser cette fonction', 403);
    for ($i = 0; $i < 5; $i++) {
      $c = ''; for ($k = 0; $k < 5; $k++) $c .= 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[random_int(0, 31)];
      try {
        if (!empty($in['solo'])) $in['champ'] = 0;
        if (!empty($in['champ'])) {
          $ch = champ((int)$in['champ']); needMember($ch['group_id']);
          if ($ch['status'] !== 'open') fail('Ce championnat est clos');
          $in['mode'] = 'team'; $in['target'] = $ch['target'];
        }
        $st = DominoGame::newRoom($in, $u);
        if (!empty($ch)) $st['champ'] = (int)$ch['id'];
        $status = 'lobby';
        if (!empty($in['solo'])) { // partie contre des bots : démarre tout de suite
          $nb = $st['mode'] === 'team' ? 3 : max(1, min(3, (int)($in['bots'] ?? 1)));
          DominoGame::addBots($st, $nb); $st['solo'] = true;
          DominoGame::start($st); DominoGame::runBots($st); $status = $st['status'];
        }
        $pdo->prepare('INSERT INTO rooms(code,host_id,status,state) VALUES(?,?,?,?)')->execute([$c, $u['id'], $status, json_encode($st)]);
        $pdo->prepare('INSERT IGNORE INTO room_players(room_id,user_id) VALUES(?,?)')->execute([$pdo->lastInsertId(), $u['id']]);
        out(['code' => $c]);
      } catch (PDOException $e) {}
    }
    fail('Création impossible, réessaie');

  case 'mine':
    $u = needUser();
    $s = db()->prepare('SELECT r.code,r.status,r.updated_at FROM rooms r JOIN room_players p ON p.room_id=r.id WHERE p.user_id=? ORDER BY r.updated_at DESC LIMIT 8');
    $s->execute([$u['id']]); out(['rooms' => $s->fetchAll()]);

  case 'state':
    $u = needUser();
    $s = db()->prepare('SELECT state,version FROM rooms WHERE code=?'); $s->execute([$code]); $r = $s->fetch();
    if (!$r) out(['gone' => true]);   // salle clôturée par son créateur : réponse normale (pas d'erreur HTTP)
    if ((int)($in['v'] ?? 0) === (int)$r['version']) out(['unchanged' => true]);
    $st = json_decode($r['state'], true);
    $seat = DominoGame::seat($st, $u['id']);
    if ($seat < 0) { // partie privée : joueurs, ou membres du groupe du championnat lié
      $ok = false;
      if (!empty($st['champ'])) { $c = db()->prepare('SELECT group_id FROM championships WHERE id=?'); $c->execute([$st['champ']]); $gid = $c->fetchColumn(); $ok = $gid && member($gid, $u['id']); }
      if (!$ok) fail('Partie privée', 403);
    }
    out(['version' => (int)$r['version'], 'view' => DominoGame::view($st, $seat)]);

  case 'join':
    $u = needAccount();
    mutate($code, function (&$st, $r) use ($u) {
      DominoGame::join($st, $u);
      db()->prepare('INSERT IGNORE INTO room_players(room_id,user_id) VALUES(?,?)')->execute([$r['id'], $u['id']]);
    });
    out(['ok' => 1]);

  case 'start':
    $u = needUser();
    mutate($code, function (&$st, $r) use ($u) {
      if ($r['host_id'] != $u['id']) throw new Exception("Seul l'hôte peut lancer la partie");
      DominoGame::start($st);
      DominoGame::runBots($st);
    });
    out(['ok' => 1]);

  case 'play': case 'draw': case 'pass': case 'next':
    $u = needUser();
    mutate($code, function (&$st) use ($u, $act, $in) {
      $seat = DominoGame::seat($st, $u['id']);
      if ($seat < 0) throw new Exception("Tu ne joues pas dans cette salle");
      if ($act === 'play') {
        DominoGame::play($st, $seat, (int)$in['a'], (int)$in['b'], $in['side'] === 'L' ? 'L' : 'R');
      }
      elseif ($act === 'draw') DominoGame::draw($st, $seat);
      elseif ($act === 'pass') DominoGame::pass($st, $seat);
      else DominoGame::nextRound($st);
      DominoGame::runBots($st);
    });
    out(['ok' => 1]);

  // ---------- Groupes & championnats ----------
  case 'group_create':
    $u = needAccount(); $name = trim($in['name'] ?? ''); if ($name === '') fail('Donne un nom au groupe');
    $pdo = db();
    $pdo->prepare('INSERT INTO dgroups(name,code,public_token,owner_id) VALUES(?,?,?,?)')->execute([$name, rnd(6), bin2hex(random_bytes(8)), $u['id']]);
    $gid = $pdo->lastInsertId();
    $pdo->prepare('INSERT INTO group_members(group_id,user_id,name,role) VALUES(?,?,?,"admin")')->execute([$gid, $u['id'], $u['name']]);
    out(['id' => (int)$gid]);

  case 'group_join':
    $u = needAccount();
    $s = db()->prepare('SELECT id FROM dgroups WHERE code=?'); $s->execute([$code]); $gid = $s->fetchColumn();
    if (!$gid) fail('Groupe introuvable', 404);
    ensureMember($gid, $u); out(['id' => (int)$gid]);

  case 'groups_mine':
    $u = needUser(); if (!empty($u['guest'])) out(['groups' => []]);
    $s = db()->prepare('SELECT g.id,g.name,m.role FROM dgroups g JOIN group_members m ON m.group_id=g.id WHERE m.user_id=? ORDER BY g.name');
    $s->execute([$u['id']]); out(['groups' => $s->fetchAll()]);

  case 'my_champs':
    $u = needUser(); if (!empty($u['guest'])) out(['champs' => []]);
    $s = db()->prepare("SELECT c.id,c.name,g.name gname FROM championships c JOIN dgroups g ON g.id=c.group_id JOIN group_members m ON m.group_id=g.id WHERE m.user_id=? AND c.status='open'");
    $s->execute([$u['id']]); out(['champs' => $s->fetchAll()]);

  case 'group_view':
    $gid = (int)($in['id'] ?? 0); $m = needMember($gid); $pdo = db();
    $g = $pdo->prepare('SELECT id,name,code,public_token FROM dgroups WHERE id=?'); $g->execute([$gid]); $g = $g->fetch();
    if ($m['role'] !== 'admin') $g['public_token'] = null;
    $mem = $pdo->prepare('SELECT id,name,role,user_id IS NULL AS guest FROM group_members WHERE group_id=? ORDER BY name'); $mem->execute([$gid]);
    $ch = $pdo->prepare('SELECT id,name,target,status FROM championships WHERE group_id=? ORDER BY id DESC'); $ch->execute([$gid]);
    $o = $pdo->prepare('SELECT owner_id FROM dgroups WHERE id=?'); $o->execute([$gid]); $own = $o->fetchColumn();
    out(['is_owner' => $own === null || (int)$own === (int)$_SESSION['uid'], 'group' => $g, 'is_admin' => $m['role'] === 'admin', 'members' => $mem->fetchAll(), 'championships' => $ch->fetchAll()]);

  case 'member_add':
    $gid = (int)$in['id']; needAdmin($gid); $name = trim($in['name'] ?? ''); if ($name === '') fail('Nom manquant');
    db()->prepare('INSERT INTO group_members(group_id,user_id,name) VALUES(?,NULL,?)')->execute([$gid, $name]); out(['ok' => 1]);

  case 'champ_create':
    $gid = (int)$in['id']; needAdmin($gid); $name = trim($in['name'] ?? ''); if ($name === '') fail('Nom manquant');
    db()->prepare('INSERT INTO championships(group_id,name,target) VALUES(?,?,?)')->execute([$gid, $name, max(20, min(500, (int)($in['target'] ?? 100)))]);
    out(['id' => (int)db()->lastInsertId()]);

  case 'member_role': // un admin promeut un membre (avec compte) en admin, ou lui retire ce rôle
    $gid = (int)$in['id']; needAdmin($gid); $pdo = db();
    $mid = (int)($in['member'] ?? 0); $role = ($in['role'] ?? '') === 'admin' ? 'admin' : 'member';
    $q = $pdo->prepare('SELECT * FROM group_members WHERE id=? AND group_id=?'); $q->execute([$mid, $gid]); $m = $q->fetch();
    if (!$m) fail('Membre introuvable', 404);
    if ($m['user_id'] === null) fail('Un invité sans compte ne peut pas être admin');
    if ($role === 'member') {
      $n = $pdo->prepare("SELECT COUNT(*) FROM group_members WHERE group_id=? AND role='admin'"); $n->execute([$gid]);
      if ($m['role'] === 'admin' && $n->fetchColumn() <= 1) fail('Il faut au moins un admin');
    }
    $pdo->prepare('UPDATE group_members SET role=? WHERE id=?')->execute([$role, $mid]); out(['ok' => 1]);

  case 'group_delete': // réservé au créateur du journal : supprime groupe, saisons, parties et membres
    $gid = (int)$in['id']; $u = needAccount(); needAdmin($gid); $pdo = db();
    $o = $pdo->prepare('SELECT owner_id FROM dgroups WHERE id=?'); $o->execute([$gid]); $own = $o->fetchColumn();
    if ($own !== null && (int)$own !== (int)$u['id']) fail('Seul le créateur du journal peut le supprimer', 403);
    $pdo->beginTransaction();
    foreach (['matches', 'championships', 'group_members'] as $t) $pdo->prepare("DELETE FROM $t WHERE group_id=?")->execute([$gid]);
    $pdo->prepare('DELETE FROM dgroups WHERE id=?')->execute([$gid]);
    $pdo->commit(); out(['ok' => 1]);

  case 'group_invite_info': // lien d'invitation : le code du groupe suffit pour le rejoindre directement
    $gid = (int)$in['id']; needAdmin($gid);
    $q = db()->prepare('SELECT name,code FROM dgroups WHERE id=?'); $q->execute([$gid]); out($q->fetch());

  case 'group_code_reset': // régénère le code : l'ancien lien d'invitation ne marche plus
    $gid = (int)$in['id']; needAdmin($gid); $c = rnd(6);
    db()->prepare('UPDATE dgroups SET code=? WHERE id=?')->execute([$c, $gid]); out(['code' => $c]);

  case 'group_invite_email': // envoie le lien par e-mail (10 adresses max par envoi, 30 par jour et par admin)
    $gid = (int)$in['id']; $m = needAdmin($gid); $u = needAccount(); $pdo = db();
    $mails = array_values(array_unique(array_filter(array_map('trim', (array)($in['emails'] ?? [])), fn($e) => filter_var($e, FILTER_VALIDATE_EMAIL))));
    if (!$mails) fail('Adresse e-mail invalide');
    if (count($mails) > 10) fail('10 adresses maximum par envoi');
    $n = $pdo->prepare('SELECT COUNT(*) FROM group_invites WHERE invited_by=? AND created_at > NOW() - INTERVAL 1 DAY'); $n->execute([$u['id']]);
    if ($n->fetchColumn() + count($mails) > 30) fail("Limite d'invitations atteinte pour aujourd'hui", 429);
    $g = $pdo->prepare('SELECT name,code FROM dgroups WHERE id=?'); $g->execute([$gid]); $g = $g->fetch();
    $base = (!empty($_SERVER['HTTPS']) ? 'https://' : 'http://') . preg_replace('/[^A-Za-z0-9.\-:]/', '', $_SERVER['HTTP_HOST'] ?? 'localhost') . rtrim(dirname($_SERVER['SCRIPT_NAME']), '/');
    $link = $base . '/groupes.html?join=' . $g['code'];
    $host = preg_replace('/^www\./', '', preg_replace('/:\d+$/', '', $_SERVER['HTTP_HOST'] ?? 'localhost'));
    $name = preg_replace('/[\r\n]+/', ' ', $g['name']); $from = preg_replace('/[\r\n]+/', ' ', $u['name']);
    $subject = '=?UTF-8?B?' . base64_encode("Invitation : rejoins « $name » sur Domino") . '?=';
    $body = "Bonjour,\n\n$from t'invite à rejoindre « $name » sur Domino (الدومينو).\nClique sur ce lien : tu entres directement dans le groupe après t'être connecté :\n$link\n\n— — —\nHello,\n$from invites you to join “$name” on Domino.\nOpen this link, sign in, and you are in the group:\n$link\n";
    $headers = "From: Domino <noreply@$host>\r\nContent-Type: text/plain; charset=UTF-8\r\nMIME-Version: 1.0\r\nReply-To: noreply@$host";
    $sent = 0; $failed = [];
    foreach ($mails as $e) {
      if (@mail($e, $subject, $body, $headers)) { $sent++; $pdo->prepare('INSERT INTO group_invites(group_id,email,invited_by) VALUES(?,?,?)')->execute([$gid, $e, $u['id']]); }
      else $failed[] = $e;
    }
    out(['sent' => $sent, 'failed' => $failed, 'link' => $link]);

  case 'champ_delete': // réservé à l'admin du groupe (créateur du championnat) : supprime aussi ses parties
    $c = champ((int)$in['id']); needAdmin($c['group_id']); $pdo = db(); $pdo->beginTransaction();
    $pdo->prepare('DELETE FROM matches WHERE championship_id=?')->execute([$c['id']]);
    $pdo->prepare('DELETE FROM championships WHERE id=?')->execute([$c['id']]);
    $pdo->commit(); out(['ok' => 1]);

  case 'champ_toggle':
    $c = champ((int)$in['id']); needAdmin($c['group_id']);
    db()->prepare('UPDATE championships SET status=? WHERE id=?')->execute([$c['status'] === 'open' ? 'closed' : 'open', $c['id']]); out(['ok' => 1]);

  case 'match_add':
    $c = champ((int)$in['champ']); needAdmin($c['group_id']);
    if ($c['status'] !== 'open') fail('Ce championnat est clos');
    $ids = array_map('intval', [$in['a1'], $in['a2'], $in['b1'], $in['b2']]);
    if (count(array_unique($ids)) < 4) fail('Il faut 4 joueurs différents');
    $q = db()->prepare('SELECT COUNT(*) FROM group_members WHERE group_id=? AND id IN (' . implode(',', $ids) . ')'); $q->execute([$c['group_id']]);
    if ($q->fetchColumn() != 4) fail('Joueur inconnu dans ce groupe');
    $sa = (int)$in['score_a']; $sb = (int)$in['score_b'];
    if ($sa == $sb || max($sa, $sb) < $c['target']) fail("Le gagnant doit atteindre {$c['target']} points");
    $d = preg_match('/^\d{4}-\d{2}-\d{2}$/', $in['date'] ?? '') ? $in['date'] : date('Y-m-d');
    db()->prepare('INSERT INTO matches(championship_id,group_id,played_at,a1,a2,b1,b2,score_a,score_b) VALUES(?,?,?,?,?,?,?,?,?)')
      ->execute([$c['id'], $c['group_id'], $d, $ids[0], $ids[1], $ids[2], $ids[3], $sa, $sb]);
    out(['ok' => 1]);

  case 'match_delete':
    $s = db()->prepare('SELECT group_id FROM matches WHERE id=?'); $s->execute([(int)$in['id']]); $gid = $s->fetchColumn();
    if (!$gid) fail('Partie introuvable', 404); needAdmin($gid);
    db()->prepare('DELETE FROM matches WHERE id=?')->execute([(int)$in['id']]); out(['ok' => 1]);

  case 'stats':
    $gid = (int)$in['id']; needMember($gid); $cid = (int)($in['champ'] ?? 0);
    if ($cid && champ($cid)['group_id'] != $gid) fail('Championnat inconnu');
    out(buildStats($gid, $cid));

  case 'public_stats': // lecture seule pour les fans, sans connexion
    $s = db()->prepare('SELECT id,name FROM dgroups WHERE public_token=?'); $s->execute([$in['token'] ?? '']); $g = $s->fetch();
    if (!$g) fail('Lien invalide', 404);
    $cid = (int)($in['champ'] ?? 0);
    if ($cid && champ($cid)['group_id'] != $g['id']) fail('Championnat inconnu');
    $ch = db()->prepare('SELECT id,name,target,status FROM championships WHERE group_id=? ORDER BY id DESC'); $ch->execute([$g['id']]);
    out(['name' => $g['name'], 'championships' => $ch->fetchAll(), 'stats' => buildStats($g['id'], $cid)]);

  case 'history_list':
    $u = needUser();
    $q = db()->prepare('SELECT h.id,h.mode,h.draw,h.target,h.solo,h.players,h.scores,h.winner,h.rounds,h.ended_at FROM game_history h JOIN game_history_players p ON p.history_id=h.id WHERE p.user_id=? ORDER BY h.id DESC LIMIT 40');
    $q->execute([$u['id']]);
    out(['games' => array_map(function ($r) {
      $r['id'] = (int)$r['id']; $r['draw'] = (int)$r['draw']; $r['solo'] = (int)$r['solo']; $r['rounds'] = (int)$r['rounds'];
      $r['winner'] = $r['winner'] === null ? null : (int)$r['winner'];
      $r['players'] = json_decode($r['players'], true); $r['scores'] = json_decode($r['scores'], true); return $r;
    }, $q->fetchAll())]);

  case 'history_get': // réservé aux joueurs de la partie
    $u = needUser();
    $q = db()->prepare('SELECT h.* FROM game_history h JOIN game_history_players p ON p.history_id=h.id WHERE h.id=? AND p.user_id=?');
    $q->execute([(int)($in['id'] ?? 0), $u['id']]); $h = $q->fetch();
    if (!$h) fail('Partie introuvable', 404);
    out(['id' => (int)$h['id'], 'mode' => $h['mode'], 'draw' => (int)$h['draw'], 'target' => (int)$h['target'], 'solo' => (int)$h['solo'],
      'players' => json_decode($h['players'], true), 'scores' => json_decode($h['scores'], true),
      'winner' => $h['winner'] === null ? null : (int)$h['winner'], 'ended_at' => $h['ended_at'], 'rounds' => json_decode($h['data'], true)]);

  case 'publish': // le créateur choisit de publier (ou retirer) le résultat dans le championnat
    $u = needUser(); $yes = !empty($in['publish']);
    mutate($code, function (&$st, $r) use ($u, $yes, $code) {
      if ((int)$r['host_id'] !== (int)$u['id']) throw new Exception('Seul le créateur peut publier les résultats');
      if (($st['status'] ?? '') !== 'game_over' || empty($st['champ'])) throw new Exception('Rien à publier');
      if ($yes) { recordMatch($st, $code); }
      else db()->prepare('DELETE FROM matches WHERE room_code=?')->execute([$code]);
      $st['published'] = $yes;
    });
    out(['ok' => 1]);

  case 'close': // le créateur clôture la salle : la partie (même en cours) est supprimée pour tous
    $u = needUser(); $pdo = db(); $pdo->beginTransaction();
    $q = $pdo->prepare('SELECT id,host_id FROM rooms WHERE code=? FOR UPDATE'); $q->execute([$code]); $r = $q->fetch();
    if (!$r) { $pdo->rollBack(); fail('Salle introuvable', 404); }
    if ((int)$r['host_id'] !== (int)$u['id']) { $pdo->rollBack(); fail('Seul le créateur peut clôturer la salle', 403); }
    $pdo->prepare('DELETE FROM room_players WHERE room_id=?')->execute([$r['id']]);
    $pdo->prepare('DELETE FROM voice_peers WHERE room_code=?')->execute([$code]);
    $pdo->prepare('DELETE FROM voice_signals WHERE room_code=?')->execute([$code]);
    $pdo->prepare('DELETE FROM rooms WHERE id=?')->execute([$r['id']]);
    $pdo->commit(); out(['ok' => 1]);

  case 'chat':
    $u = needUser();
    mutate($code, function (&$st) use ($u, $in) { DominoGame::chat($st, DominoGame::seat($st, $u['id']), $in['k'] ?? -1); });
    out(['ok' => 1]);

  // ---------- Vocal (signalisation WebRTC) : réservé aux joueurs de la salle ----------
  case 'voice_join': case 'voice_poll': case 'voice_signal': case 'voice_leave':
    $u = needAccount(); $pdo = db(); $uid = (int)$u['id'];
    $q = $pdo->prepare('SELECT state FROM rooms WHERE code=?'); $q->execute([$code]); $r = $q->fetch();
    if (!$r) fail('Salle introuvable', 404);
    $st = json_decode($r['state'], true);
    if (DominoGame::seat($st, $uid) < 0) fail('Tu ne joues pas dans cette salle', 403);
    if ($act === 'voice_leave') { $pdo->prepare('DELETE FROM voice_peers WHERE room_code=? AND user_id=?')->execute([$code, $uid]); out(['ok' => 1]); }
    if ($act === 'voice_signal') {
      $to = (int)($in['to'] ?? 0); if (DominoGame::seat($st, $to) < 0) fail('Joueur inconnu dans ce groupe');
      $pdo->prepare('INSERT INTO voice_signals(room_code,from_id,to_id,type,payload) VALUES(?,?,?,?,?)')
        ->execute([$code, $uid, $to, substr((string)($in['type'] ?? ''), 0, 10), substr((string)($in['payload'] ?? ''), 0, 20000)]);
      out(['ok' => 1]);
    }
    $pdo->prepare('INSERT INTO voice_peers(room_code,user_id) VALUES(?,?) ON DUPLICATE KEY UPDATE last_seen=NOW()')->execute([$code, $uid]);
    $pdo->exec("DELETE FROM voice_signals WHERE created_at < NOW() - INTERVAL 2 MINUTE");
    if ($act === 'voice_join') {
      $m = $pdo->prepare('SELECT COALESCE(MAX(id),0) FROM voice_signals WHERE room_code=? AND to_id=?'); $m->execute([$code, $uid]); $max = (int)$m->fetchColumn();
      $pdo->prepare('DELETE FROM voice_signals WHERE room_code=? AND to_id=?')->execute([$code, $uid]);
      out(['me' => $uid, 'since' => $max]);
    }
    $pp = $pdo->prepare('SELECT user_id FROM voice_peers WHERE room_code=? AND last_seen > NOW() - INTERVAL 10 SECOND'); $pp->execute([$code]);
    $names = []; foreach ($st['players'] as $p) $names[$p['uid']] = $p['name'];
    $peers = array_map(fn($x) => ['uid' => (int)$x, 'name' => $names[$x] ?? '?'], $pp->fetchAll(PDO::FETCH_COLUMN));
    $sg = $pdo->prepare('SELECT id,from_id `from`,type,payload FROM voice_signals WHERE room_code=? AND to_id=? AND id>? ORDER BY id');
    $sg->execute([$code, $uid, (int)($in['since'] ?? 0)]); $sigs = $sg->fetchAll(); $since = (int)($in['since'] ?? 0);
    foreach ($sigs as &$x) { $x['from'] = (int)$x['from']; $since = max($since, (int)$x['id']); } unset($x);
    out(['peers' => $peers, 'signals' => $sigs, 'since' => $since]);

  default: fail('Action inconnue', 404);
}
