import { pool } from '@/lib/db';
import { addAuditTrailEntry } from './audit-trail';
export type { 
  PricingTier, 
  ItemTierPrice, 
  Promotion, 
  EffectivePriceBreakdown,
  DiscountType,
  PromotionScope,
  PromotionDiscountType 
} from '@/lib/pricing-types';
import type { 
  PricingTier, 
  ItemTierPrice, 
  Promotion, 
  EffectivePriceBreakdown 
} from '@/lib/pricing-types';

/**
 * Ensure database tables for pricing tiers, item overrides, and promotions exist
 */
export async function ensurePricingTables(): Promise<void> {
  const client = await pool.connect();
  try {
    // 1. Pricing Tiers Table
    await client.query(`
      CREATE TABLE IF NOT EXISTS pricing_tiers (
        id VARCHAR(64) PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        code VARCHAR(50) UNIQUE NOT NULL,
        description TEXT,
        discount_percentage NUMERIC(5,2) NOT NULL DEFAULT 0.00,
        discount_type VARCHAR(20) NOT NULL DEFAULT 'PERCENTAGE',
        is_default BOOLEAN NOT NULL DEFAULT false,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      )
    `);

    // 2. Item-Specific Tier Override Prices
    await client.query(`
      CREATE TABLE IF NOT EXISTS item_tier_prices (
        id VARCHAR(64) PRIMARY KEY,
        item_id VARCHAR(64) NOT NULL,
        tier_id VARCHAR(64) NOT NULL REFERENCES pricing_tiers(id) ON DELETE CASCADE,
        price NUMERIC(12,2) NOT NULL,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        CONSTRAINT unq_item_tier UNIQUE (item_id, tier_id)
      )
    `);

    // 3. Promotional / Date-Bound Pricing
    await client.query(`
      CREATE TABLE IF NOT EXISTS promotions (
        id VARCHAR(64) PRIMARY KEY,
        name VARCHAR(150) NOT NULL,
        code VARCHAR(50) UNIQUE,
        scope VARCHAR(20) NOT NULL DEFAULT 'ITEM',
        item_id VARCHAR(64),
        category_id VARCHAR(64),
        discount_type VARCHAR(20) NOT NULL DEFAULT 'PERCENTAGE',
        discount_value NUMERIC(12,2) NOT NULL,
        start_date DATE NOT NULL,
        end_date DATE NOT NULL,
        is_active BOOLEAN NOT NULL DEFAULT true,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      )
    `);

    // Ensure customers table has pricing_tier_id column
    await client.query(`
      ALTER TABLE customers ADD COLUMN IF NOT EXISTS pricing_tier_id VARCHAR(64) REFERENCES pricing_tiers(id) ON DELETE SET NULL
    `);

    // Seed default pricing tiers if table is empty
    const checkTiers = await client.query('SELECT COUNT(*) FROM pricing_tiers');
    if (parseInt(checkTiers.rows[0].count, 10) === 0) {
      await client.query(`
        INSERT INTO pricing_tiers (id, name, code, description, discount_percentage, discount_type, is_default)
        VALUES 
          ('tier_retail', 'Retail', 'RETAIL', 'Standard retail price for walk-in patients and regular consumers', 0.00, 'PERCENTAGE', true),
          ('tier_wholesale', 'Wholesale', 'WHOLESALE', 'Commercial wholesale pricing for clinics and bulk buyers (15% markdown)', 15.00, 'PERCENTAGE', false),
          ('tier_dealer', 'Dealer', 'DEALER', 'Special institutional dealership rate (25% markdown)', 25.00, 'PERCENTAGE', false)
      `);
    }
  } finally {
    client.release();
  }
}

// ==================== PRICING TIERS CRUD ====================

export async function getAllPricingTiers(): Promise<PricingTier[]> {
  await ensurePricingTables();
  const client = await pool.connect();
  try {
    const res = await client.query(
      `SELECT id, name, code, description, 
              discount_percentage::float as "discountPercentage", 
              discount_type as "discountType", 
              is_default as "isDefault", 
              created_at as "createdAt", 
              updated_at as "updatedAt"
       FROM pricing_tiers
       ORDER BY is_default DESC, name ASC`
    );
    return res.rows;
  } finally {
    client.release();
  }
}

