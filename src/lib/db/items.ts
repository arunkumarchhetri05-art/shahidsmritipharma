import { pool } from '../db';
import type { Item, ItemAttributeDefinition, ItemAttributeValue, CategorySetting } from '@/lib/types';
import { recordPriceChange } from './price-history';

// ============================================================================
// 1. CATEGORY SETTINGS & MARGIN CONFIGURATION
// ============================================================================

let schemaChecked = false;
export async function ensureCategorySettingsSchema() {
  if (schemaChecked) return;
  const client = await pool.connect();
  try {
    await client.query(`
      ALTER TABLE category_settings 
      ADD COLUMN IF NOT EXISTS default_margin_percent NUMERIC(5, 2) DEFAULT 20.00;
    `);

    // Seed vertical defaults if column was just added
    await client.query(`
      UPDATE category_settings 
      SET default_margin_percent = 16.00 
      WHERE LOWER(category_name) = 'medicines' AND (default_margin_percent IS NULL OR default_margin_percent = 20.00);

      UPDATE category_settings 
      SET default_margin_percent = 40.00 
      WHERE LOWER(category_name) = 'apparel' AND (default_margin_percent IS NULL OR default_margin_percent = 20.00);

      UPDATE category_settings 
      SET default_margin_percent = 25.00 
      WHERE LOWER(category_name) = 'hardware' AND (default_margin_percent IS NULL OR default_margin_percent = 20.00);
    `);
    schemaChecked = true;
  } finally {
    client.release();
  }
}

export async function getAllCategorySettings(): Promise<CategorySetting[]> {
  await ensureCategorySettingsSchema();
  const client = await pool.connect();
  try {
    const result = await client.query(`
      SELECT 
        category_name as "categoryName",
        track_batch_expiry as "trackBatchExpiry",
        track_serial_number as "trackSerialNumber",
        has_variants as "hasVariants",
        COALESCE(default_margin_percent, 20.00)::float as "defaultMarginPercent",
        created_at as "createdAt"
      FROM category_settings
      ORDER BY category_name ASC
    `);
    return result.rows;
  } finally {
    client.release();
  }
}

export async function getCategorySetting(categoryName: string): Promise<CategorySetting | null> {
  await ensureCategorySettingsSchema();
  const client = await pool.connect();
  try {
    const result = await client.query(`
      SELECT 
        category_name as "categoryName",
        track_batch_expiry as "trackBatchExpiry",
        track_serial_number as "trackSerialNumber",
        has_variants as "hasVariants",
        COALESCE(default_margin_percent, 20.00)::float as "defaultMarginPercent",
        created_at as "createdAt"
      FROM category_settings
      WHERE LOWER(category_name) = LOWER($1)
      LIMIT 1
    `, [categoryName]);

    return result.rows.length > 0 ? result.rows[0] : null;
  } finally {
    client.release();
  }
}

export async function upsertCategorySetting(setting: {
  categoryName: string;
  trackBatchExpiry?: boolean;
  trackSerialNumber?: boolean;
  hasVariants?: boolean;
  defaultMarginPercent?: number;
}): Promise<CategorySetting> {
  await ensureCategorySettingsSchema();
  const client = await pool.connect();
  try {
    const trackBatch = setting.trackBatchExpiry !== undefined ? setting.trackBatchExpiry : true;
    const trackSerial = setting.trackSerialNumber !== undefined ? setting.trackSerialNumber : false;
    const hasVariants = setting.hasVariants !== undefined ? setting.hasVariants : false;
    const margin = setting.defaultMarginPercent !== undefined ? Number(setting.defaultMarginPercent) : 20.00;

    const result = await client.query(`
      INSERT INTO category_settings (category_name, track_batch_expiry, track_serial_number, has_variants, default_margin_percent)
      VALUES ($1, $2, $3, $4, $5)
      ON CONFLICT (category_name) 
      DO UPDATE SET
        track_batch_expiry = EXCLUDED.track_batch_expiry,
        track_serial_number = EXCLUDED.track_serial_number,
        has_variants = EXCLUDED.has_variants,
        default_margin_percent = COALESCE(EXCLUDED.default_margin_percent, category_settings.default_margin_percent)
      RETURNING 
        category_name as "categoryName",
        track_batch_expiry as "trackBatchExpiry",
        track_serial_number as "trackSerialNumber",
        has_variants as "hasVariants",
        COALESCE(default_margin_percent, 20.00)::float as "defaultMarginPercent",
        created_at as "createdAt"
    `, [setting.categoryName, trackBatch, trackSerial, hasVariants, margin]);

    return result.rows[0];
  } finally {
    client.release();
  }
}

