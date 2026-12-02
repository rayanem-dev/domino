CREATE TABLE game_history (
  id INT AUTO_INCREMENT PRIMARY KEY,
  room_code VARCHAR(8) NOT NULL UNIQUE,
  mode VARCHAR(5) NOT NULL,
  draw TINYINT NOT NULL DEFAULT 0,
  target INT NOT NULL,
  solo TINYINT NOT NULL DEFAULT 0,
  champ_id INT NULL,
  players TEXT NOT NULL,          -- JSON [{uid,name,bot}]
  scores TEXT NOT NULL,           -- JSON scores finaux
  winner INT NULL,
  rounds INT NOT NULL,
  data MEDIUMTEXT NOT NULL,       -- JSON : manches (mains distribuées + liste des coups)
  ended_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE game_history_players (
  history_id INT NOT NULL,
  user_id INT NOT NULL,
  PRIMARY KEY (history_id, user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
