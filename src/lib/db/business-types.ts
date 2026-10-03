import { pool } from '../db';
import type { BusinessType, UnitMaster } from '@/lib/types';
import { upsertCategorySetting, createAttributeDefinition } from './items';

export interface BusinessTypeTemplate {
  id: string;
  name: string;
  displayName: string;
  description: string;
  icon: string;
  requiresBatchTracking: boolean;
  requiresExpiryTracking: boolean;
  requiresSerialTracking: boolean;
  categories: Array<{
    categoryName: string;
    trackBatchExpiry: boolean;
    trackSerialNumber: boolean;
    hasVariants: boolean;
    defaultMarginPercent: number;
  }>;
  attributes: Array<{
    name: string;
    code: string;
    dataType: 'text' | 'number' | 'select' | 'boolean' | 'date';
    options?: string[];
    isRequired?: boolean;
    category?: string;
  }>;
  units: Array<{
    unitName: string;
    unitType: 'count' | 'weight' | 'volume' | 'length' | 'package';
    description?: string;
  }>;
}

export const BUSINESS_TYPE_TEMPLATES: Record<string, BusinessTypeTemplate> = {
  pharmacy: {
    id: 'pharmacy',
    name: 'pharmacy',
    displayName: 'Pharmacy / Chemist',
    description: 'Pharmaceutical dispensary tracking drug schedules, batch numbers, FEFO expiry dates, and prescription controls.',
    icon: 'Pill',
    requiresBatchTracking: true,
    requiresExpiryTracking: true,
    requiresSerialTracking: false,
    categories: [
      { categoryName: 'Prescription Medicines', trackBatchExpiry: true, trackSerialNumber: false, hasVariants: false, defaultMarginPercent: 20 },
      { categoryName: 'OTC Medicines', trackBatchExpiry: true, trackSerialNumber: false, hasVariants: false, defaultMarginPercent: 25 },
      { categoryName: 'Surgicals & Medical Devices', trackBatchExpiry: true, trackSerialNumber: false, hasVariants: false, defaultMarginPercent: 30 },
      { categoryName: 'Personal Care', trackBatchExpiry: true, trackSerialNumber: false, hasVariants: false, defaultMarginPercent: 25 },
    ],
    attributes: [
      { name: 'Dosage Form', code: 'dosage_form', dataType: 'select', options: ['Tablet', 'Capsule', 'Syrup', 'Injection', 'Ointment', 'Drops'], isRequired: false },
      { name: 'Strength', code: 'strength', dataType: 'text', isRequired: false },
      { name: 'Pack Size', code: 'pack_size', dataType: 'text', isRequired: false },
    ],
    units: [
      { unitName: 'strip', unitType: 'package', description: 'Blister strip' },
      { unitName: 'box', unitType: 'package', description: 'Carton box' },
      { unitName: 'bottle', unitType: 'package', description: 'Liquid bottle' },
      { unitName: 'vial', unitType: 'package', description: 'Injection vial' },
      { unitName: 'ampoule', unitType: 'package', description: 'Glass ampoule' },
      { unitName: 'tube', unitType: 'package', description: 'Ointment tube' },
      { unitName: 'piece', unitType: 'count', description: 'Single item piece' },
    ],
  },
  ayurvedic_pharmacy: {
    id: 'ayurvedic_pharmacy',
    name: 'ayurvedic_pharmacy',
    displayName: 'Ayurvedic & Herbal Pharmacy',
    description: 'Traditional ayurvedic dispensary for herbal formulations, churnas, classical asava/arishta, and botanical cosmetics.',
    icon: 'Leaf',
    requiresBatchTracking: true,
    requiresExpiryTracking: true,
    requiresSerialTracking: false,
    categories: [
      { categoryName: 'Classical Formulations', trackBatchExpiry: true, trackSerialNumber: false, hasVariants: false, defaultMarginPercent: 25 },
      { categoryName: 'Patent & Proprietary Medicines', trackBatchExpiry: true, trackSerialNumber: false, hasVariants: false, defaultMarginPercent: 25 },
      { categoryName: 'Single Herb Powders & Churna', trackBatchExpiry: true, trackSerialNumber: false, hasVariants: false, defaultMarginPercent: 30 },
      { categoryName: 'Herbal Oils & Asava / Arishta', trackBatchExpiry: true, trackSerialNumber: false, hasVariants: false, defaultMarginPercent: 25 },
      { categoryName: 'Natural & Herbal Cosmetics', trackBatchExpiry: true, trackSerialNumber: false, hasVariants: false, defaultMarginPercent: 30 },
    ],
    attributes: [
      { name: 'Ayurvedic Form', code: 'ayurvedic_form', dataType: 'select', options: ['Churna', 'Vati/Gutika', 'Asava/Arishta', 'Taila', 'Bhasma', 'Avaleha', 'Kashaya'], isRequired: false },
      { name: 'Key Ingredients', code: 'key_ingredients', dataType: 'text', isRequired: false },
      { name: 'Classical Reference', code: 'classical_reference', dataType: 'text', isRequired: false },
      { name: 'Pack Size', code: 'pack_size', dataType: 'text', isRequired: false },
    ],
    units: [
      { unitName: 'bottle', unitType: 'package', description: 'Herbal syrup / oil bottle' },
      { unitName: 'jar', unitType: 'package', description: 'Churna / Avaleha jar' },
      { unitName: 'box', unitType: 'package', description: 'Carton box' },
      { unitName: 'packet', unitType: 'package', description: 'Powder packet' },
      { unitName: 'piece', unitType: 'count', description: 'Single unit' },
      { unitName: 'kg', unitType: 'weight', description: 'Kilogram' },
      { unitName: 'gm', unitType: 'weight', description: 'Gram' },
    ],
  },
  cafe: {
    id: 'cafe',
    name: 'cafe',
    displayName: 'Cafe & Restaurant',
    description: 'Food & beverage service POS managing portion sizes, spice levels, preparation times, and kitchen raw ingredients.',
    icon: 'Coffee',
    requiresBatchTracking: false,
    requiresExpiryTracking: false,
    requiresSerialTracking: false,
    categories: [
      { categoryName: 'Hot Beverages', trackBatchExpiry: false, trackSerialNumber: false, hasVariants: true, defaultMarginPercent: 60 },
      { categoryName: 'Cold Beverages', trackBatchExpiry: false, trackSerialNumber: false, hasVariants: true, defaultMarginPercent: 55 },
      { categoryName: 'Bakery & Pastries', trackBatchExpiry: true, trackSerialNumber: false, hasVariants: false, defaultMarginPercent: 45 },
      { categoryName: 'Breakfast & Snacks', trackBatchExpiry: false, trackSerialNumber: false, hasVariants: false, defaultMarginPercent: 50 },
      { categoryName: 'Main Course & Combos', trackBatchExpiry: false, trackSerialNumber: false, hasVariants: true, defaultMarginPercent: 50 },
      { categoryName: 'Raw Kitchen Ingredients', trackBatchExpiry: true, trackSerialNumber: false, hasVariants: false, defaultMarginPercent: 0 },
    ],
    attributes: [
      { name: 'Portion Size', code: 'portion_size', dataType: 'select', options: ['Small', 'Regular', 'Large', 'Full', 'Half'], isRequired: false },
      { name: 'Preparation Time (Mins)', code: 'prep_time_mins', dataType: 'number', isRequired: false },
      { name: 'Dietary Type', code: 'dietary_type', dataType: 'select', options: ['Vegetarian', 'Non-Vegetarian', 'Vegan', 'Egg'], isRequired: false },
      { name: 'Spice Level', code: 'spice_level', dataType: 'select', options: ['Mild', 'Medium', 'Spicy', 'Extra Spicy'], isRequired: false },
    ],
    units: [
      { unitName: 'cup', unitType: 'count', description: 'Serving cup' },
      { unitName: 'glass', unitType: 'count', description: 'Beverage glass' },
      { unitName: 'plate', unitType: 'count', description: 'Food plate' },
      { unitName: 'portion', unitType: 'count', description: 'Single serving portion' },
      { unitName: 'slice', unitType: 'count', description: 'Cake / bread slice' },
      { unitName: 'piece', unitType: 'count', description: 'Piece' },
      { unitName: 'kg', unitType: 'weight', description: 'Kilogram (raw items)' },
      { unitName: 'ltr', unitType: 'volume', description: 'Liter (liquids)' },
    ],
  },
  grocery: {
    id: 'grocery',
    name: 'grocery',
    displayName: 'Daily Food & Grocery Shop',
    description: 'Supermarket and grocery retail tracking fresh produce, perishable dairy, FMCG packaged foods, and household merchandise.',
    icon: 'ShoppingCart',
    requiresBatchTracking: false,
    requiresExpiryTracking: true,
    requiresSerialTracking: false,
    categories: [
      { categoryName: 'Fresh Produce', trackBatchExpiry: true, trackSerialNumber: false, hasVariants: false, defaultMarginPercent: 15 },
      { categoryName: 'Dairy & Bakery', trackBatchExpiry: true, trackSerialNumber: false, hasVariants: false, defaultMarginPercent: 15 },
      { categoryName: 'Packaged Foods', trackBatchExpiry: false, trackSerialNumber: false, hasVariants: false, defaultMarginPercent: 20 },
      { categoryName: 'Household', trackBatchExpiry: false, trackSerialNumber: false, hasVariants: false, defaultMarginPercent: 25 },
      { categoryName: 'Beverages', trackBatchExpiry: false, trackSerialNumber: false, hasVariants: false, defaultMarginPercent: 20 },
    ],
    attributes: [
      { name: 'Net Weight / Volume', code: 'net_weight_volume', dataType: 'text', isRequired: false },
      { name: 'Origin / Brand', code: 'origin_brand', dataType: 'text', isRequired: false },
      { name: 'Storage Condition', code: 'storage_condition', dataType: 'select', options: ['Room Temperature', 'Refrigerated', 'Frozen'], isRequired: false },
    ],
    units: [
      { unitName: 'kg', unitType: 'weight', description: 'Kilogram' },
      { unitName: 'gm', unitType: 'weight', description: 'Gram' },
      { unitName: 'ltr', unitType: 'volume', description: 'Liter' },
      { unitName: 'ml', unitType: 'volume', description: 'Milliliter' },
      { unitName: 'packet', unitType: 'package', description: 'Packaged item' },
      { unitName: 'piece', unitType: 'count', description: 'Single piece' },
      { unitName: 'bundle', unitType: 'count', description: 'Vegetable bundle' },
      { unitName: 'sack', unitType: 'package', description: 'Rice / grain sack' },
    ],
  },
  hardware: {
    id: 'hardware',
    name: 'hardware',
    displayName: 'Hardware & Tools Shop',
    description: 'Construction materials, tools, fasteners, electrical and plumbing equipment with technical attributes and power tool serial tracing.',
    icon: 'Wrench',
    requiresBatchTracking: false,
    requiresExpiryTracking: false,
    requiresSerialTracking: false,
    categories: [
      { categoryName: 'Power Tools', trackBatchExpiry: false, trackSerialNumber: true, hasVariants: false, defaultMarginPercent: 25 },
      { categoryName: 'Hand Tools', trackBatchExpiry: false, trackSerialNumber: false, hasVariants: false, defaultMarginPercent: 30 },
      { categoryName: 'Fasteners', trackBatchExpiry: false, trackSerialNumber: false, hasVariants: false, defaultMarginPercent: 40 },
      { categoryName: 'Plumbing', trackBatchExpiry: false, trackSerialNumber: false, hasVariants: false, defaultMarginPercent: 30 },
      { categoryName: 'Paints', trackBatchExpiry: false, trackSerialNumber: false, hasVariants: false, defaultMarginPercent: 25 },
      { categoryName: 'Electrical Supplies', trackBatchExpiry: false, trackSerialNumber: false, hasVariants: false, defaultMarginPercent: 25 },
    ],
    attributes: [
      { name: 'Material / Grade', code: 'material_grade', dataType: 'text', isRequired: false },
      { name: 'Size / Dimension', code: 'size_dimension', dataType: 'text', isRequired: false },
      { name: 'Voltage / Wattage', code: 'voltage_wattage', dataType: 'text', isRequired: false },
      { name: 'Warranty Months', code: 'warranty_months', dataType: 'number', isRequired: false },
    ],
    units: [
      { unitName: 'piece', unitType: 'count', description: 'Single unit piece' },
      { unitName: 'set', unitType: 'package', description: 'Tool / parts set' },
      { unitName: 'box', unitType: 'package', description: 'Screw / bolt box' },
      { unitName: 'packet', unitType: 'package', description: 'Small fittings packet' },
      { unitName: 'meter', unitType: 'length', description: 'Pipe / cable meter' },
      { unitName: 'kg', unitType: 'weight', description: 'Nails / metal by weight' },
      { unitName: 'roll', unitType: 'length', description: 'Tape / wire roll' },
      { unitName: 'can', unitType: 'package', description: 'Paint can' },
    ],
  },
  electronics: {
    id: 'electronics',
    name: 'electronics',
    displayName: 'Electronics & Gadgets Shop',
    description: 'Consumer technology, smart devices, computing, and appliances with brand specifications and native serial/IMEI tracking.',
    icon: 'Laptop',
    requiresBatchTracking: false,
    requiresExpiryTracking: false,
    requiresSerialTracking: true,
    categories: [
      { categoryName: 'Smartphones & Tablets', trackBatchExpiry: false, trackSerialNumber: true, hasVariants: true, defaultMarginPercent: 12 },
      { categoryName: 'Laptops & Computers', trackBatchExpiry: false, trackSerialNumber: true, hasVariants: true, defaultMarginPercent: 15 },
      { categoryName: 'Audio & Accessories', trackBatchExpiry: false, trackSerialNumber: false, hasVariants: true, defaultMarginPercent: 35 },
      { categoryName: 'TV & Home Entertainment', trackBatchExpiry: false, trackSerialNumber: true, hasVariants: false, defaultMarginPercent: 18 },
      { categoryName: 'Home Appliances', trackBatchExpiry: false, trackSerialNumber: true, hasVariants: false, defaultMarginPercent: 20 },
      { categoryName: 'Cables & Wiring', trackBatchExpiry: false, trackSerialNumber: false, hasVariants: false, defaultMarginPercent: 30 },
    ],
    attributes: [
      { name: 'Brand / Model', code: 'brand_model', dataType: 'text', isRequired: false },
      { name: 'Specifications', code: 'specifications', dataType: 'text', isRequired: false },
      { name: 'Warranty Period (Months)', code: 'warranty_months', dataType: 'number', isRequired: false },
      { name: 'Color', code: 'color', dataType: 'text', isRequired: false },
    ],
    units: [
      { unitName: 'piece', unitType: 'count', description: 'Single unit' },
      { unitName: 'unit', unitType: 'count', description: 'Device unit' },
      { unitName: 'set', unitType: 'package', description: 'Packaged system set' },
      { unitName: 'meter', unitType: 'length', description: 'Cable length' },
      { unitName: 'box', unitType: 'package', description: 'Accessories box' },
      { unitName: 'roll', unitType: 'length', description: 'Wire roll' },
      { unitName: 'pair', unitType: 'count', description: 'Earbuds / speakers pair' },
    ],
  },
  electric_shop: {
    id: 'electric_shop',
    name: 'electric_shop',
    displayName: 'Electric Shop',
    description: 'Electrical supplies, wiring, lighting, switchgears, conduit, and installation equipment.',
    icon: 'Zap',
    requiresBatchTracking: false,
    requiresExpiryTracking: false,
    requiresSerialTracking: false,
    categories: [
      { categoryName: 'Electrical Supplies', trackBatchExpiry: false, trackSerialNumber: false, hasVariants: false, defaultMarginPercent: 25 },
      { categoryName: 'Lighting & Bulbs', trackBatchExpiry: false, trackSerialNumber: false, hasVariants: false, defaultMarginPercent: 25 },
      { categoryName: 'Wires & Cables', trackBatchExpiry: false, trackSerialNumber: false, hasVariants: false, defaultMarginPercent: 20 },
      { categoryName: 'Distribution Boxes & Switchgears', trackBatchExpiry: false, trackSerialNumber: false, hasVariants: false, defaultMarginPercent: 25 },
      { categoryName: 'Switches & Sockets', trackBatchExpiry: false, trackSerialNumber: false, hasVariants: false, defaultMarginPercent: 30 },
      { categoryName: 'Conduit & Boxes', trackBatchExpiry: false, trackSerialNumber: false, hasVariants: false, defaultMarginPercent: 30 },
      { categoryName: 'Holders & Tops', trackBatchExpiry: false, trackSerialNumber: false, hasVariants: false, defaultMarginPercent: 30 },
      { categoryName: 'Electrical Tools', trackBatchExpiry: false, trackSerialNumber: false, hasVariants: false, defaultMarginPercent: 25 },
    ],
    attributes: [
      { name: 'Voltage / Wattage', code: 'voltage_wattage', dataType: 'text', isRequired: false },
      { name: 'Warranty Months', code: 'warranty_months', dataType: 'number', isRequired: false },
      { name: 'Size / Dimension', code: 'size_dimension', dataType: 'text', isRequired: false },
      { name: 'Material / Grade', code: 'material_grade', dataType: 'text', isRequired: false },
    ],
    units: [
      { unitName: 'piece', unitType: 'count', description: 'Single item piece' },
      { unitName: 'roll', unitType: 'length', description: 'Wire / tape roll' },
      { unitName: 'pack', unitType: 'package', description: 'Packaged bundle / packet' },
      { unitName: 'meter', unitType: 'length', description: 'Wire / conduit length in meters' },
      { unitName: 'set', unitType: 'package', description: 'Accessory / gang set' },
      { unitName: 'coil', unitType: 'length', description: 'Full cable / wire coil (90m, 180m)' },
      { unitName: 'box', unitType: 'package', description: 'Full carton box' },
    ],
  },
};

