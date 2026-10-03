import { pool } from '@/lib/db';

// Extended customer interface with loyalty program fields
export interface Customer {
  id: string;
  name: string;
  contact: string;
  address: string;
  email: string;
  phone: string;
  dateOfBirth: Date;
  gender: string;
  membershipType: 'regular' | 'silver' | 'gold' | 'platinum';
  loyaltyPoints: number;
  totalPurchases: number;
  totalSpent: number;
  lastPurchaseDate: Date;
  creditLimit: number;
  currentBalance: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// Loyalty tier interface
export interface LoyaltyTier {
  id: string;
  name: string;
  minSpent: number;
  minPurchases: number;
  discountRate: number; // Percentage discount
  pointsMultiplier: number; // Points earned per rupee spent
  benefits: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// Customer transaction interface
export interface CustomerTransaction {
  id: string;
  customerId: string;
  transactionType: 'purchase' | 'redemption' | 'adjustment';
  amount: number;
  points: number;
  balanceAfter: number;
  referenceId: string; // Invoice ID or other reference
  notes: string;
  createdAt: Date;
}

// Get all customers with extended information
export async function getAllCustomersExtended(): Promise<Customer[]> {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT id, name, contact, address, email, phone, date_of_birth as "dateOfBirth", 
              gender, membership_type as "membershipType", loyalty_points as "loyaltyPoints", 
              total_purchases as "totalPurchases", total_spent as "totalSpent", 
              last_purchase_date as "lastPurchaseDate", credit_limit as "creditLimit", 
              current_balance as "currentBalance", is_active as "isActive", 
              created_at as "createdAt", updated_at as "updatedAt"
       FROM customers 
       ORDER BY name`
    );
    
    return result.rows.map(row => ({
      ...row,
      dateOfBirth: row.dateOfBirth ? new Date(row.dateOfBirth) : new Date(),
      lastPurchaseDate: row.lastPurchaseDate ? new Date(row.lastPurchaseDate) : new Date(),
      loyaltyPoints: parseInt(row.loyaltyPoints || 0),
      totalPurchases: parseInt(row.totalPurchases || 0),
      totalSpent: parseFloat(row.totalSpent || 0),
      creditLimit: parseFloat(row.creditLimit || 0),
      currentBalance: parseFloat(row.currentBalance || 0),
      createdAt: new Date(row.createdAt),
      updatedAt: new Date(row.updatedAt)
    }));
  } finally {
    client.release();
  }
}

// Get customer by ID with extended information
export async function getCustomerByIdExtended(id: string): Promise<Customer | null> {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT id, name, contact, address, email, phone, date_of_birth as "dateOfBirth", 
              gender, membership_type as "membershipType", loyalty_points as "loyaltyPoints", 
              total_purchases as "totalPurchases", total_spent as "totalSpent", 
              last_purchase_date as "lastPurchaseDate", credit_limit as "creditLimit", 
              current_balance as "currentBalance", is_active as "isActive", 
              created_at as "createdAt", updated_at as "updatedAt"
       FROM customers 
       WHERE id = $1`,
      [id]
    );
    
    if (result.rows.length === 0) return null;
    
    const row = result.rows[0];
    return {
      ...row,
      dateOfBirth: row.dateOfBirth ? new Date(row.dateOfBirth) : new Date(),
      lastPurchaseDate: row.lastPurchaseDate ? new Date(row.lastPurchaseDate) : new Date(),
      loyaltyPoints: parseInt(row.loyaltyPoints || 0),
      totalPurchases: parseInt(row.totalPurchases || 0),
      totalSpent: parseFloat(row.totalSpent || 0),
      creditLimit: parseFloat(row.creditLimit || 0),
      currentBalance: parseFloat(row.currentBalance || 0),
      createdAt: new Date(row.createdAt),
      updatedAt: new Date(row.updatedAt)
    };
  } finally {
    client.release();
  }
}

