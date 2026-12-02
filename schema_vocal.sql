CREATE TABLE voice_peers (
  room_code VARCHAR(8) NOT NULL,
  user_id INT NOT NULL,
  last_seen TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (room_code, user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE voice_signals (
  id INT AUTO_INCREMENT PRIMARY KEY,
  room_code VARCHAR(8) NOT NULL,
  from_id INT NOT NULL,
  to_id INT NOT NULL,
  type VARCHAR(10) NOT NULL,
  payload MEDIUMTEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  KEY k_to (room_code, to_id, id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
