import { NextResponse } from 'next/server';
import { pool } from '@/lib/db';
import { withAuth } from '@/lib/auth-middleware';

/**
 * Saved Opening Stock entries
 *  GET   → every OPENING_STOCK movement joined with its item + batch
 *  PATCH → Excel-style single-cell edit { movementId, field, value }
 *          field: quantity | costPrice | sellingPrice | batchNumber | expiryDate
 *          Quantity edits move item stock & batch stock by the same delta.
 */

const SELECT_ENTRIES = `
  SELECT m.id                         AS "movementId",
         i.id                         AS "itemId",
         i.item_code                  AS "itemCode",
         i.name,
         i.category,
         COALESCE(m.uom, i.unit)      AS unit,
         m.batch_id                   AS "batchId",
         b.batch_number               AS "batchNumber",
         TO_CHAR(b.expiry_date, 'YYYY-MM-DD') AS "expiryDate",
         m.quantity::float            AS quantity,
         COALESCE(b.quantity, i.stock)::float AS "currentStock",
         COALESCE(m.cost_price, i.cost_price, 0)::float AS "costPrice",
         COALESCE(i.price, m.selling_price, 0)::float   AS "sellingPrice",
         m.created_at                 AS "createdAt"
  FROM stock_movements m
  JOIN items i ON i.id = m.medicine_id
  LEFT JOIN batch_inventory b ON b.id = m.batch_id
  WHERE m.reference_type = 'OPENING_STOCK'
`;

export const GET = withAuth(
  async () => {
    const res = await pool.query(`${SELECT_ENTRIES} ORDER BY i.name ASC, m.id ASC`);
    return NextResponse.json({ success: true, data: res.rows });
  },
  { permission: { module: 'inventory', action: 'view' } }
);

export const PATCH = withAuth(
  async (request: Request) => {
    const { movementId, field, value } = await request.json().catch(() => ({}));
    if (!movementId || !field) {
      return NextResponse.json({ success: false, error: 'movementId and field are required' }, { status: 400 });
    }

    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const cur = await client.query(
        `SELECT m.*, b.quantity AS batch_qty FROM stock_movements m
         LEFT JOIN batch_inventory b ON b.id = m.batch_id
         WHERE m.id = $1 AND m.reference_type = 'OPENING_STOCK' FOR UPDATE OF m`,
        [movementId]
      );
      const m = cur.rows[0];
      if (!m) throw new HttpError(404, 'Opening stock entry not found');

      switch (field) {
        case 'quantity': {
          const newQty = Number(value);
          if (!Number.isInteger(newQty) || newQty < 0) throw new HttpError(400, 'Quantity must be a whole number (0 or more)');
          const delta = newQty - Number(m.quantity);
          if (delta !== 0) {
            if (m.batch_id != null && Number(m.batch_qty) + delta < 0) {
              throw new HttpError(
                400,
                `Cannot reduce below stock already sold. Current stock is ${Number(m.batch_qty)}, so opening can go down by at most ${Number(m.batch_qty)}.`
              );
            }
            await client.query(`UPDATE stock_movements SET quantity = $1 WHERE id = $2`, [newQty, movementId]);
            if (m.batch_id != null) {
              await client.query(`UPDATE batch_inventory SET quantity = quantity + $1 WHERE id = $2`, [delta, m.batch_id]);
            }
            await client.query(`UPDATE items SET stock = GREATEST(stock + $1, 0), updated_at = NOW() WHERE id = $2`, [delta, m.medicine_id]);
          }
          break;
        }
        case 'costPrice': {
          const cost = Number(value);
          if (!Number.isFinite(cost) || cost < 0) throw new HttpError(400, 'Cost price must be 0 or more');
          await client.query(`UPDATE stock_movements SET cost_price = $1 WHERE id = $2`, [cost, movementId]);
          if (m.batch_id != null) await client.query(`UPDATE batch_inventory SET cost_price = $1 WHERE id = $2`, [cost, m.batch_id]);
          await client.query(`UPDATE items SET cost_price = $1, updated_at = NOW() WHERE id = $2`, [cost, m.medicine_id]);
          break;
        }
        case 'sellingPrice': {
          const price = Number(value);
          if (!Number.isFinite(price) || price < 0) throw new HttpError(400, 'Selling price must be 0 or more');
          await client.query(`UPDATE stock_movements SET selling_price = $1 WHERE id = $2`, [price, movementId]);
          await client.query(`UPDATE items SET price = $1, updated_at = NOW() WHERE id = $2`, [price, m.medicine_id]);
          break;
        }
        case 'batchNumber': {
          if (m.batch_id == null) throw new HttpError(400, 'This entry has no batch');
          await client.query(`UPDATE batch_inventory SET batch_number = $1 WHERE id = $2`, [String(value ?? '').trim(), m.batch_id]);
          break;
        }
        case 'expiryDate': {
          if (m.batch_id == null) throw new HttpError(400, 'This entry has no batch');
          const v = value ? String(value) : null;
          if (v && !/^\d{4}-\d{2}-\d{2}$/.test(v)) throw new HttpError(400, 'Expiry must be YYYY-MM-DD');
          await client.query(`UPDATE batch_inventory SET expiry_date = $1 WHERE id = $2`, [v, m.batch_id]);
          break;
        }
        default:
          throw new HttpError(400, `Field "${field}" is not editable`);
      }

      const fresh = await client.query(`${SELECT_ENTRIES} AND m.id = $1`, [movementId]);
      await client.query('COMMIT');
      return NextResponse.json({ success: true, data: fresh.rows[0] });
    } catch (err: any) {
      await client.query('ROLLBACK').catch(() => undefined);
      const status = err instanceof HttpError ? err.status : 500;
      if (status === 500) console.error('Opening stock edit failed:', err);
      return NextResponse.json({ success: false, error: err.message }, { status });
    } finally {
      client.release();
    }
  },
  { permission: { module: 'inventory', action: 'edit' } }
);

class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}