let schemaInitialized = false;

/**
 * Ensures business_types and unit_master tables exist in the database.
 */
export async function ensurePlatformSchema(): Promise<void> {
  if (schemaInitialized) return;
  const client = await pool.connect();
  try {
    // 1. Create business_types table
    await client.query(`
      CREATE TABLE IF NOT EXISTS business_types (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        display_name TEXT NOT NULL,
        description TEXT,
        icon TEXT,
        requires_batch_tracking BOOLEAN DEFAULT false,
        requires_expiry_tracking BOOLEAN DEFAULT false,
        requires_serial_tracking BOOLEAN DEFAULT false,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Ensure columns exist if table was already created
    await client.query(`
      ALTER TABLE business_types ADD COLUMN IF NOT EXISTS requires_batch_tracking BOOLEAN DEFAULT false;
      ALTER TABLE business_types ADD COLUMN IF NOT EXISTS requires_expiry_tracking BOOLEAN DEFAULT false;
      ALTER TABLE business_types ADD COLUMN IF NOT EXISTS requires_serial_tracking BOOLEAN DEFAULT false;
    `);

    // 2. Create unit_master table
    await client.query(`
      CREATE TABLE IF NOT EXISTS unit_master (
        id TEXT PRIMARY KEY,
        unit_name TEXT UNIQUE NOT NULL,
        unit_type TEXT DEFAULT 'count',
        description TEXT,
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // 3. Populate business_types metadata
    for (const template of Object.values(BUSINESS_TYPE_TEMPLATES)) {
      await client.query(`
        INSERT INTO business_types (
          id, name, display_name, description, icon,
          requires_batch_tracking, requires_expiry_tracking, requires_serial_tracking
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        ON CONFLICT (id) DO UPDATE SET
          name = EXCLUDED.name,
          display_name = EXCLUDED.display_name,
          description = EXCLUDED.description,
          icon = EXCLUDED.icon,
          requires_batch_tracking = EXCLUDED.requires_batch_tracking,
          requires_expiry_tracking = EXCLUDED.requires_expiry_tracking,
          requires_serial_tracking = EXCLUDED.requires_serial_tracking
      `, [
        template.id, 
        template.name, 
        template.displayName, 
        template.description, 
        template.icon,
        template.requiresBatchTracking,
        template.requiresExpiryTracking,
        template.requiresSerialTracking,
      ]);
    }

    schemaInitialized = true;
  } finally {
    client.release();
  }
}

/**
 * Returns all registered Business Types.
 */
export async function getBusinessTypes(): Promise<BusinessType[]> {
  await ensurePlatformSchema();
  const client = await pool.connect();
  try {
    const res = await client.query(`
      SELECT 
        id, name, 
        display_name as "displayName", 
        description, 
        icon, 
        requires_batch_tracking as "requiresBatchTracking",
        requires_expiry_tracking as "requiresExpiryTracking",
        requires_serial_tracking as "requiresSerialTracking",
        created_at as "createdAt"
      FROM business_types
      ORDER BY id ASC
    `);
    return res.rows;
  } finally {
    client.release();
  }
}

/**
 * Returns the currently active Business Type for this deployment.
 * Defaults to 'pharmacy' if not configured.
 */
export async function getActiveBusinessType(): Promise<{
  typeId: string;
  template: BusinessTypeTemplate;
  isConfigured: boolean;
  configuredAt?: string;
  configuredBy?: string;
}> {
  await ensurePlatformSchema();
  const client = await pool.connect();
  try {
    const res = await client.query(`
      SELECT value FROM system_settings WHERE key = 'business_type'
    `);

    const hasConfig = !!res.rows[0]?.value?.typeId;
    const typeId = res.rows[0]?.value?.typeId || 'pharmacy';
    const template = BUSINESS_TYPE_TEMPLATES[typeId] || BUSINESS_TYPE_TEMPLATES.pharmacy;

    return {
      typeId,
      template,
      isConfigured: hasConfig,
      configuredAt: res.rows[0]?.value?.configuredAt,
      configuredBy: res.rows[0]?.value?.configuredBy,
    };
  } finally {
    client.release();
  }
}

/**
 * Seeds category toggles, custom attributes, and unit master for a chosen business type.
 * Note: Idempotent. Does NOT delete existing items or inventory.
 */
export async function seedBusinessType(typeId: string): Promise<void> {
  await ensurePlatformSchema();
  const template = BUSINESS_TYPE_TEMPLATES[typeId];
  if (!template) {
    throw new Error(`Unknown business type: "${typeId}". Valid types: ${Object.keys(BUSINESS_TYPE_TEMPLATES).join(', ')}`);
  }

  // 1. Seed categories
  for (const cat of template.categories) {
    await upsertCategorySetting({
      categoryName: cat.categoryName,
      trackBatchExpiry: cat.trackBatchExpiry,
      trackSerialNumber: cat.trackSerialNumber,
      hasVariants: cat.hasVariants,
      defaultMarginPercent: cat.defaultMarginPercent,
    });
  }

  // 2. Seed custom attributes
  for (const attr of template.attributes) {
    await createAttributeDefinition({
      name: attr.name,
      code: attr.code,
      dataType: attr.dataType,
      options: attr.options,
      isRequired: attr.isRequired,
      category: attr.category,
    });
  }

  // 3. Seed units into unit_master
  const client = await pool.connect();
  try {
    for (const unit of template.units) {
      const unitId = `unit-${unit.unitName.toLowerCase().replace(/[^a-z0-9]/g, '-')}`;
      await client.query(`
        INSERT INTO unit_master (id, unit_name, unit_type, description, is_active)
        VALUES ($1, $2, $3, $4, true)
        ON CONFLICT (unit_name) DO UPDATE SET
          unit_type = EXCLUDED.unit_type,
          description = COALESCE(EXCLUDED.description, unit_master.description),
          is_active = true
      `, [unitId, unit.unitName.toLowerCase().trim(), unit.unitType, unit.description || null]);
    }
  } finally {
    client.release();
  }
}

/**
 * Sets the active deployment business type and seeds its categories, attributes, and units.
 * Strictly restricted to Super Admin callers.
 */
export async function setActiveBusinessType(typeId: string, userId: string = 'SUPER_ADMIN'): Promise<{
  success: boolean;
  typeId: string;
  template: BusinessTypeTemplate;
}> {
  await ensurePlatformSchema();
  const template = BUSINESS_TYPE_TEMPLATES[typeId];
  if (!template) {
    throw new Error(`Invalid business type: ${typeId}`);
  }

  const client = await pool.connect();
  try {
    const payload = JSON.stringify({
      typeId,
      name: template.displayName,
      configuredAt: new Date().toISOString(),
      configuredBy: userId,
    });

    await client.query(`
      INSERT INTO system_settings (key, value, updated_at)
      VALUES ('business_type', $1::jsonb, NOW())
      ON CONFLICT (key) DO UPDATE SET
        value = EXCLUDED.value,
        updated_at = NOW()
    `, [payload]);

    // Seed templates
    await seedBusinessType(typeId);

    return {
      success: true,
      typeId,
      template,
    };
  } finally {
    client.release();
  }
}

// ============================================================================
// UNIT MASTER MANAGEMENT
// ============================================================================

export async function getUnitMasters(activeOnly: boolean = false): Promise<UnitMaster[]> {
  await ensurePlatformSchema();
  const client = await pool.connect();
  try {
    let query = `
      SELECT 
        id, 
        unit_name as "unitName", 
        unit_type as "unitType", 
        description, 
        is_active as "isActive", 
        created_at as "createdAt"
      FROM unit_master
    `;
    if (activeOnly) {
      query += ` WHERE is_active = true`;
    }
    query += ` ORDER BY unit_name ASC`;

    const res = await client.query(query);
    return res.rows;
  } finally {
    client.release();
  }
}

export async function createUnitMaster(data: {
  unitName: string;
  unitType?: string;
  description?: string;
  isActive?: boolean;
}): Promise<UnitMaster> {
  await ensurePlatformSchema();
  const client = await pool.connect();
  try {
    const normalizedName = data.unitName.toLowerCase().trim();
    const id = `unit-${normalizedName.replace(/[^a-z0-9]/g, '-')}-${Date.now().toString().slice(-4)}`;
    
    const res = await client.query(`
      INSERT INTO unit_master (id, unit_name, unit_type, description, is_active)
      VALUES ($1, $2, $3, $4, $5)
      ON CONFLICT (unit_name) DO UPDATE SET
        unit_type = COALESCE(EXCLUDED.unit_type, unit_master.unit_type),
        description = COALESCE(EXCLUDED.description, unit_master.description),
        is_active = EXCLUDED.is_active
      RETURNING 
        id, 
        unit_name as "unitName", 
        unit_type as "unitType", 
        description, 
        is_active as "isActive", 
        created_at as "createdAt"
    `, [id, normalizedName, data.unitType || 'count', data.description || null, data.isActive !== false]);

    return res.rows[0];
  } finally {
    client.release();
  }
}

export async function updateUnitMaster(id: string, data: {
  unitName?: string;
  unitType?: string;
  description?: string;
  isActive?: boolean;
}): Promise<UnitMaster | null> {
  await ensurePlatformSchema();
  const client = await pool.connect();
  try {
    const existing = await client.query(`SELECT * FROM unit_master WHERE id = $1`, [id]);
    if (existing.rows.length === 0) return null;

    const row = existing.rows[0];
    const unitName = data.unitName ? data.unitName.toLowerCase().trim() : row.unit_name;
    const unitType = data.unitType !== undefined ? data.unitType : row.unit_type;
    const description = data.description !== undefined ? data.description : row.description;
    const isActive = data.isActive !== undefined ? data.isActive : row.is_active;

    const res = await client.query(`
      UPDATE unit_master
      SET unit_name = $1, unit_type = $2, description = $3, is_active = $4
      WHERE id = $5
      RETURNING 
        id, 
        unit_name as "unitName", 
        unit_type as "unitType", 
        description, 
        is_active as "isActive", 
        created_at as "createdAt"
    `, [unitName, unitType, description, isActive, id]);

    return res.rows[0];
  } finally {
    client.release();
  }
}

export async function deleteUnitMaster(id: string): Promise<boolean> {
  await ensurePlatformSchema();
  const client = await pool.connect();
  try {
    // Soft delete so historical transaction records remain valid
    const res = await client.query(`UPDATE unit_master SET is_active = false WHERE id = $1`, [id]);
    return (res.rowCount || 0) > 0;
  } finally {
    client.release();
  }
}