// Create a new customer with extended information
export async function createCustomerExtended(customer: Omit<Customer, 'id' | 'createdAt' | 'updatedAt'>): Promise<Customer> {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `INSERT INTO customers (name, contact, address, email, phone, date_of_birth, gender, 
                             membership_type, loyalty_points, total_purchases, total_spent, 
                             last_purchase_date, credit_limit, current_balance, is_active)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
       RETURNING id, name, contact, address, email, phone, date_of_birth as "dateOfBirth", 
                gender, membership_type as "membershipType", loyalty_points as "loyaltyPoints", 
                total_purchases as "totalPurchases", total_spent as "totalSpent", 
                last_purchase_date as "lastPurchaseDate", credit_limit as "creditLimit", 
                current_balance as "currentBalance", is_active as "isActive", 
                created_at as "createdAt", updated_at as "updatedAt"`,
      [
        customer.name,
        customer.contact,
        customer.address,
        customer.email,
        customer.phone,
        customer.dateOfBirth,
        customer.gender,
        customer.membershipType,
        customer.loyaltyPoints,
        customer.totalPurchases,
        customer.totalSpent,
        customer.lastPurchaseDate,
        customer.creditLimit,
        customer.currentBalance,
        customer.isActive
      ]
    );
    
    const row = result.rows[0];
    return {
      ...row,
      dateOfBirth: row.dateOfBirth ? new Date(row.dateOfBirth) : new Date(),
      lastPurchaseDate: row.lastPurchaseDate ? new Date(row.lastPurchaseDate) : new Date(),
      loyaltyPoints: parseInt(row.loyaltyPoints || 0),
      totalPurchases: parseInt(row.totalPurchases || 0),
      totalSpent: parseFloat(row.totalSpent || 0),
      creditLimit: parseFloat(row.creditLimit || 0),
      currentBalance: parseFloat(row.currentBalance || 0),
      createdAt: new Date(row.createdAt),
      updatedAt: new Date(row.updatedAt)
    };
  } finally {
    client.release();
  }
}

// Update customer with extended information
export async function updateCustomerExtended(id: string, customer: Partial<Omit<Customer, 'id' | 'createdAt' | 'updatedAt'>>): Promise<Customer | null> {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `UPDATE customers 
       SET name = COALESCE($1, name),
           contact = COALESCE($2, contact),
           address = COALESCE($3, address),
           email = COALESCE($4, email),
           phone = COALESCE($5, phone),
           date_of_birth = COALESCE($6, date_of_birth),
           gender = COALESCE($7, gender),
           membership_type = COALESCE($8, membership_type),
           loyalty_points = COALESCE($9, loyalty_points),
           total_purchases = COALESCE($10, total_purchases),
           total_spent = COALESCE($11, total_spent),
           last_purchase_date = COALESCE($12, last_purchase_date),
           credit_limit = COALESCE($13, credit_limit),
           current_balance = COALESCE($14, current_balance),
           is_active = COALESCE($15, is_active),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $16
       RETURNING id, name, contact, address, email, phone, date_of_birth as "dateOfBirth", 
                gender, membership_type as "membershipType", loyalty_points as "loyaltyPoints", 
                total_purchases as "totalPurchases", total_spent as "totalSpent", 
                last_purchase_date as "lastPurchaseDate", credit_limit as "creditLimit", 
                current_balance as "currentBalance", is_active as "isActive", 
                created_at as "createdAt", updated_at as "updatedAt"`,
      [
        customer.name,
        customer.contact,
        customer.address,
        customer.email,
        customer.phone,
        customer.dateOfBirth,
        customer.gender,
        customer.membershipType,
        customer.loyaltyPoints,
        customer.totalPurchases,
        customer.totalSpent,
        customer.lastPurchaseDate,
        customer.creditLimit,
        customer.currentBalance,
        customer.isActive,
        id
      ]
    );
    
    if (result.rows.length === 0) return null;
    
    const row = result.rows[0];
    return {
      ...row,
      dateOfBirth: row.dateOfBirth ? new Date(row.dateOfBirth) : new Date(),
      lastPurchaseDate: row.lastPurchaseDate ? new Date(row.lastPurchaseDate) : new Date(),
      loyaltyPoints: parseInt(row.loyaltyPoints || 0),
      totalPurchases: parseInt(row.totalPurchases || 0),
      totalSpent: parseFloat(row.totalSpent || 0),
      creditLimit: parseFloat(row.creditLimit || 0),
      currentBalance: parseFloat(row.currentBalance || 0),
      createdAt: new Date(row.createdAt),
      updatedAt: new Date(row.updatedAt)
    };
  } finally {
    client.release();
  }
}

