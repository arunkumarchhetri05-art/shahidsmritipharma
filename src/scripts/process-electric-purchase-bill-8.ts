import { pool } from '../lib/db';
import { createPurchaseOrder } from '../lib/db/purchase-orders';

interface BillLineItem {
  particularsOnBill: string;
  itemCode: string;
  itemId: string;
  name: string;
  category: string;
  unit: string;
  quantity: number;
  rate: number;
  amount: number;
  marginPercent: number;
  sellingPrice: number;
  isNew?: boolean;
  description?: string;
}

export const BILL_ITEMS_8: BillLineItem[] = [
  {
    particularsOnBill: '3X8 Foot light (WH)',
    itemCode: 'ELEC-155',
    itemId: 'item-elec-155',
    name: 'Foot Light 3x8 White',
    category: 'Lighting & Bulbs',
    unit: 'piece',
    quantity: 5,
    rate: 380,
    amount: 1900,
    marginPercent: 25,
    sellingPrice: 475.00,
    isNew: true,
    description: '3x8 inch recessed LED step/foot light (White)',
  },
  {
    particularsOnBill: 'Down light (Updown)',
    itemCode: 'ELEC-156',
    itemId: 'item-elec-156',
    name: 'Up-Down Light Fixture',
    category: 'Lighting & Bulbs',
    unit: 'piece',
    quantity: 6,
    rate: 520,
    amount: 3120,
    marginPercent: 25,
    sellingPrice: 650.00,
    isNew: true,
    description: 'Dual-emission up-and-down architectural wall light',
  },
  {
    particularsOnBill: '3 step updown light',
    itemCode: 'ELEC-157',
    itemId: 'item-elec-157',
    name: '3-Step Up-Down Light',
    category: 'Lighting & Bulbs',
    unit: 'piece',
    quantity: 6,
    rate: 750,
    amount: 4500,
    marginPercent: 25,
    sellingPrice: 937.50,
    isNew: true,
    description: '3-Step multi-beam decorative up-down LED wall light',
  },
  {
    particularsOnBill: '2 updown light',
    itemCode: 'ELEC-158',
    itemId: 'item-elec-158',
    name: '2-Beam Up-Down Light',
    category: 'Lighting & Bulbs',
    unit: 'piece',
    quantity: 6,
    rate: 800,
    amount: 4800,
    marginPercent: 25,
    sellingPrice: 1000.00,
    isNew: true,
    description: '2-Way heavy duty decorative up-down LED fixture',
  },
  {
    particularsOnBill: 'केबल टाई (150 mm)',
    itemCode: 'ELEC-102',
    itemId: 'item-elec-102',
    name: 'Cable Ties 150mm',
    category: 'Electrical Supplies',
    unit: 'pack',
    quantity: 1,
    rate: 120,
    amount: 120,
    marginPercent: 25,
    sellingPrice: 150.00,
    isNew: false,
    description: 'Nylon self-locking wire cable ties 150mm (Pack of 100)',
  },
  {
    particularsOnBill: 'केबल टाई (250 mm)',
    itemCode: 'ELEC-154',
    itemId: 'item-elec-154',
    name: 'Cable Ties 250mm',
    category: 'Electrical Supplies',
    unit: 'pack',
    quantity: 1,
    rate: 260,
    amount: 260,
    marginPercent: 25,
    sellingPrice: 325.00,
    isNew: true,
    description: 'Nylon self-locking wire cable ties 250mm (Pack of 100)',
  },
  {
    particularsOnBill: '25 mm Fixable पाइप',
    itemCode: 'ELEC-159',
    itemId: 'item-elec-159',
    name: 'Flexible Pipe 25mm',
    category: 'Conduit & Boxes',
    unit: 'roll',
    quantity: 1,
    rate: 690,
    amount: 690,
    marginPercent: 30,
    sellingPrice: 897.00,
    isNew: true,
    description: '25mm flexible PVC electrical conduit pipe roll',
  },
  {
    particularsOnBill: '20 mm Fixable पाइप',
    itemCode: 'ELEC-160',
    itemId: 'item-elec-160',
    name: 'Flexible Pipe 20mm',
    category: 'Conduit & Boxes',
    unit: 'roll',
    quantity: 1,
    rate: 590,
    amount: 590,
    marginPercent: 30,
    sellingPrice: 767.00,
    isNew: true,
    description: '20mm flexible PVC electrical conduit pipe roll',
  },
  {
    particularsOnBill: 'E 14 बल्ब',
    itemCode: 'ELEC-161',
    itemId: 'item-elec-161',
    name: 'E14 Candle Chandelier Bulb',
    category: 'Lighting & Bulbs',
    unit: 'piece',
    quantity: 50,
    rate: 128,
    amount: 6400,
    marginPercent: 25,
    sellingPrice: 160.00,
    isNew: true,
    description: 'Small Edison screw E14 decorative candle bulb for chandeliers',
  },
];