export async function getPricingTierById(id: string): Promise<PricingTier | null> {
  await ensurePricingTables();
  const client = await pool.connect();
  try {
    const res = await client.query(
      `SELECT id, name, code, description, 
              discount_percentage::float as "discountPercentage", 
              discount_type as "discountType", 
              is_default as "isDefault", 
              created_at as "createdAt", 
              updated_at as "updatedAt"
       FROM pricing_tiers
       WHERE id = $1`,
      [id]
    );
    return res.rows[0] || null;
  } finally {
    client.release();
  }
}

export async function createPricingTier(
  tier: Omit<PricingTier, 'id' | 'createdAt' | 'updatedAt'> & { id?: string },
  userId: string = 'admin',
  userName: string = 'Administrator'
): Promise<PricingTier> {
  await ensurePricingTables();
  const client = await pool.connect();
  try {
    const id = tier.id || `tier_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const code = tier.code.trim().toUpperCase();

    if (tier.isDefault) {
      await client.query('UPDATE pricing_tiers SET is_default = false');
    }

    const res = await client.query(
      `INSERT INTO pricing_tiers (id, name, code, description, discount_percentage, discount_type, is_default)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, name, code, description, 
                 discount_percentage::float as "discountPercentage", 
                 discount_type as "discountType", 
                 is_default as "isDefault", 
                 created_at as "createdAt", 
                 updated_at as "updatedAt"`,
      [
        id,
        tier.name.trim(),
        code,
        tier.description || '',
        tier.discountPercentage || 0,
        tier.discountType || 'PERCENTAGE',
        tier.isDefault || false,
      ]
    );

    const created = res.rows[0];
    await addAuditTrailEntry({
      userId,
      userName,
      tableName: 'pricing_tiers',
      recordId: id,
      action: 'INSERT',
      oldValue: null,
      newValue: created,
    });

    return created;
  } finally {
    client.release();
  }
}

export async function updatePricingTier(
  id: string,
  tier: Partial<PricingTier>,
  userId: string = 'admin',
  userName: string = 'Administrator'
): Promise<PricingTier> {
  await ensurePricingTables();
  const client = await pool.connect();
  try {
    const existing = await getPricingTierById(id);
    if (!existing) throw new Error(`Pricing tier "${id}" not found`);

    if (tier.isDefault) {
      await client.query('UPDATE pricing_tiers SET is_default = false WHERE id != $1', [id]);
    }

    const name = tier.name !== undefined ? tier.name.trim() : existing.name;
    const code = tier.code !== undefined ? tier.code.trim().toUpperCase() : existing.code;
    const description = tier.description !== undefined ? tier.description : existing.description;
    const discountPercentage = tier.discountPercentage !== undefined ? tier.discountPercentage : existing.discountPercentage;
    const discountType = tier.discountType !== undefined ? tier.discountType : existing.discountType;
    const isDefault = tier.isDefault !== undefined ? tier.isDefault : existing.isDefault;

    const res = await client.query(
      `UPDATE pricing_tiers 
       SET name = $1, code = $2, description = $3, discount_percentage = $4, 
           discount_type = $5, is_default = $6, updated_at = NOW()
       WHERE id = $7
       RETURNING id, name, code, description, 
                 discount_percentage::float as "discountPercentage", 
                 discount_type as "discountType", 
                 is_default as "isDefault", 
                 created_at as "createdAt", 
                 updated_at as "updatedAt"`,
      [name, code, description, discountPercentage, discountType, isDefault, id]
    );

    const updated = res.rows[0];
    await addAuditTrailEntry({
      userId,
      userName,
      tableName: 'pricing_tiers',
      recordId: id,
      action: 'UPDATE',
      oldValue: existing,
      newValue: updated,
    });

    return updated;
  } finally {
    client.release();
  }
}

export async function deletePricingTier(
  id: string,
  userId: string = 'admin',
  userName: string = 'Administrator'
): Promise<boolean> {
  await ensurePricingTables();
  const client = await pool.connect();
  try {
    const existing = await getPricingTierById(id);
    if (!existing) return false;

    if (existing.isDefault) {
      throw new Error('Cannot delete the default pricing tier');
    }

    await client.query('DELETE FROM pricing_tiers WHERE id = $1', [id]);

    await addAuditTrailEntry({
      userId,
      userName,
      tableName: 'pricing_tiers',
      recordId: id,
      action: 'DELETE',
      oldValue: existing,
      newValue: null,
    });

    return true;
  } finally {
    client.release();
  }
}

// ==================== ITEM-SPECIFIC TIER OVERRIDES ====================

export async function getItemTierPrices(itemId: string): Promise<ItemTierPrice[]> {
  await ensurePricingTables();
  const client = await pool.connect();
  try {
    const res = await client.query(
      `SELECT id, item_id as "itemId", tier_id as "tierId", 
              price::float as "price", created_at as "createdAt", updated_at as "updatedAt"
       FROM item_tier_prices
       WHERE item_id = $1`,
      [itemId]
    );
    return res.rows;
  } finally {
    client.release();
  }
}

export async function setItemTierPrice(
  itemId: string,
  tierId: string,
  price: number
): Promise<ItemTierPrice> {
  await ensurePricingTables();
  const client = await pool.connect();
  try {
    const id = `itp_${itemId}_${tierId}`;
    const res = await client.query(
      `INSERT INTO item_tier_prices (id, item_id, tier_id, price, updated_at)
       VALUES ($1, $2, $3, $4, NOW())
       ON CONFLICT (item_id, tier_id) DO UPDATE
       SET price = EXCLUDED.price, updated_at = NOW()
       RETURNING id, item_id as "itemId", tier_id as "tierId", 
                 price::float as "price", created_at as "createdAt", updated_at as "updatedAt"`,
      [id, itemId, tierId, price]
    );
    return res.rows[0];
  } finally {
    client.release();
  }
}

export async function removeItemTierPrice(itemId: string, tierId: string): Promise<boolean> {
  await ensurePricingTables();
  const client = await pool.connect();
  try {
    const res = await client.query(
      'DELETE FROM item_tier_prices WHERE item_id = $1 AND tier_id = $2',
      [itemId, tierId]
    );
    return (res.rowCount || 0) > 0;
  } finally {
    client.release();
  }
}

// ==================== PROMOTIONS CRUD ====================

export async function getAllPromotions(): Promise<Promotion[]> {
  await ensurePricingTables();
  const client = await pool.connect();
  try {
    const res = await client.query(
      `SELECT id, name, code, scope, item_id as "itemId", category_id as "categoryId",
              discount_type as "discountType", discount_value::float as "discountValue",
              start_date::text as "startDate", end_date::text as "endDate",
              is_active as "isActive", created_at as "createdAt", updated_at as "updatedAt"
       FROM promotions
       ORDER BY start_date DESC`
    );
    return res.rows;
  } finally {
    client.release();
  }
}

export async function getPromotionById(id: string): Promise<Promotion | null> {
  await ensurePricingTables();
  const client = await pool.connect();
  try {
    const res = await client.query(
      `SELECT id, name, code, scope, item_id as "itemId", category_id as "categoryId",
              discount_type as "discountType", discount_value::float as "discountValue",
              start_date::text as "startDate", end_date::text as "endDate",
              is_active as "isActive", created_at as "createdAt", updated_at as "updatedAt"
       FROM promotions
       WHERE id = $1`,
      [id]
    );
    return res.rows[0] || null;
  } finally {
    client.release();
  }
}

export async function createPromotion(
  promo: Omit<Promotion, 'id' | 'createdAt' | 'updatedAt'> & { id?: string },
  userId: string = 'admin',
  userName: string = 'Administrator'
): Promise<Promotion> {
  await ensurePricingTables();
  const client = await pool.connect();
  try {
    const id = promo.id || `promo_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const code = promo.code ? promo.code.trim().toUpperCase() : null;

    const res = await client.query(
      `INSERT INTO promotions (id, name, code, scope, item_id, category_id, discount_type, discount_value, start_date, end_date, is_active)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
       RETURNING id, name, code, scope, item_id as "itemId", category_id as "categoryId",
                 discount_type as "discountType", discount_value::float as "discountValue",
                 start_date::text as "startDate", end_date::text as "endDate",
                 is_active as "isActive", created_at as "createdAt", updated_at as "updatedAt"`,
      [
        id,
        promo.name.trim(),
        code,
        promo.scope,
        promo.itemId || null,
        promo.categoryId || null,
        promo.discountType,
        promo.discountValue,
        promo.startDate,
        promo.endDate,
        promo.isActive ?? true,
      ]
    );

    const created = res.rows[0];
    await addAuditTrailEntry({
      userId,
      userName,
      tableName: 'promotions',
      recordId: id,
      action: 'INSERT',
      oldValue: null,
      newValue: created,
    });

    return created;
  } finally {
    client.release();
  }
}

