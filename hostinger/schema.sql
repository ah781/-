-- SUNTREE. Import into an empty MariaDB 10.6+ database.
SET NAMES utf8mb4;
SET time_zone = '+00:00';
SET SESSION sql_mode='STRICT_ALL_TABLES,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION';

CREATE TABLE users (
  id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin primary key default (UUID()),
  email varchar(320),
  email_confirmed_at DATETIME(6),
  unique(email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE profiles (
  id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin primary key,
  full_name LONGTEXT not null default '',
  email LONGTEXT not null default '',
  created_at DATETIME(6) not null default CURRENT_TIMESTAMP(6),
  phone LONGTEXT not null default '',
  city LONGTEXT not null default '',
  address LONGTEXT not null default '',
  lat double precision,
  lng double precision,
  updated_at DATETIME(6) not null default CURRENT_TIMESTAMP(6),
  FOREIGN KEY (id) REFERENCES users(id) on delete cascade
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE user_roles (
  id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin primary key default (UUID()),
  user_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin not null,
  role ENUM('admin','staff') not null,
  FOREIGN KEY (user_id) REFERENCES users(id) on delete cascade,
  unique(user_id, role)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE staff_permissions (
  id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin primary key default (UUID()),
  user_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin not null,
  permission VARCHAR(191) not null,
  unique(user_id, permission),
  FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE categories (
  id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin primary key default (UUID()),
  name LONGTEXT not null,
  english_name LONGTEXT not null default '',
  parent_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin,
  sort_order int not null default 1,
  image_url LONGTEXT not null default '',
  icon LONGTEXT not null default 'layers',
  visible boolean not null default true,
  featured boolean not null default false,
  description LONGTEXT not null default '',
  created_at DATETIME(6) not null default CURRENT_TIMESTAMP(6),
  FOREIGN KEY (parent_id) REFERENCES categories(id) ON DELETE RESTRICT,
  key(parent_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE products (
  id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin primary key default (UUID()),
  name LONGTEXT not null,
  sku VARCHAR(191) not null unique,
  category_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin,
  subcategory LONGTEXT not null default '',
  brand LONGTEXT not null default 'SUNTREE',
  model LONGTEXT not null default '',
  price numeric(12,2) not null check (price >= 0),
  original_price numeric(12,2) not null default 0,
  cost_price numeric(12,2) not null default 0,
  stock int not null default 0 check (stock >= 0),
  min_stock int not null default 5,
  active boolean not null default true,
  images JSON NOT NULL DEFAULT '[]',
  description LONGTEXT not null default '',
  specs JSON not null default '[]',
  warranty LONGTEXT not null default '',
  warranty_details LONGTEXT not null default '',
  featured boolean not null default false,
  is_new boolean not null default false,
  special boolean not null default false,
  seo_title LONGTEXT not null default '',
  seo_description LONGTEXT not null default '',
  created_at DATETIME(6) not null default CURRENT_TIMESTAMP(6),
  updated_at DATETIME(6) not null default CURRENT_TIMESTAMP(6),
  FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE RESTRICT,
  check(original_price>=0 and cost_price>=0 and min_stock>=0 and char_length(trim(sku))>0 and char_length(trim(name))>0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE banners (
  id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin primary key default (UUID()),
  title LONGTEXT not null,
  subtitle LONGTEXT not null default '',
  button_text LONGTEXT not null default '',
  link LONGTEXT not null default '',
  position LONGTEXT not null default 'الرئيسية',
  size LONGTEXT not null default 'كبير',
  sort_order int not null default 1,
  active boolean not null default true,
  home boolean not null default true,
  start_date date,
  end_date date,
  image_url LONGTEXT not null default '',
  style LONGTEXT not null default 'default',
  created_at DATETIME(6) not null default CURRENT_TIMESTAMP(6),
  check(start_date is null or end_date is null or start_date<=end_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE bank_accounts (
  id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin primary key default (UUID()),
  bank_name LONGTEXT not null,
  beneficiary LONGTEXT not null,
  account_number LONGTEXT not null,
  iban LONGTEXT not null default '',
  visible boolean not null default true,
  sort_order int not null default 1,
  created_at DATETIME(6) not null default CURRENT_TIMESTAMP(6),
  account_name LONGTEXT not null default '',
  account_type LONGTEXT not null default 'حساب جاري',
  currency varchar(12) not null default 'YER',
  logo LONGTEXT not null default ''
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE store_settings (
  id int primary key default 1 check (id = 1),
  store_name LONGTEXT not null default 'سنتري SUNTREE',
  logo_url LONGTEXT not null default '',
  phone LONGTEXT not null default '',
  whatsapp LONGTEXT not null default '',
  address LONGTEXT not null default '',
  email LONGTEXT not null default '',
  currency LONGTEXT not null default 'ريال',
  accept_orders boolean not null default true,
  low_stock_alerts boolean not null default true,
  updated_at DATETIME(6) not null default CURRENT_TIMESTAMP(6)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE orders (
  id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin primary key default (UUID()),
  order_number bigint AUTO_INCREMENT UNIQUE,
  customer_name LONGTEXT not null,
  phone LONGTEXT not null check (CHAR_LENGTH(phone)=9 AND phone REGEXP '^7[0-9]{8}$'),
  city LONGTEXT not null default '',
  address LONGTEXT not null default '',
  notes LONGTEXT not null default '',
  status VARCHAR(191) not null default 'pending' check (status in ('pending','preparing','shipping','completed','cancelled')),
  total numeric(12,2) not null default 0,
  bank_account_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin,
  transfer_reference LONGTEXT not null default '',
  receipt_path LONGTEXT not null default '',
  receipt_status VARCHAR(191) not null default 'none' check (receipt_status in ('none','pending','approved','rejected')),
  rejection_reason LONGTEXT not null default '',
  created_at DATETIME(6) not null default CURRENT_TIMESTAMP(6),
  user_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin,
  request_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin,
  currency varchar(12),
  FOREIGN KEY (bank_account_id) REFERENCES bank_accounts(id) ON DELETE RESTRICT,
  FOREIGN KEY (user_id) REFERENCES users(id) on delete set null,
  unique(user_id,request_id),
  key(created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin AUTO_INCREMENT=1001;

CREATE TABLE order_items (
  id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin primary key default (UUID()),
  order_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin not null,
  product_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin,
  name LONGTEXT not null,
  sku VARCHAR(191) not null default '',
  qty int not null check (qty > 0),
  unit_price numeric(12,2) not null,
  cost_price numeric(12,2) not null default 0,
  image LONGTEXT not null default '',
  FOREIGN KEY (order_id) REFERENCES orders(id) on delete cascade,
  FOREIGN KEY (product_id) REFERENCES products(id) on delete set null
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE stock_movements (
  id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin primary key default (UUID()),
  product_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin not null,
  type VARCHAR(191) not null check (type in ('in','out','adjust')),
  delta int not null,
  note LONGTEXT not null default '',
  created_by CHAR(36) CHARACTER SET ascii COLLATE ascii_bin,
  created_at DATETIME(6) not null default CURRENT_TIMESTAMP(6),
  FOREIGN KEY (product_id) REFERENCES products(id) on delete cascade,
  check((type='in' and delta>0) or (type='out' and delta<0) or (type='adjust' and delta>=0))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE cart_items (
  user_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  product_id VARCHAR(191) NOT NULL,
  variant_label VARCHAR(191) NOT NULL DEFAULT '',
  quantity integer NOT NULL CHECK (quantity > 0),
  created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE,
  PRIMARY KEY (user_id, product_id, variant_label)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE favorites (
  user_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  product_id VARCHAR(191) NOT NULL,
  created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE,
  PRIMARY KEY (user_id, product_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE delivery_addresses (
  id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY DEFAULT (UUID()),
  user_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  name LONGTEXT NOT NULL,
  address LONGTEXT NOT NULL DEFAULT '',
  city LONGTEXT NOT NULL DEFAULT '',
  phone LONGTEXT NOT NULL DEFAULT '',
  lat double precision NOT NULL,
  lng double precision NOT NULL,
  is_default boolean NOT NULL DEFAULT false,
  created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE checkout_requests (
  user_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin not null,
  request_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin not null,
  payload JSON not null,
  order_number bigint not null,
  FOREIGN KEY (user_id) REFERENCES users(id) on delete cascade,
  FOREIGN KEY (order_number) REFERENCES orders(order_number),
  primary key(user_id,request_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE activity (
  id bigint auto_increment primary key,
  occurred_at DATETIME(6) not null default CURRENT_TIMESTAMP(6),
  actor CHAR(36) CHARACTER SET ascii COLLATE ascii_bin,
  entity varchar(80) not null,
  record_id LONGTEXT not null,
  operation varchar(12) not null,
  previous_status LONGTEXT,
  next_status LONGTEXT,
  previous_receipt LONGTEXT,
  next_receipt LONGTEXT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE SQL SECURITY INVOKER VIEW public_products AS SELECT id,name,sku,category_id,subcategory,brand,model,price,original_price,stock,images,description,specs,warranty,warranty_details,featured,is_new,special,seo_title,seo_description,created_at,updated_at FROM products WHERE active=1;

ALTER TABLE users ADD password_hash VARCHAR(256), ADD google_subject VARCHAR(255) UNIQUE;
CREATE TABLE sessions (
 token_hash BINARY(32) PRIMARY KEY, user_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
 expires_at DATETIME NOT NULL, FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE,
 INDEX(expires_at)
) ENGINE=InnoDB;
CREATE TABLE login_attempts (
 fingerprint BINARY(32) PRIMARY KEY, hits INT UNSIGNED NOT NULL, started DATETIME NOT NULL
) ENGINE=InnoDB;
CREATE TABLE receipt_files (
 path VARCHAR(150) CHARACTER SET ascii PRIMARY KEY, user_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
 mime VARCHAR(24) NOT NULL, bytes MEDIUMBLOB NOT NULL, created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;
INSERT INTO store_settings(id,currency,accept_orders) VALUES (1,'YER',0);
CREATE TABLE account_tokens (
 token_hash BINARY(32) PRIMARY KEY, user_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
 purpose ENUM('verify','reset') NOT NULL, expires_at DATETIME NOT NULL,
 FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE, INDEX(expires_at)
) ENGINE=InnoDB;

CREATE TABLE public_media (
 digest CHAR(64) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
 mime VARCHAR(24) NOT NULL, bytes MEDIUMBLOB NOT NULL,
 created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;
