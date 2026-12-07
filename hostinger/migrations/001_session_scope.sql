ALTER TABLE sessions ADD COLUMN scope ENUM('customer','admin') NOT NULL DEFAULT 'customer';
