-- Add missing columns to align with backend expectations
-- Run after 01-schema.sql

SET NAMES utf8mb4;
SET time_zone = '+00:00';

-- Add track_inventory to products
ALTER TABLE products
  ADD COLUMN track_inventory BOOLEAN NOT NULL DEFAULT TRUE AFTER min_stock,
  ADD INDEX idx_products_track_inventory (track_inventory);

-- Add missing columns to categories
ALTER TABLE categories
  ADD COLUMN banner_url LONGTEXT NOT NULL DEFAULT '' AFTER image_url,
  ADD COLUMN card_color LONGTEXT NOT NULL DEFAULT '' AFTER banner_url,
  ADD COLUMN show_on_home BOOLEAN NOT NULL DEFAULT TRUE AFTER card_color,
  ADD COLUMN image_scale DOUBLE NOT NULL DEFAULT 0.8 AFTER show_on_home,
  ADD COLUMN home_image_scale DOUBLE NULL DEFAULT NULL AFTER image_scale,
  ADD COLUMN image_x DOUBLE NOT NULL DEFAULT 50 AFTER home_image_scale,
  ADD COLUMN image_y DOUBLE NOT NULL DEFAULT 50 AFTER image_x;

-- Add missing columns to bank_accounts (already exist in schema, verify)
-- account_name, account_type, currency, logo - already exist

-- Add missing columns to store_settings (already exist in schema, verify)
-- store_name, logo_url, phone, whatsapp, address, email, currency, accept_orders, low_stock_alerts - already exist

-- Ensure public_products view includes track_inventory
DROP VIEW IF EXISTS public_products;
CREATE SQL SECURITY INVOKER VIEW public_products AS
SELECT id, name, sku, category_id, subcategory, brand, model, price, original_price, cost_price,
       stock, min_stock, track_inventory, active, images, description, specs,
       warranty, warranty_details, featured, is_new, special,
       seo_title, seo_description, created_at, updated_at
FROM products WHERE active=1;

-- Add product_create_requests table for idempotent product creation
CREATE TABLE IF NOT EXISTS product_create_requests (
  user_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  request_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  payload_hash BINARY(32) NOT NULL,
  product_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (user_id, request_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

-- Add receipt_reviews table
CREATE TABLE IF NOT EXISTS receipt_reviews (
  id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY DEFAULT (UUID()),
  order_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  receipt_path VARCHAR(150) CHARACTER SET ascii NOT NULL,
  status ENUM('pending','approved','rejected') NOT NULL DEFAULT 'pending',
  reason LONGTEXT NOT NULL DEFAULT '',
  submitted_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  reviewed_at DATETIME(6),
  reviewed_by CHAR(36) CHARACTER SET ascii COLLATE ascii_bin,
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  FOREIGN KEY (reviewed_by) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_receipt_reviews_order (order_id),
  INDEX idx_receipt_reviews_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

-- Add customer_cart_merges table
CREATE TABLE IF NOT EXISTS customer_cart_merges (
  user_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  request_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (user_id, request_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

-- Add backups table
CREATE TABLE IF NOT EXISTS backups (
  id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY DEFAULT (UUID()),
  filename VARCHAR(255) NOT NULL,
  kind ENUM('full','schema','data') NOT NULL,
  bytes BIGINT UNSIGNED NOT NULL,
  created_by CHAR(36) CHARACTER SET ascii COLLATE ascii_bin,
  created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

-- Update store_settings to ensure accept_orders default
UPDATE store_settings SET accept_orders = TRUE WHERE id = 1;