// ============================================================================
// 2. DYNAMIC ATTRIBUTE DEFINITIONS
// ============================================================================

export async function createAttributeDefinition(data: {
  id?: string;
  name: string;
  code: string;
  dataType: 'text' | 'number' | 'select' | 'boolean' | 'date';
  options?: string[];
  isRequired?: boolean;
  category?: string;
}): Promise<ItemAttributeDefinition> {
  const client = await pool.connect();
  try {
    const id = data.id || `attr-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const optionsJson = JSON.stringify(data.options || []);

    const result = await client.query(`
      INSERT INTO item_attribute_definitions (id, name, code, data_type, options, is_required, category)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      ON CONFLICT (code) DO UPDATE SET
        name = EXCLUDED.name,
        data_type = EXCLUDED.data_type,
        options = EXCLUDED.options,
        is_required = EXCLUDED.is_required,
        category = EXCLUDED.category
      RETURNING 
        id, name, code, 
        data_type as "dataType", 
        options, 
        is_required as "isRequired", 
        category, 
        created_at as "createdAt"
    `, [id, data.name, data.code, data.dataType, optionsJson, data.isRequired || false, data.category || null]);

    const row = result.rows[0];
    return {
      ...row,
      options: typeof row.options === 'string' ? JSON.parse(row.options) : row.options
    };
  } finally {
    client.release();
  }
}

export async function getAttributeDefinitions(category?: string): Promise<ItemAttributeDefinition[]> {
  const client = await pool.connect();
  try {
    let query = `
      SELECT 
        id, name, code, 
        data_type as "dataType", 
        options, 
        is_required as "isRequired", 
        category, 
        created_at as "createdAt"
      FROM item_attribute_definitions
    `;
    const params: any[] = [];

    if (category) {
      query += ` WHERE category IS NULL OR LOWER(category) = LOWER($1)`;
      params.push(category);
    }

    query += ` ORDER BY name ASC`;

    const result = await client.query(query, params);
    return result.rows.map(row => ({
      ...row,
      options: typeof row.options === 'string' ? JSON.parse(row.options) : row.options
    }));
  } finally {
    client.release();
  }
}

export async function deleteAttributeDefinition(idOrCode: string): Promise<boolean> {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `DELETE FROM item_attribute_definitions WHERE id = $1 OR code = $1`,
      [idOrCode]
    );
    return (result.rowCount ?? 0) > 0;
  } finally {
    client.release();
  }
}

// ============================================================================
// 3. DYNAMIC ATTRIBUTE VALUES
// ============================================================================

export async function setItemAttributeValues(
  itemId: string, 
  attributes: Record<string, any>,
  options: {
    category?: string;
    reconcile?: boolean;
  } = {}
): Promise<ItemAttributeValue[]> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Get all definitions so we can map by code or by id
    const defsRes = await client.query('SELECT id, code, name, category FROM item_attribute_definitions');
    const defMap = new Map<string, { id: string; code: string; name: string; category: string | null }>();
    for (const d of defsRes.rows) {
      defMap.set(d.id, d);
      defMap.set(d.code, d);
    }

    const savedValues: ItemAttributeValue[] = [];
    const activeAttributeIds = new Set<string>();

    for (const [key, val] of Object.entries(attributes)) {
      if (val === undefined || val === null || val === '') continue;
      const def = defMap.get(key);
      if (!def) continue;

      // If category is provided, skip attributes that belong to another category
      if (options.category && def.category && def.category.toLowerCase() !== options.category.toLowerCase()) {
        continue;
      }

      activeAttributeIds.add(def.id);

      const valStr = typeof val === 'object' ? JSON.stringify(val) : String(val);
      const valId = `attrval-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;

      const res = await client.query(`
        INSERT INTO item_attribute_values (id, item_id, attribute_id, value)
        VALUES ($1, $2, $3, $4)
        ON CONFLICT (item_id, attribute_id)
        DO UPDATE SET value = EXCLUDED.value
        RETURNING id, item_id as "itemId", attribute_id as "attributeId", value, created_at as "createdAt"
      `, [valId, itemId, def.id, valStr]);

      savedValues.push({
        ...res.rows[0],
        code: def.code,
        name: def.name
      });
    }

    // Reconcile: delete any existing values that are not in activeAttributeIds,
    // OR if category was changed, remove any attribute values associated with a definition belonging to a different category!
    if (options.reconcile) {
      if (activeAttributeIds.size > 0) {
        const idList = Array.from(activeAttributeIds);
        await client.query(`
          DELETE FROM item_attribute_values
          WHERE item_id = $1 AND attribute_id != ALL($2)
        `, [itemId, idList]);
      } else {
        await client.query(`
          DELETE FROM item_attribute_values
          WHERE item_id = $1
        `, [itemId]);
      }
    } else if (options.category) {
      // Prune attributes belonging to other categories
      await client.query(`
        DELETE FROM item_attribute_values v
        USING item_attribute_definitions d
        WHERE v.item_id = $1 
          AND v.attribute_id = d.id 
          AND d.category IS NOT NULL 
          AND LOWER(d.category) != LOWER($2)
      `, [itemId, options.category]);
    }

    await client.query('COMMIT');
    return savedValues;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export async function getItemAttributeValues(itemId: string): Promise<{
  attributes: Record<string, string>;
  attributeValues: ItemAttributeValue[];
}> {
  const client = await pool.connect();
  try {
    const res = await client.query(`
      SELECT 
        v.id,
        v.item_id as "itemId",
        v.attribute_id as "attributeId",
        v.value,
        v.created_at as "createdAt",
        d.code,
        d.name
      FROM item_attribute_values v
      JOIN item_attribute_definitions d ON v.attribute_id = d.id
      WHERE v.item_id = $1
    `, [itemId]);

    const attributes: Record<string, string> = {};
    for (const row of res.rows) {
      attributes[row.code] = row.value;
    }

    return {
      attributes,
      attributeValues: res.rows
    };
  } finally {
    client.release();
  }
}

// ============================================================================
// 4. GENERALIZED ITEMS & VARIANTS
// ============================================================================

export async function createItem(item: Partial<Item> & { name: string }): Promise<Item> {
  const client = await pool.connect();
  try {
    const id = item.id || `item-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const category = item.category || 'General';

    // Check category settings toggle rules
    const catSetting = await getCategorySetting(category);
    if (catSetting) {
      // 1. Batch / Expiry Rule: if track_batch_expiry is true, require batch + expiry when stock > 0
      if (catSetting.trackBatchExpiry && (item.stock ?? 0) > 0) {
        if (!item.batch || !item.expiryDate) {
          throw new Error(`Category "${category}" requires Batch Number and Expiry Date for stock tracking.`);
        }
      }

      // 2. Variants Rule: if has_variants is false, reject variant attempts
      if (!catSetting.hasVariants && (item.parentItemId || (item.variantAttributes && Object.keys(item.variantAttributes).length > 0))) {
        throw new Error(`Category "${category}" does not support variants. Enable has_variants in category settings first.`);
      }
    }

    const variantAttrsJson = JSON.stringify(item.variantAttributes || {});

    const result = await client.query(`
      INSERT INTO items (
        id, name, nepali_name, price, stock, manufacturer, batch, category,
        expiry_date, item_code, unit, cost_price, last_purchase_date,
        min_stock_level, max_stock_level, location, is_serialized,
        tax_category_id, generic_name, brand, requires_prescription,
        is_controlled, mrp, wholesale_price, parent_item_id, variant_attributes,
        last_purchase_cost, pricing_method, default_markup_percent, barcode, is_active
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8,
        $9, $10, $11, $12, $13,
        $14, $15, $16, $17,
        $18, $19, $20, $21,
        $22, $23, $24, $25, $26,
        $27, $28, $29, $30, $31
      )
      RETURNING 
        id, name, nepali_name as "nepaliName", price, stock, manufacturer, batch, category,
        expiry_date as "expiryDate", item_code as "itemCode", unit, cost_price as "costPrice",
        last_purchase_date as "lastPurchaseDate", min_stock_level as "minStockLevel",
        max_stock_level as "maxStockLevel", location, is_serialized as "isSerialized",
        tax_category_id as "taxCategoryId", generic_name as "genericName", brand,
        requires_prescription as "requiresPrescription", is_controlled as "isControlled",
        mrp, wholesale_price as "wholesalePrice", parent_item_id as "parentItemId",
        variant_attributes as "variantAttributes", last_purchase_cost as "lastPurchaseCost",
        pricing_method as "pricingMethod", default_markup_percent as "defaultMarkupPercent",
        barcode, is_active as "isActive", created_at as "createdAt", updated_at as "updatedAt"
    `, [
      id,
      item.name,
      item.nepaliName || null,
      item.price || 0,
      item.stock || 0,
      item.manufacturer || null,
      item.batch || null,
      category,
      item.expiryDate || null,
      item.itemCode || null,
      item.unit || 'piece',
      item.costPrice || 0,
      item.lastPurchaseDate || null,
      item.minStockLevel || 0,
      item.maxStockLevel || 0,
      item.location || null,
      item.isSerialized || false,
      item.taxCategoryId || null,
      item.genericName || null,
      item.brand || null,
      item.requiresPrescription || false,
      item.isControlled || false,
      item.mrp || null,
      item.wholesalePrice || null,
      item.parentItemId || null,
      variantAttrsJson,
      item.lastPurchaseCost || (item.costPrice ? Number(item.costPrice) : null),
      item.pricingMethod || 'manual',
      item.defaultMarkupPercent || null,
      item.barcode || null,
      item.isActive !== false
    ]);

    const createdItem = result.rows[0];

    // Save dynamic attributes if provided
    if (item.attributes && Object.keys(item.attributes).length > 0) {
      const { attributes, attributeValues } = await setItemAttributeValues(id, item.attributes).then(
        () => getItemAttributeValues(id)
      );
      createdItem.attributes = attributes;
      createdItem.attributeValues = attributeValues;
    } else {
      createdItem.attributes = {};
      createdItem.attributeValues = [];
    }

    return createdItem;
  } finally {
    client.release();
  }
}

export async function getItemById(id: string, includeVariants: boolean = true): Promise<Item | null> {
  const client = await pool.connect();
  try {
    const result = await client.query(`
      SELECT 
        id, name, nepali_name as "nepaliName", price, stock, manufacturer, batch, category,
        expiry_date as "expiryDate", item_code as "itemCode", unit, cost_price as "costPrice",
        last_purchase_date as "lastPurchaseDate", min_stock_level as "minStockLevel",
        max_stock_level as "maxStockLevel", location, is_serialized as "isSerialized",
        tax_category_id as "taxCategoryId", generic_name as "genericName", brand,
        requires_prescription as "requiresPrescription", is_controlled as "isControlled",
        mrp, wholesale_price as "wholesalePrice", parent_item_id as "parentItemId",
        variant_attributes as "variantAttributes",
        barcode, pricing_method as "pricingMethod",
        default_markup_percent as "defaultMarkupPercent",
        last_purchase_cost as "lastPurchaseCost",
        is_active as "isActive",
        created_at as "createdAt", updated_at as "updatedAt"
      FROM items
      WHERE id = $1
    `, [id]);

    if (result.rows.length === 0) return null;
    const item = result.rows[0];

    // Fetch dynamic attributes
    const { attributes, attributeValues } = await getItemAttributeValues(id);
    item.attributes = attributes;
    item.attributeValues = attributeValues;

    // Fetch child variants if this is a parent item
    if (includeVariants && !item.parentItemId) {
      const varRes = await client.query(`
        SELECT 
          id, name, nepali_name as "nepaliName", price, stock, manufacturer, batch, category,
          expiry_date as "expiryDate", item_code as "itemCode", unit, cost_price as "costPrice",
          last_purchase_date as "lastPurchaseDate", min_stock_level as "minStockLevel",
          max_stock_level as "maxStockLevel", location, is_serialized as "isSerialized",
          tax_category_id as "taxCategoryId", generic_name as "genericName", brand,
          requires_prescription as "requiresPrescription", is_controlled as "isControlled",
          mrp, wholesale_price as "wholesalePrice", parent_item_id as "parentItemId",
          variant_attributes as "variantAttributes",
          barcode, pricing_method as "pricingMethod",
          default_markup_percent as "defaultMarkupPercent",
          last_purchase_cost as "lastPurchaseCost",
          is_active as "isActive",
          created_at as "createdAt", updated_at as "updatedAt"
        FROM items
        WHERE parent_item_id = $1
        ORDER BY name ASC
      `, [id]);
      item.variants = varRes.rows;
    }

    return item;
  } finally {
    client.release();
  }
}

export async function updateItem(id: string, item: Partial<Item>): Promise<Item | null> {
  const client = await pool.connect();
  try {
    // 1. Fetch current item state
    const currentRes = await client.query('SELECT * FROM items WHERE id = $1', [id]);
    if (currentRes.rows.length === 0) return null;
    const current = currentRes.rows[0];

    const category = item.category !== undefined ? item.category : current.category;
    let batch = item.batch !== undefined ? item.batch : current.batch;
    let expiryDate = item.expiryDate !== undefined ? item.expiryDate : current.expiry_date;

    // Check category setting toggle rules
    const catSetting = await getCategorySetting(category);
    if (catSetting) {
      if (!catSetting.trackBatchExpiry) {
        // Clear batch/expiry when category does not track them
        batch = null;
        expiryDate = null;
      }

      if (!catSetting.hasVariants && (item.parentItemId || (item.variantAttributes && Object.keys(item.variantAttributes).length > 0))) {
        throw new Error(`Category "${category}" does not support variants. Enable has_variants in category settings first.`);
      }
    }

    const variantAttrsJson = item.variantAttributes ? JSON.stringify(item.variantAttributes) : null;

    // NOTE: stock is strictly managed via recordInventoryMovement, so we do NOT update stock here
    const result = await client.query(`
      UPDATE items SET
        name = COALESCE($1, name),
        nepali_name = COALESCE($2, nepali_name),
        price = COALESCE($3, price),
        manufacturer = COALESCE($4, manufacturer),
        batch = $5,
        category = COALESCE($6, category),
        expiry_date = $7,
        item_code = COALESCE($8, item_code),
        unit = COALESCE($9, unit),
        cost_price = COALESCE($10, cost_price),
        last_purchase_date = COALESCE($11, last_purchase_date),
        min_stock_level = COALESCE($12, min_stock_level),
        max_stock_level = COALESCE($13, max_stock_level),
        location = COALESCE($14, location),
        is_serialized = COALESCE($15, is_serialized),
        tax_category_id = COALESCE($16, tax_category_id),
        generic_name = COALESCE($17, generic_name),
        brand = COALESCE($18, brand),
        requires_prescription = COALESCE($19, requires_prescription),
        is_controlled = COALESCE($20, is_controlled),
        mrp = COALESCE($21, mrp),
        wholesale_price = COALESCE($22, wholesale_price),
        variant_attributes = CASE WHEN $23::jsonb IS NOT NULL THEN $23::jsonb ELSE variant_attributes END,
        barcode = COALESCE($24, barcode),
        pricing_method = COALESCE($25, pricing_method),
        default_markup_percent = COALESCE($26, default_markup_percent),
        last_purchase_cost = COALESCE($27, last_purchase_cost),
        is_active = COALESCE($28, is_active),
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $29
      RETURNING 
        id, name, nepali_name as "nepaliName", price, stock, manufacturer, batch, category,
        expiry_date as "expiryDate", item_code as "itemCode", unit, cost_price as "costPrice",
        last_purchase_date as "lastPurchaseDate", min_stock_level as "minStockLevel",
        max_stock_level as "maxStockLevel", location, is_serialized as "isSerialized",
        tax_category_id as "taxCategoryId", generic_name as "genericName", brand,
        requires_prescription as "requiresPrescription", is_controlled as "isControlled",
        mrp, wholesale_price as "wholesalePrice", parent_item_id as "parentItemId",
        variant_attributes as "variantAttributes",
        barcode, pricing_method as "pricingMethod",
        default_markup_percent as "defaultMarkupPercent",
        last_purchase_cost as "lastPurchaseCost",
        is_active as "isActive",
        created_at as "createdAt", updated_at as "updatedAt"
    `, [
      item.name ?? null,
      item.nepaliName ?? null,
      item.price ?? null,
      item.manufacturer ?? null,
      batch,
      item.category ?? null,
      expiryDate,
      item.itemCode ?? null,
      item.unit ?? null,
      item.costPrice ?? null,
      item.lastPurchaseDate ?? null,
      item.minStockLevel ?? null,
      item.maxStockLevel ?? null,
      item.location ?? null,
      item.isSerialized ?? null,
      item.taxCategoryId ?? null,
      item.genericName ?? null,
      item.brand ?? null,
      item.requiresPrescription ?? null,
      item.isControlled ?? null,
      item.mrp ?? null,
      item.wholesalePrice ?? null,
      variantAttrsJson,
      item.barcode ?? null,
      item.pricingMethod ?? null,
      item.defaultMarkupPercent ?? null,
      item.lastPurchaseCost ?? null,
      item.isActive ?? null,
      id
    ]);

    if (result.rows.length === 0) return null;
    const updatedItem = result.rows[0];

    // Audit price and cost changes
    const oldCost = current.cost_price !== null && current.cost_price !== undefined ? Number(current.cost_price) : null;
    const newCost = updatedItem.costPrice !== null && updatedItem.costPrice !== undefined ? Number(updatedItem.costPrice) : null;
    const oldSelling = current.price !== null && current.price !== undefined ? Number(current.price) : null;
    const newSelling = updatedItem.price !== null && updatedItem.price !== undefined ? Number(updatedItem.price) : null;

    if ((oldCost !== newCost && newCost !== null) || (oldSelling !== newSelling && newSelling !== null)) {
      await recordPriceChange({
        medicineId: id,
        oldCostPrice: oldCost,
        newCostPrice: newCost,
        oldSellingPrice: oldSelling,
        newSellingPrice: newSelling,
        changeReason: 'MANUAL_UPDATE',
        changedBy: 'SYSTEM',
        referenceType: 'ITEM_MASTER',
        referenceId: id,
      }, client);
    }

    // Reconcile dynamic attributes
    const attributesToSave = item.attributes || {};
    await setItemAttributeValues(id, attributesToSave, {
      category,
      reconcile: true
    });

    const { attributes, attributeValues } = await getItemAttributeValues(id);
    updatedItem.attributes = attributes;
    updatedItem.attributeValues = attributeValues;

    return updatedItem;
  } finally {
    client.release();
  }
}

export async function getAllItems(options: {
  category?: string;
  parentId?: string | null;
  includeVariants?: boolean;
} = {}): Promise<Item[]> {
  const client = await pool.connect();
  try {
    let query = `
      SELECT 
        id, name, nepali_name as "nepaliName", price, stock, manufacturer, batch, category,
        expiry_date as "expiryDate", item_code as "itemCode", unit, cost_price as "costPrice",
        last_purchase_date as "lastPurchaseDate", min_stock_level as "minStockLevel",
        max_stock_level as "maxStockLevel", location, is_serialized as "isSerialized",
        tax_category_id as "taxCategoryId", generic_name as "genericName", brand,
        requires_prescription as "requiresPrescription", is_controlled as "isControlled",
        mrp, wholesale_price as "wholesalePrice", parent_item_id as "parentItemId",
        variant_attributes as "variantAttributes",
        barcode, pricing_method as "pricingMethod",
        default_markup_percent as "defaultMarkupPercent",
        last_purchase_cost as "lastPurchaseCost",
        is_active as "isActive",
        created_at as "createdAt", updated_at as "updatedAt"
      FROM items
      WHERE 1=1
    `;
    const params: any[] = [];

    if (options.category) {
      params.push(options.category);
      query += ` AND LOWER(category) = LOWER($${params.length})`;
    }

    if (options.parentId !== undefined) {
      if (options.parentId === null) {
        query += ` AND parent_item_id IS NULL`;
      } else {
        params.push(options.parentId);
        query += ` AND parent_item_id = $${params.length}`;
      }
    }

    query += ` ORDER BY name ASC`;

    const result = await client.query(query, params);
    const items = result.rows;

    if (options.includeVariants) {
      // Map child variants to their parents
      const childRes = await client.query(`
        SELECT 
          id, name, nepali_name as "nepaliName", price, stock, manufacturer, batch, category,
          expiry_date as "expiryDate", item_code as "itemCode", unit, cost_price as "costPrice",
          last_purchase_date as "lastPurchaseDate", min_stock_level as "minStockLevel",
          max_stock_level as "maxStockLevel", location, is_serialized as "isSerialized",
          tax_category_id as "taxCategoryId", generic_name as "genericName", brand,
          requires_prescription as "requiresPrescription", is_controlled as "isControlled",
          mrp, wholesale_price as "wholesalePrice", parent_item_id as "parentItemId",
          variant_attributes as "variantAttributes",
          barcode, pricing_method as "pricingMethod",
          default_markup_percent as "defaultMarkupPercent",
          last_purchase_cost as "lastPurchaseCost",
          is_active as "isActive",
          created_at as "createdAt", updated_at as "updatedAt"
        FROM items
        WHERE parent_item_id IS NOT NULL
      `);
      const childrenByParent = new Map<string, Item[]>();
      for (const c of childRes.rows) {
        const list = childrenByParent.get(c.parentItemId) || [];
        list.push(c);
        childrenByParent.set(c.parentItemId, list);
      }
      for (const it of items) {
        it.variants = childrenByParent.get(it.id) || [];
      }
    }

    return items;
  } finally {
    client.release();
  }
}

export async function deleteItem(id: string): Promise<boolean> {
  const client = await pool.connect();
  try {
    const result = await client.query(`DELETE FROM items WHERE id = $1`, [id]);
    return (result.rowCount ?? 0) > 0;
  } finally {
    client.release();
  }
}
