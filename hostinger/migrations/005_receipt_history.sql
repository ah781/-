CREATE TABLE receipt_reviews (
 id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
 order_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
 receipt_path VARCHAR(150) CHARACTER SET ascii NOT NULL,
 status ENUM('pending','approved','rejected') NOT NULL,
 reason TEXT NOT NULL DEFAULT '',
 submitted_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
 reviewed_at DATETIME(6) NULL,
 reviewed_by CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NULL,
 FOREIGN KEY(order_id) REFERENCES orders(id) ON DELETE CASCADE,
 FOREIGN KEY(reviewed_by) REFERENCES users(id) ON DELETE SET NULL,
 UNIQUE KEY(receipt_path),
 KEY(order_id,submitted_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT INTO receipt_reviews(id,order_id,receipt_path,status,reason,submitted_at)
 SELECT UUID(),id,receipt_path,receipt_status,rejection_reason,created_at FROM orders
 WHERE receipt_path<>'' AND receipt_status IN ('pending','approved','rejected');
