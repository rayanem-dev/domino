CREATE TABLE group_invites (
  id INT AUTO_INCREMENT PRIMARY KEY,
  group_id INT NOT NULL,
  email VARCHAR(190) NOT NULL,
  invited_by INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX (invited_by, created_at),
  INDEX (group_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