// Get all loyalty tiers
export async function getAllLoyaltyTiers(): Promise<LoyaltyTier[]> {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT id, name, min_spent as "minSpent", min_purchases as "minPurchases", 
              discount_rate as "discountRate", points_multiplier as "pointsMultiplier", 
              benefits, is_active as "isActive", created_at as "createdAt", updated_at as "updatedAt"
       FROM loyalty_tiers 
       ORDER BY min_spent`
    );
    
    return result.rows.map(row => ({
      ...row,
      minSpent: parseFloat(row.minSpent || 0),
      minPurchases: parseInt(row.minPurchases || 0),
      discountRate: parseFloat(row.discountRate || 0),
      pointsMultiplier: parseFloat(row.pointsMultiplier || 1),
      createdAt: new Date(row.createdAt),
      updatedAt: new Date(row.updatedAt)
    }));
  } finally {
    client.release();
  }
}

// Get loyalty tier by ID
export async function getLoyaltyTierById(id: string): Promise<LoyaltyTier | null> {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT id, name, min_spent as "minSpent", min_purchases as "minPurchases", 
              discount_rate as "discountRate", points_multiplier as "pointsMultiplier", 
              benefits, is_active as "isActive", created_at as "createdAt", updated_at as "updatedAt"
       FROM loyalty_tiers 
       WHERE id = $1`,
      [id]
    );
    
    if (result.rows.length === 0) return null;
    
    const row = result.rows[0];
    return {
      ...row,
      minSpent: parseFloat(row.minSpent || 0),
      minPurchases: parseInt(row.minPurchases || 0),
      discountRate: parseFloat(row.discountRate || 0),
      pointsMultiplier: parseFloat(row.pointsMultiplier || 1),
      createdAt: new Date(row.createdAt),
      updatedAt: new Date(row.updatedAt)
    };
  } finally {
    client.release();
  }
}

// Create a new loyalty tier
export async function createLoyaltyTier(tier: Omit<LoyaltyTier, 'id' | 'createdAt' | 'updatedAt'>): Promise<LoyaltyTier> {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `INSERT INTO loyalty_tiers (name, min_spent, min_purchases, discount_rate, points_multiplier, benefits, is_active)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, name, min_spent as "minSpent", min_purchases as "minPurchases", 
                discount_rate as "discountRate", points_multiplier as "pointsMultiplier", 
                benefits, is_active as "isActive", created_at as "createdAt", updated_at as "updatedAt"`,
      [
        tier.name,
        tier.minSpent,
        tier.minPurchases,
        tier.discountRate,
        tier.pointsMultiplier,
        tier.benefits,
        tier.isActive
      ]
    );
    
    const row = result.rows[0];
    return {
      ...row,
      minSpent: parseFloat(row.minSpent || 0),
      minPurchases: parseInt(row.minPurchases || 0),
      discountRate: parseFloat(row.discountRate || 0),
      pointsMultiplier: parseFloat(row.pointsMultiplier || 1),
      createdAt: new Date(row.createdAt),
      updatedAt: new Date(row.updatedAt)
    };
  } finally {
    client.release();
  }
}

// Update loyalty tier
export async function updateLoyaltyTier(id: string, tier: Partial<Omit<LoyaltyTier, 'id' | 'createdAt' | 'updatedAt'>>): Promise<LoyaltyTier | null> {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `UPDATE loyalty_tiers 
       SET name = COALESCE($1, name),
           min_spent = COALESCE($2, min_spent),
           min_purchases = COALESCE($3, min_purchases),
           discount_rate = COALESCE($4, discount_rate),
           points_multiplier = COALESCE($5, points_multiplier),
           benefits = COALESCE($6, benefits),
           is_active = COALESCE($7, is_active),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $8
       RETURNING id, name, min_spent as "minSpent", min_purchases as "minPurchases", 
                discount_rate as "discountRate", points_multiplier as "pointsMultiplier", 
                benefits, is_active as "isActive", created_at as "createdAt", updated_at as "updatedAt"`,
      [
        tier.name,
        tier.minSpent,
        tier.minPurchases,
        tier.discountRate,
        tier.pointsMultiplier,
        tier.benefits,
        tier.isActive,
        id
      ]
    );
    
    if (result.rows.length === 0) return null;
    
    const row = result.rows[0];
    return {
      ...row,
      minSpent: parseFloat(row.minSpent || 0),
      minPurchases: parseInt(row.minPurchases || 0),
      discountRate: parseFloat(row.discountRate || 0),
      pointsMultiplier: parseFloat(row.pointsMultiplier || 1),
      createdAt: new Date(row.createdAt),
      updatedAt: new Date(row.updatedAt)
    };
  } finally {
    client.release();
  }
}