export async function updatePromotion(
  id: string,
  promo: Partial<Promotion>,
  userId: string = 'admin',
  userName: string = 'Administrator'
): Promise<Promotion> {
  await ensurePricingTables();
  const client = await pool.connect();
  try {
    const existing = await getPromotionById(id);
    if (!existing) throw new Error(`Promotion "${id}" not found`);

    const name = promo.name !== undefined ? promo.name.trim() : existing.name;
    const code = promo.code !== undefined ? (promo.code ? promo.code.trim().toUpperCase() : null) : existing.code;
    const scope = promo.scope !== undefined ? promo.scope : existing.scope;
    const itemId = promo.itemId !== undefined ? promo.itemId : existing.itemId;
    const categoryId = promo.categoryId !== undefined ? promo.categoryId : existing.categoryId;
    const discountType = promo.discountType !== undefined ? promo.discountType : existing.discountType;
    const discountValue = promo.discountValue !== undefined ? promo.discountValue : existing.discountValue;
    const startDate = promo.startDate !== undefined ? promo.startDate : existing.startDate;
    const endDate = promo.endDate !== undefined ? promo.endDate : existing.endDate;
    const isActive = promo.isActive !== undefined ? promo.isActive : existing.isActive;

    const res = await client.query(
      `UPDATE promotions
       SET name = $1, code = $2, scope = $3, item_id = $4, category_id = $5,
           discount_type = $6, discount_value = $7, start_date = $8, end_date = $9,
           is_active = $10, updated_at = NOW()
       WHERE id = $11
       RETURNING id, name, code, scope, item_id as "itemId", category_id as "categoryId",
                 discount_type as "discountType", discount_value::float as "discountValue",
                 start_date::text as "startDate", end_date::text as "endDate",
                 is_active as "isActive", created_at as "createdAt", updated_at as "updatedAt"`,
      [name, code, scope, itemId, categoryId, discountType, discountValue, startDate, endDate, isActive, id]
    );

    const updated = res.rows[0];
    await addAuditTrailEntry({
      userId,
      userName,
      tableName: 'promotions',
      recordId: id,
      action: 'UPDATE',
      oldValue: existing,
      newValue: updated,
    });

    return updated;
  } finally {
    client.release();
  }
}

