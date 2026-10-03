// This file should only be imported in API routes (server-side)
// Do not import this file in client components

import { pool } from '../db';
import type { Location } from '@/lib/types';
import { recordInventoryMovement } from './inventory-engine';

// Get all locations
export const getAllLocations = async (): Promise<Location[]> => {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT id, name, address, contact_person as "contactPerson", phone, email, is_active as "isActive", tax_rate as "taxRate", created_at as "createdAt" 
       FROM locations 
       ORDER BY name`
    );
    return result.rows;
  } finally {
    client.release();
  }
};

// Get location by ID
export const getLocationById = async (id: string): Promise<Location | null> => {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT id, name, address, contact_person as "contactPerson", phone, email, is_active as "isActive", tax_rate as "taxRate", created_at as "createdAt" 
       FROM locations 
       WHERE id = $1`,
      [id]
    );
    return result.rows.length > 0 ? result.rows[0] : null;
  } finally {
    client.release();
  }
};

// Create a new location
export const createLocation = async (location: Omit<Location, 'id'> & { id?: string }): Promise<Location> => {
  const client = await pool.connect();
  try {
    const id = location.id || `loc-${Date.now()}`;
    
    const result = await client.query(
      `INSERT INTO locations (id, name, address, contact_person, phone, email, is_active, tax_rate)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id, name, address, contact_person as "contactPerson", phone, email, is_active as "isActive", tax_rate as "taxRate", created_at as "createdAt"`,
      [
        id,
        location.name,
        location.address,
        location.contactPerson,
        location.phone,
        location.email,
        location.isActive !== undefined ? location.isActive : true,
        location.taxRate !== undefined && location.taxRate !== null ? Number(location.taxRate) : null
      ]
    );
    
    return result.rows[0];
  } finally {
    client.release();
  }
};

// Update a location
export const updateLocation = async (location: Location): Promise<Location> => {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `UPDATE locations 
       SET name = $1, address = $2, contact_person = $3, phone = $4, email = $5, is_active = $6, tax_rate = $7
       WHERE id = $8
       RETURNING id, name, address, contact_person as "contactPerson", phone, email, is_active as "isActive", tax_rate as "taxRate", created_at as "createdAt"`,
      [
        location.name,
        location.address,
        location.contactPerson,
        location.phone,
        location.email,
        location.isActive,
        location.taxRate !== undefined && location.taxRate !== null ? Number(location.taxRate) : null,
        location.id
      ]
    );
    
    return result.rows[0];
  } finally {
    client.release();
  }
};

// Delete a location
export const deleteLocation = async (id: string): Promise<boolean> => {
  const client = await pool.connect();
  try {
    const result = await client.query('DELETE FROM locations WHERE id = $1', [id]);
    return (result.rowCount || 0) > 0;
  } finally {
    client.release();
  }
};

// Get active locations only
export const getActiveLocations = async (): Promise<Location[]> => {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT id, name, address, contact_person as "contactPerson", phone, email, is_active as "isActive", tax_rate as "taxRate", created_at as "createdAt" 
       FROM locations 
       WHERE is_active = true
       ORDER BY name`
    );
    return result.rows;
  } finally {
    client.release();
  }
};

// Get stock by location
export const getStockByLocation = async (locationId: string): Promise<any[]> => {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT m.id, m.name, m.nepali_name, m.stock, m.unit, m.batch
       FROM medicines m
       WHERE m.location = $1
       ORDER BY m.name`,
      [locationId]
    );
    return result.rows;
  } finally {
    client.release();
  }
};

/**
 * Transfer stock between locations/shelves.
 * NOTE (Deployment Model A):
 * This deployment is single-store per installation with internal shelves/racks/storage locations.
 * items.stock tracks total inventory; transferStock generates audited TRANSFER_OUT and TRANSFER_IN
 * stock_movements records, verifies fiscal period lock, and updates batch_inventory locations,
 * keeping overall item stock balanced.
 */
export const transferStock = async (
  medicineId: string,
  fromLocation: string,
  toLocation: string,
  quantity: number,
  userId: string
): Promise<boolean> => {
  if (quantity <= 0) {
    throw new Error('Transfer quantity must be greater than 0');
  }
  if (fromLocation === toLocation) {
    throw new Error('Source and destination locations cannot be the same');
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    
    // 1. Acquire row lock on the item
    const itemRes = await client.query(
      `SELECT id, name, stock, location FROM items WHERE id = $1 FOR UPDATE`,
      [medicineId]
    );
    
    if (itemRes.rows.length === 0) {
      throw new Error(`Item not found: ${medicineId}`);
    }
    
    const currentStock = Number(itemRes.rows[0].stock) || 0;
    if (currentStock < quantity) {
      throw new Error(`Insufficient stock for transfer. Available: ${currentStock}, Requested: ${quantity}`);
    }

    const transferRef = `TRF-${Date.now().toString().slice(-6)}`;

    // 2. Outgoing movement at source location (validates period lock, decrements batch at fromLocation)
    const outResult = await recordInventoryMovement({
      itemId: medicineId,
      movementType: 'TRANSFER_OUT',
      quantity,
      location: fromLocation,
      referenceType: 'TRANSFER',
      referenceId: transferRef,
      notes: `Location transfer to ${toLocation}`,
      performedBy: userId || 'SYSTEM',
      userId: userId || 'SYSTEM',
    }, client);

    // 3. Incoming movement at destination location (increments/creates batch at toLocation)
    await recordInventoryMovement({
      itemId: medicineId,
      movementType: 'TRANSFER_IN',
      quantity,
      location: toLocation,
      batchNumber: outResult.batchNumber || undefined,
      referenceType: 'TRANSFER',
      referenceId: transferRef,
      notes: `Location transfer from ${fromLocation}`,
      performedBy: userId || 'SYSTEM',
      userId: userId || 'SYSTEM',
    }, client);

    // 4. Update items.location to reflect the primary/majority stock location
    await client.query(
      `UPDATE items 
       SET location = COALESCE(
         (SELECT location FROM batch_inventory WHERE medicine_id = $1 AND quantity > 0 GROUP BY location ORDER BY SUM(quantity) DESC LIMIT 1),
         $2
       ) 
       WHERE id = $1`,
      [medicineId, toLocation]
    );

    await client.query('COMMIT');
    return true;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};