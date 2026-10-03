import { pool } from '../lib/db';
import { createPurchaseOrder } from '../lib/db/purchase-orders';

interface BillLineItem {
  particulars: string;
  itemCode: string;
  itemId: string;
  name: string;
  category: string;
  quantity: number;
  rate: number;
  amount: number;
  marginPercent: number;
  sellingPrice: number;
}

const BILL_ITEMS: BillLineItem[] = [
  {
    particulars: '3X8 GI Box',
    itemCode: 'ELEC-078',
    itemId: 'item-elec-078',
    name: 'GI Box 3x8',
    category: 'Conduit & Boxes',
    quantity: 40,
    rate: 128,
    amount: 5120,
    marginPercent: 30,
    sellingPrice: 166.40,
  },
  {
    particulars: '3X3 GI Box',
    itemCode: 'ELEC-075',
    itemId: 'item-elec-075',
    name: 'GI Box 3x3',
    category: 'Conduit & Boxes',
    quantity: 200,
    rate: 45,
    amount: 9000,
    marginPercent: 30,
    sellingPrice: 58.50,
  },
  {
    particulars: '3X5 GI Box (203)',
    itemCode: 'ELEC-077',
    itemId: 'item-elec-077',
    name: 'GI Box 3x5',
    category: 'Conduit & Boxes',
    quantity: 203,
    rate: 72,
    amount: 14616,
    marginPercent: 30,
    sellingPrice: 93.60,
  },
  {
    particulars: '3X4 GI Box',
    itemCode: 'ELEC-076',
    itemId: 'item-elec-076',
    name: 'GI Box 3x4',
    category: 'Conduit & Boxes',
    quantity: 100,
    rate: 62,
    amount: 6200,
    marginPercent: 30,
    sellingPrice: 80.60,
  },
  {
    particulars: '5X5 GI Box',
    itemCode: 'ELEC-079',
    itemId: 'item-elec-079',
    name: 'GI Box 5x5',
    category: 'Conduit & Boxes',
    quantity: 20,
    rate: 156,
    amount: 3120,
    marginPercent: 30,
    sellingPrice: 202.80,
  },
  {
    particulars: '50W Bulb',
    itemCode: 'ELEC-011',
    itemId: 'item-elec-011',
    name: 'LED Bulb 50W',
    category: 'Lighting & Bulbs',
    quantity: 30,
    rate: 495,
    amount: 14850,
    marginPercent: 25,
    sellingPrice: 618.75,
  },
  {
    particulars: '7W Bulb',
    itemCode: 'ELEC-003',
    itemId: 'item-elec-003',
    name: 'LED Bulb 7W',
    category: 'Lighting & Bulbs',
    quantity: 200,
    rate: 79,
    amount: 15800,
    marginPercent: 25,
    sellingPrice: 98.75,
  },
  {
    particulars: '30W Bulb',
    itemCode: 'ELEC-009',
    itemId: 'item-elec-009',
    name: 'LED Bulb 30W',
    category: 'Lighting & Bulbs',
    quantity: 30,
    rate: 300,
    amount: 9000,
    marginPercent: 25,
    sellingPrice: 375.00,
  },
  {
    particulars: '3W Bulb',
    itemCode: 'ELEC-001',
    itemId: 'item-elec-001',
    name: 'LED Bulb 3W',
    category: 'Lighting & Bulbs',
    quantity: 100,
    rate: 42,
    amount: 4200,
    marginPercent: 25,
    sellingPrice: 52.50,
  },
  {
    particulars: '5W Bulb',
    itemCode: 'ELEC-002',
    itemId: 'item-elec-002',
    name: 'LED Bulb 5W',
    category: 'Lighting & Bulbs',
    quantity: 100,
    rate: 54,
    amount: 5400,
    marginPercent: 25,
    sellingPrice: 67.50,
  },
  {
    particulars: '12W Bulb',
    itemCode: 'ELEC-005',
    itemId: 'item-elec-005',
    name: 'LED Bulb 12W',
    category: 'Lighting & Bulbs',
    quantity: 100,
    rate: 114,
    amount: 11400,
    marginPercent: 25,
    sellingPrice: 142.50,
  },
  {
    particulars: '9W Bulb',
    itemCode: 'ELEC-004',
    itemId: 'item-elec-004',
    name: 'LED Bulb 9W',
    category: 'Lighting & Bulbs',
    quantity: 100,
    rate: 100,
    amount: 10000,
    marginPercent: 25,
    sellingPrice: 125.00,
  },
  {
    particulars: '15W Bulb',
    itemCode: 'ELEC-006',
    itemId: 'item-elec-006',
    name: 'LED Bulb 15W',
    category: 'Lighting & Bulbs',
    quantity: 100,
    rate: 120,
    amount: 12000,
    marginPercent: 25,
    sellingPrice: 150.00,
  },
  {
    particulars: '40W Bulb',
    itemCode: 'ELEC-010',
    itemId: 'item-elec-010',
    name: 'LED Bulb 40W',
    category: 'Lighting & Bulbs',
    quantity: 10,
    rate: 400,
    amount: 4000,
    marginPercent: 25,
    sellingPrice: 500.00,
  },
  {
    particulars: '30W Bulb (E27)',
    itemCode: 'ELEC-015',
    itemId: 'item-elec-015',
    name: 'LED Bulb E27 30W',
    category: 'Lighting & Bulbs',
    quantity: 10,
    rate: 300,
    amount: 3000,
    marginPercent: 25,
    sellingPrice: 375.00,
  },
];

