-- Migration: 002_generalize_items.sql
-- Goal: Generalize Medicines into Items table, create dynamic attributes & variant columns,
--       and provide transparent backward-compatible medicines view with INSTEAD OF triggers.

BEGIN;

-- 1. Create generalized items table
CREATE TABLE IF NOT EXISTS items (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  nepali_name TEXT,
  price NUMERIC(10, 2) NOT NULL DEFAULT 0,
  stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
  manufacturer TEXT,
  batch TEXT,
  category TEXT DEFAULT 'General',
  expiry_date DATE,
  item_code TEXT UNIQUE,
  unit TEXT DEFAULT 'piece',
  cost_price NUMERIC(10, 2) DEFAULT 0,
  last_purchase_date TIMESTAMP WITHOUT TIME ZONE,
  min_stock_level INTEGER DEFAULT 0,
  max_stock_level INTEGER DEFAULT 0,
  location TEXT,
  is_serialized BOOLEAN DEFAULT false,
  tax_category_id TEXT,
  generic_name TEXT,
  brand TEXT,
  requires_prescription BOOLEAN DEFAULT false,
  is_controlled BOOLEAN DEFAULT false,
  mrp NUMERIC(10, 2),
  wholesale_price NUMERIC(10, 2),
  parent_item_id TEXT REFERENCES items(id) ON DELETE CASCADE,
  variant_attributes JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 2. Create dynamic attribute definitions
CREATE TABLE IF NOT EXISTS item_attribute_definitions (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  code TEXT NOT NULL UNIQUE,
  data_type TEXT NOT NULL, -- 'text', 'number', 'select', 'boolean', 'date'
  options JSONB DEFAULT '[]'::jsonb,
  is_required BOOLEAN DEFAULT false,
  category TEXT,
  created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 3. Create dynamic attribute values
CREATE TABLE IF NOT EXISTS item_attribute_values (
  id TEXT PRIMARY KEY,
  item_id TEXT NOT NULL REFERENCES items(id) ON DELETE CASCADE,
  attribute_id TEXT NOT NULL REFERENCES item_attribute_definitions(id) ON DELETE CASCADE,
  value TEXT NOT NULL,
  created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (item_id, attribute_id)
);

-- 4. Create category settings for feature toggles
CREATE TABLE IF NOT EXISTS category_settings (
  category_name TEXT PRIMARY KEY,
  track_batch_expiry BOOLEAN DEFAULT true,
  track_serial_number BOOLEAN DEFAULT false,
  has_variants BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 5. Migrate all existing rows from medicines into items (preserving IDs)
INSERT INTO items (
  id, name, nepali_name, price, stock, manufacturer, batch, category,
  expiry_date, item_code, unit, cost_price, last_purchase_date,
  min_stock_level, max_stock_level, location, is_serialized,
  tax_category_id, generic_name, brand, requires_prescription,
  is_controlled, mrp, wholesale_price
)
SELECT
  id, name, nepali_name, price, stock, manufacturer, batch, category,
  expiry_date, item_code, unit, cost_price, last_purchase_date,
  min_stock_level, max_stock_level, location, is_serialized,
  tax_category_id, generic_name, brand, requires_prescription,
  is_controlled, mrp, wholesale_price
FROM medicines
ON CONFLICT (id) DO NOTHING;

-- 6. Replace medicines table with backward-compatible view
DROP TABLE medicines;

CREATE VIEW medicines AS
SELECT
  id,
  name,
  nepali_name,
  price,
  stock,
  manufacturer,
  batch,
  category,
  expiry_date,
  item_code,
  unit,
  cost_price,
  last_purchase_date,
  min_stock_level,
  max_stock_level,
  location,
  is_serialized,
  tax_category_id,
  generic_name,
  brand,
  requires_prescription,
  is_controlled,
  mrp,
  wholesale_price
FROM items;

-- 7. INSTEAD OF INSERT Trigger on medicines view
CREATE OR REPLACE FUNCTION medicines_view_insert_trg()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.id IS NULL THEN
    NEW.id := 'item-' || floor(extract(epoch from clock_timestamp()) * 1000)::text;
  END IF;

  INSERT INTO items (
    id, name, nepali_name, price, stock, manufacturer, batch, category,
    expiry_date, item_code, unit, cost_price, last_purchase_date,
    min_stock_level, max_stock_level, location, is_serialized,
    tax_category_id, generic_name, brand, requires_prescription,
    is_controlled, mrp, wholesale_price, updated_at
  )
  VALUES (
    NEW.id,
    NEW.name,
    NEW.nepali_name,
    COALESCE(NEW.price, 0),
    COALESCE(NEW.stock, 0),
    NEW.manufacturer,
    NEW.batch,
    COALESCE(NEW.category, 'General'),
    NEW.expiry_date,
    NEW.item_code,
    COALESCE(NEW.unit, 'piece'),
    COALESCE(NEW.cost_price, 0),
    NEW.last_purchase_date,
    COALESCE(NEW.min_stock_level, 0),
    COALESCE(NEW.max_stock_level, 0),
    NEW.location,
    COALESCE(NEW.is_serialized, false),
    NEW.tax_category_id,
    NEW.generic_name,
    NEW.brand,
    COALESCE(NEW.requires_prescription, false),
    COALESCE(NEW.is_controlled, false),
    NEW.mrp,
    NEW.wholesale_price,
    CURRENT_TIMESTAMP
  );

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER medicines_insert_trigger
INSTEAD OF INSERT ON medicines
FOR EACH ROW EXECUTE FUNCTION medicines_view_insert_trg();

-- 8. INSTEAD OF UPDATE Trigger on medicines view
CREATE OR REPLACE FUNCTION medicines_view_update_trg()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE items
  SET
    name = NEW.name,
    nepali_name = NEW.nepali_name,
    price = COALESCE(NEW.price, price),
    stock = COALESCE(NEW.stock, stock),
    manufacturer = NEW.manufacturer,
    batch = NEW.batch,
    category = COALESCE(NEW.category, category),
    expiry_date = NEW.expiry_date,
    item_code = NEW.item_code,
    unit = COALESCE(NEW.unit, unit),
    cost_price = COALESCE(NEW.cost_price, cost_price),
    last_purchase_date = NEW.last_purchase_date,
    min_stock_level = COALESCE(NEW.min_stock_level, min_stock_level),
    max_stock_level = COALESCE(NEW.max_stock_level, max_stock_level),
    location = NEW.location,
    is_serialized = COALESCE(NEW.is_serialized, is_serialized),
    tax_category_id = NEW.tax_category_id,
    generic_name = NEW.generic_name,
    brand = NEW.brand,
    requires_prescription = COALESCE(NEW.requires_prescription, requires_prescription),
    is_controlled = COALESCE(NEW.is_controlled, is_controlled),
    mrp = NEW.mrp,
    wholesale_price = NEW.wholesale_price,
    updated_at = CURRENT_TIMESTAMP
  WHERE id = OLD.id;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER medicines_update_trigger
INSTEAD OF UPDATE ON medicines
FOR EACH ROW EXECUTE FUNCTION medicines_view_update_trg();

-- 9. INSTEAD OF DELETE Trigger on medicines view
CREATE OR REPLACE FUNCTION medicines_view_delete_trg()
RETURNS TRIGGER AS $$
BEGIN
  DELETE FROM items WHERE id = OLD.id;
  RETURN OLD;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER medicines_delete_trigger
INSTEAD OF DELETE ON medicines
FOR EACH ROW EXECUTE FUNCTION medicines_view_delete_trg();

-- 10. Populate default category settings for pharmacy categories
INSERT INTO category_settings (category_name, track_batch_expiry, track_serial_number, has_variants)
VALUES 
  ('General', false, false, false),
  ('Medicines', true, false, false),
  ('Ayurvedic', true, false, false),
  ('Hardware', false, true, false),
  ('Apparel', false, false, true),
  ('Electronics', false, true, false)
ON CONFLICT (category_name) DO NOTHING;

COMMIT;
