import { pool } from '../db';
import type { UOMConversion } from '@/lib/types';

export const getUOMConversionsByMedicineId = async (medicineId: string): Promise<UOMConversion[]> => {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT id, medicine_id as "medicineId", base_uom as "baseUom", package_uom as "packageUom", conversion_factor as "conversionFactor", created_at as "createdAt"
       FROM uom_conversions
       WHERE medicine_id = $1
       ORDER BY id ASC`,
      [medicineId]
    );
    return result.rows;
  } finally {
    client.release();
  }
};

export const getAllUOMConversions = async (): Promise<UOMConversion[]> => {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT id, medicine_id as "medicineId", base_uom as "baseUom", package_uom as "packageUom", conversion_factor as "conversionFactor", created_at as "createdAt"
       FROM uom_conversions
       ORDER BY id ASC`
    );
    return result.rows;
  } finally {
    client.release();
  }
};

export const createUOMConversion = async (conversion: Omit<UOMConversion, 'id' | 'createdAt'>): Promise<UOMConversion> => {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `INSERT INTO uom_conversions (medicine_id, base_uom, package_uom, conversion_factor)
       VALUES ($1, $2, $3, $4)
       RETURNING id, medicine_id as "medicineId", base_uom as "baseUom", package_uom as "packageUom", conversion_factor as "conversionFactor", created_at as "createdAt"`,
      [conversion.medicineId, conversion.baseUom, conversion.packageUom, conversion.conversionFactor]
    );
    return result.rows[0];
  } finally {
    client.release();
  }
};

export const deleteUOMConversion = async (id: number): Promise<boolean> => {
  const client = await pool.connect();
  try {
    const result = await client.query('DELETE FROM uom_conversions WHERE id = $1', [id]);
    return (result.rowCount || 0) > 0;
  } finally {
    client.release();
  }
};

export const setMedicineUOMConversions = async (
  medicineId: string, 
  conversions: Array<{ baseUom: string; packageUom: string; conversionFactor: number }>
): Promise<UOMConversion[]> => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('DELETE FROM uom_conversions WHERE medicine_id = $1', [medicineId]);
    
    const created: UOMConversion[] = [];
    for (const conv of conversions) {
      if (conv.baseUom && conv.packageUom && conv.conversionFactor > 0) {
        const result = await client.query(
          `INSERT INTO uom_conversions (medicine_id, base_uom, package_uom, conversion_factor)
           VALUES ($1, $2, $3, $4)
           RETURNING id, medicine_id as "medicineId", base_uom as "baseUom", package_uom as "packageUom", conversion_factor as "conversionFactor", created_at as "createdAt"`,
          [medicineId, conv.baseUom, conv.packageUom, conv.conversionFactor]
        );
        created.push(result.rows[0]);
      }
    }
    await client.query('COMMIT');
    return created;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};