export async function processPurchaseBill() {
  const client = await pool.connect();
  try {
    console.log('=== Processing Electric Purchase Bill ===');

    // 1. Ensure Supplier Exists
    const supplierId = 'sup-electric-general';
    const supplierName = 'General Electric Suppliers';
    await client.query(`
      INSERT INTO public.suppliers (
        id, name, contact, phone, email, address, pan, payment_terms, category, is_active, created_at, updated_at
      ) VALUES (
        $1, $2, 'Local Wholesale', '9800000000', 'supplier@electric.local', 'Wholesale Market', 'N/A', 'Cash', 'Electrical Supplies', true, NOW(), NOW()
      )
      ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        is_active = true,
        updated_at = NOW();
    `, [supplierId, supplierName]);
    console.log(`Supplier ensured: ${supplierName} (${supplierId})`);

    // 2. Validate arithmetic
    let calculatedSubtotal = 0;
    let totalQuantity = 0;
    for (const item of BILL_ITEMS) {
      const lineTotal = item.quantity * item.rate;
      if (lineTotal !== item.amount) {
        throw new Error(`Math discrepancy on ${item.name}: ${item.quantity} * ${item.rate} = ${lineTotal}, expected ${item.amount}`);
      }
      calculatedSubtotal += lineTotal;
      totalQuantity += item.quantity;
    }

    console.log(`Verified Subtotal: Rs. ${calculatedSubtotal} across ${totalQuantity} items (Bill Target: Rs. 127706)`);
    if (calculatedSubtotal !== 127706) {
      throw new Error(`Subtotal mismatch! Calculated: ${calculatedSubtotal}, Expected: 127706`);
    }

    // 3. Construct Purchase Order payload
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
      items: BILL_ITEMS.map((item) => ({
        medicineId: item.itemId,
        medicineName: item.name,
        quantity: item.quantity,
        costPrice: item.rate,
        price: item.sellingPrice,
        gross: item.amount,
        uom: 'piece',
        conversionFactor: 1,
      })),
    };

    // 4. Create Purchase Order (invokes numbering, stock movements, ledger, audit)
    console.log('Calling createPurchaseOrder...');
    const createdPO = await createPurchaseOrder(poPayload as any);
    console.log(`Successfully created Purchase Order: ${createdPO.id}`);

    // 5. Synchronize selling prices and MRP on public.items
    console.log('Synchronizing selling prices and MRP on public.items based on category margins...');
    for (const item of BILL_ITEMS) {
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

    // 6. Verify items and inventory balances
    const itemCheck = await client.query(`
      SELECT item_code, name, category, unit, cost_price, price, stock
      FROM public.items
      WHERE id = ANY($1)
      ORDER BY item_code;
    `, [BILL_ITEMS.map(b => b.itemId)]);

    console.log('\n=== Updated Items Master Table ===');
    console.table(itemCheck.rows);

    // 7. Verify stock movement records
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
      itemsCount: BILL_ITEMS.length,
    };
  } finally {
    client.release();
  }
}

if (require.main === module) {
  processPurchaseBill()
    .then((res) => {
      console.log('\nPurchase bill processed successfully:', res);
      return pool.end();
    })
    .catch((err) => {
      console.error('\nFailed to process purchase bill:', err);
      process.exit(1);
    });
}
