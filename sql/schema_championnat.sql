CREATE TABLE dgroups (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  code VARCHAR(8) NOT NULL UNIQUE,
  public_token VARCHAR(32) NOT NULL UNIQUE,
  owner_id INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE group_members (
  id INT AUTO_INCREMENT PRIMARY KEY,
  group_id INT NOT NULL,
  user_id INT NULL,                       -- NULL = joueur invité (sans compte)
  name VARCHAR(120) NOT NULL,
  role VARCHAR(10) NOT NULL DEFAULT 'member',
  UNIQUE KEY uq_gm (group_id, user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE championships (
  id INT AUTO_INCREMENT PRIMARY KEY,
  group_id INT NOT NULL,
  name VARCHAR(120) NOT NULL,
  target INT NOT NULL DEFAULT 100,
  status VARCHAR(10) NOT NULL DEFAULT 'open',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE matches (
  id INT AUTO_INCREMENT PRIMARY KEY,
  championship_id INT NOT NULL,
  group_id INT NOT NULL,
  played_at DATE NOT NULL,
  a1 INT NOT NULL, a2 INT NOT NULL, b1 INT NOT NULL, b2 INT NOT NULL,   -- ids group_members
  score_a INT NOT NULL, score_b INT NOT NULL,
  source VARCHAR(10) NOT NULL DEFAULT 'manual',                          -- manual | site
  room_code VARCHAR(8) NULL UNIQUE,
  KEY k_champ (championship_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
