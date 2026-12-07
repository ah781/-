ALTER TABLE products ADD COLUMN track_inventory BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE order_items ADD COLUMN stock_deducted BOOLEAN NOT NULL DEFAULT TRUE;
CREATE OR REPLACE SQL SECURITY INVOKER VIEW public_products AS SELECT id,name,sku,category_id,subcategory,brand,model,price,original_price,stock,track_inventory,images,description,specs,warranty,warranty_details,featured,is_new,special,seo_title,seo_description,created_at,updated_at FROM products WHERE active=1;