// Get customer transactions
export async function getCustomerTransactions(customerId: string): Promise<CustomerTransaction[]> {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT id, customer_id as "customerId", transaction_type as "transactionType", 
              amount, points, balance_after as "balanceAfter", reference_id as "referenceId", 
              notes, created_at as "createdAt"
       FROM customer_transactions 
       WHERE customer_id = $1
       ORDER BY created_at DESC`,
      [customerId]
    );
    
    return result.rows.map(row => ({
      ...row,
      amount: parseFloat(row.amount || 0),
      points: parseInt(row.points || 0),
      balanceAfter: parseInt(row.balanceAfter || 0),
      createdAt: new Date(row.createdAt)
    }));
  } finally {
    client.release();
  }
}

// Add customer transaction
export async function addCustomerTransaction(transaction: Omit<CustomerTransaction, 'id' | 'createdAt'>): Promise<CustomerTransaction> {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `INSERT INTO customer_transactions (customer_id, transaction_type, amount, points, 
                                        balance_after, reference_id, notes)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, customer_id as "customerId", transaction_type as "transactionType", 
                amount, points, balance_after as "balanceAfter", reference_id as "referenceId", 
                notes, created_at as "createdAt"`,
      [
        transaction.customerId,
        transaction.transactionType,
        transaction.amount,
        transaction.points,
        transaction.balanceAfter,
        transaction.referenceId,
        transaction.notes
      ]
    );
    
    const row = result.rows[0];
    return {
      ...row,
      amount: parseFloat(row.amount || 0),
      points: parseInt(row.points || 0),
      balanceAfter: parseInt(row.balanceAfter || 0),
      createdAt: new Date(row.createdAt)
    };
  } finally {
    client.release();
  }
}

// Update customer loyalty points and purchase history
export async function updateCustomerLoyalty(customerId: string, amount: number, isPurchase: boolean = true): Promise<boolean> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    
    // Get customer current data
    const customerResult = await client.query(
      `SELECT loyalty_points as "loyaltyPoints", total_purchases as "totalPurchases", 
              total_spent as "totalSpent", membership_type as "membershipType"
       FROM customers 
       WHERE id = $1`,
      [customerId]
    );
    
    if (customerResult.rows.length === 0) {
      throw new Error('Customer not found');
    }
    
    const customer = customerResult.rows[0];
    let loyaltyPoints = parseInt(customer.loyaltyPoints || 0);
    let totalPurchases = parseInt(customer.totalPurchases || 0);
    let totalSpent = parseFloat(customer.totalSpent || 0);
    let membershipType = customer.membershipType;
    
    // Get loyalty tiers
    const tiers = await getAllLoyaltyTiers();
    
    if (isPurchase) {
      // For purchases, add points and update purchase history
      totalPurchases += 1;
      totalSpent += amount;
      
      // Find applicable tier for points calculation
      let pointsMultiplier = 1;
      for (const tier of tiers) {
        if (tier.isActive && totalSpent >= tier.minSpent) {
          pointsMultiplier = tier.pointsMultiplier;
        }
      }
      
      // Add loyalty points (1 point per rupee spent, multiplied by tier multiplier)
      const pointsToAdd = Math.floor(amount * pointsMultiplier);
      loyaltyPoints += pointsToAdd;
      
      // Update membership type based on total spent
      for (const tier of tiers) {
        if (tier.isActive && totalSpent >= tier.minSpent) {
          membershipType = tier.name.toLowerCase() as any;
        }
      }
      
      // Add transaction record
      await addCustomerTransaction({
        customerId,
        transactionType: 'purchase',
        amount,
        points: pointsToAdd,
        balanceAfter: loyaltyPoints,
        referenceId: '', // Would be invoice ID in real implementation
        notes: `Purchase of Rs. ${amount.toFixed(2)}`
      });
    } else {
      // For redemptions, subtract points
      loyaltyPoints -= amount; // amount represents points to redeem
      
      // Add transaction record
      await addCustomerTransaction({
        customerId,
        transactionType: 'redemption',
        amount,
        points: -amount,
        balanceAfter: loyaltyPoints,
        referenceId: '',
        notes: `Redemption of ${amount} points`
      });
    }
    
    // Update customer record
    await client.query(
      `UPDATE customers 
       SET loyalty_points = $1, total_purchases = $2, total_spent = $3, 
           membership_type = $4, last_purchase_date = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
       WHERE id = $5`,
      [loyaltyPoints, totalPurchases, totalSpent, membershipType, customerId]
    );
    
    await client.query('COMMIT');
    return true;
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error updating customer loyalty:', error);
    return false;
  } finally {
    client.release();
  }
}