export async function processPurchaseBill8() {
  const client = await pool.connect();
  try {
    console.log('=== Processing Electric Purchase Bill 8 ===');

    // 1. Ensure any new items exist in public.items
    for (const item of BILL_ITEMS_8) {
      if (item.isNew) {
        console.log(`Registering new item into catalog: ${item.itemCode} - ${item.name} (${item.category})`);
        await client.query(`
          INSERT INTO public.items (
            id, item_code, name, generic_name, category, unit,
            cost_price, price, mrp, stock, min_stock_level, max_stock_level,
            tax_category_id, is_serialized, requires_prescription, is_controlled,
            created_at, updated_at
          ) VALUES (
            $1, $2, $3, $4, $5, $6,
            $7, $8, $8, 0, 5, 50,
            'tax-cat-exempt', false, false, false,
            NOW(), NOW()
          )
          ON CONFLICT (id) DO UPDATE SET
            name = EXCLUDED.name,
            generic_name = EXCLUDED.generic_name,
            category = EXCLUDED.category,
            unit = EXCLUDED.unit,
            updated_at = NOW();
        `, [
          item.itemId,
          item.itemCode,
          item.name,
          item.description || item.name,
          item.category,
          item.unit,
          item.rate,
          item.sellingPrice,
        ]);
      } else {
        // Update existing item name/description
        await client.query(`
          UPDATE public.items
          SET name = $1,
              generic_name = $2,
              updated_at = NOW()
          WHERE id = $3;
        `, [item.name, item.description || item.name, item.itemId]);
      }
    }

    // 2. Validate arithmetic
    let calculatedSubtotal = 0;
    let totalQuantity = 0;
    for (const item of BILL_ITEMS_8) {
      const lineTotal = item.quantity * item.rate;
      if (lineTotal !== item.amount) {
        throw new Error(`Math discrepancy on ${item.name}: ${item.quantity} * ${item.rate} = ${lineTotal}, expected ${item.amount}`);
      }
      calculatedSubtotal += lineTotal;
      totalQuantity += item.quantity;
    }

    console.log(`Verified Subtotal: Rs. ${calculatedSubtotal} across ${totalQuantity} units/pieces (Bill Target: Rs. 22380)`);
    if (calculatedSubtotal !== 22380) {
      throw new Error(`Subtotal mismatch! Calculated: ${calculatedSubtotal}, Expected: 22380`);
    }

    // 3. Construct Purchase Order payload
    const supplierId = 'sup-electric-general';
    const supplierName = 'General Electric Suppliers';
    const poPayload = {
      date: '2026-09-20',
      supplierId,
      supplierName,
      supplierPan: 'N/A',
      supplierContact: '9800000000',
      subtotal: calculatedSubtotal,
      discount: 0,
      vat: 0,
      total: calculatedSubtotal,
      items: BILL_ITEMS_8.map((item) => ({
        medicineId: item.itemId,
        medicineName: item.name,
        quantity: item.quantity,
        costPrice: item.rate,
        price: item.sellingPrice,
        gross: item.amount,
        uom: item.unit,
        conversionFactor: 1,
      })),
    };

    // 4. Create Purchase Order
    console.log('Calling createPurchaseOrder...');
    const createdPO = await createPurchaseOrder(poPayload as any);
    console.log(`Successfully created Purchase Order: ${createdPO.id}`);

    // 5. Synchronize selling prices and MRP on public.items
    console.log('Synchronizing selling prices and MRP on public.items based on category margins...');
    for (const item of BILL_ITEMS_8) {
      await client.query(`
        UPDATE public.items
        SET price = $1,
            mrp = $1,
            cost_price = $2,
            updated_at = NOW()
        WHERE id = $3;
      `, [item.sellingPrice, item.rate, item.itemId]);
    }
    console.log('Selling prices synchronized successfully.');

    // 6. Verify items in DB
    const uniqueItemIds = Array.from(new Set(BILL_ITEMS_8.map(b => b.itemId)));
    const itemCheck = await client.query(`
      SELECT item_code, name, category, unit, cost_price, price, stock
      FROM public.items
      WHERE id = ANY($1)
      ORDER BY item_code;
    `, [uniqueItemIds]);

    console.log('\n=== Updated Items Master Table (Bill 8) ===');
    console.table(itemCheck.rows);

    // 7. Verify stock movements
    const movements = await client.query(`
      SELECT movement_type, reference_type, reference_id, count(*) as movement_count, sum(quantity) as total_qty
      FROM public.stock_movements
      WHERE reference_id = $1
      GROUP BY movement_type, reference_type, reference_id;
    `, [createdPO.id]);

    console.log('\n=== Stock Movement Verification ===');
    console.table(movements.rows);

    return {
      poId: createdPO.id,
      subtotal: calculatedSubtotal,
      totalQuantity,
      itemsCount: BILL_ITEMS_8.length,
    };
  } finally {
    client.release();
  }
}

if (require.main === module) {
  processPurchaseBill8()
    .then((res) => {
      console.log('\nPurchase bill 8 processed successfully:', res);
      return pool.end();
    })
    .catch((err) => {
      console.error('\nFailed to process purchase bill 8:', err);
      process.exit(1);
    });
}