export async function deletePromotion(
  id: string,
  userId: string = 'admin',
  userName: string = 'Administrator'
): Promise<boolean> {
  await ensurePricingTables();
  const client = await pool.connect();
  try {
    const existing = await getPromotionById(id);
    if (!existing) return false;

    await client.query('DELETE FROM promotions WHERE id = $1', [id]);

    await addAuditTrailEntry({
      userId,
      userName,
      tableName: 'promotions',
      recordId: id,
      action: 'DELETE',
      oldValue: existing,
      newValue: null,
    });

    return true;
  } finally {
    client.release();
  }
}

// ==================== PRECEDENCE CALCULATION ENGINE ====================

/**
 * Calculates effective selling price following strict precedence rules:
 * 1. Active Promotional Price (Item -> Category -> Global)
 * 2. Item-Specific Tier Override Price
 * 3. Tier Discount / Markdown on Base Price
 * 4. Item Base Selling Price
 */
export async function calculateEffectivePrice(
  item: { id: string; price: number; category?: string },
  customerTierId?: string | null,
  transactionDate: Date | string = new Date()
): Promise<EffectivePriceBreakdown> {
  await ensurePricingTables();
  const client = await pool.connect();
  try {
    const basePrice = Number(item.price);
    const txDateStr = typeof transactionDate === 'string' 
      ? transactionDate.slice(0, 10) 
      : transactionDate.toISOString().slice(0, 10);

    // 1. CHECK ACTIVE PROMOTIONS (Highest Precedence)
    const promoRes = await client.query(
      `SELECT id, name, scope, discount_type as "discountType", discount_value::float as "discountValue"
       FROM promotions
       WHERE is_active = true
         AND start_date <= $1 AND end_date >= $1
         AND (
           (scope = 'ITEM' AND item_id = $2) OR
           (scope = 'CATEGORY' AND category_id = $3) OR
           (scope = 'GLOBAL')
         )
       ORDER BY 
         CASE scope WHEN 'ITEM' THEN 1 WHEN 'CATEGORY' THEN 2 ELSE 3 END,
         discount_value DESC
       LIMIT 1`,
      [txDateStr, item.id, item.category || '']
    );

    if (promoRes.rows.length > 0) {
      const promo = promoRes.rows[0];
      let promoPrice = basePrice;
      if (promo.discountType === 'PERCENTAGE') {
        promoPrice = basePrice * (1 - promo.discountValue / 100);
      } else {
        promoPrice = Math.max(0, basePrice - promo.discountValue);
      }
      promoPrice = Math.round(promoPrice * 100) / 100;

      return {
        basePrice,
        effectivePrice: promoPrice,
        appliedRule: 'PROMOTION',
        ruleDescription: `Promotional Pricing: ${promo.name} (${promo.discountType === 'PERCENTAGE' ? `${promo.discountValue}% off` : `Rs ${promo.discountValue} off`})`,
        savings: Math.max(0, Math.round((basePrice - promoPrice) * 100) / 100),
        promotionId: promo.id,
      };
    }

    // 2. CHECK ITEM-SPECIFIC TIER OVERRIDE
    if (customerTierId) {
      const overrideRes = await client.query(
        `SELECT price::float as price 
         FROM item_tier_prices 
         WHERE item_id = $1 AND tier_id = $2`,
        [item.id, customerTierId]
      );

      if (overrideRes.rows.length > 0) {
        const itemOverridePrice = Math.round(overrideRes.rows[0].price * 100) / 100;
        return {
          basePrice,
          effectivePrice: itemOverridePrice,
          appliedRule: 'ITEM_TIER_OVERRIDE',
          ruleDescription: `Item-specific tier override price`,
          savings: Math.max(0, Math.round((basePrice - itemOverridePrice) * 100) / 100),
          tierId: customerTierId,
        };
      }

      // 3. CHECK TIER DISCOUNT ON BASE PRICE
      const tierRes = await client.query(
        `SELECT id, name, discount_percentage::float as "discountPercentage", discount_type as "discountType"
         FROM pricing_tiers
         WHERE id = $1`,
        [customerTierId]
      );

      if (tierRes.rows.length > 0) {
        const tier = tierRes.rows[0];
        let tierPrice = basePrice;
        if (tier.discountType === 'PERCENTAGE') {
          tierPrice = basePrice * (1 - tier.discountPercentage / 100);
        } else if (tier.discountType === 'FIXED_MARKDOWN') {
          tierPrice = Math.max(0, basePrice - tier.discountPercentage);
        } else if (tier.discountType === 'FIXED_MARKUP') {
          tierPrice = basePrice + tier.discountPercentage;
        }
        tierPrice = Math.round(tierPrice * 100) / 100;

        return {
          basePrice,
          effectivePrice: tierPrice,
          appliedRule: 'TIER_DISCOUNT',
          ruleDescription: `${tier.name} Tier Discount (${tier.discountPercentage}% ${tier.discountType === 'PERCENTAGE' ? 'off' : ''})`,
          savings: Math.max(0, Math.round((basePrice - tierPrice) * 100) / 100),
          tierId: tier.id,
        };
      }
    }

    // 4. BASE PRICE FALLBACK
    return {
      basePrice,
      effectivePrice: basePrice,
      appliedRule: 'BASE_PRICE',
      ruleDescription: 'Standard base selling price',
      savings: 0,
    };
  } finally {
    client.release();
  }
}
