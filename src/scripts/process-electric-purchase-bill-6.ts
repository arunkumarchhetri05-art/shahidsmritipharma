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

export const BILL_ITEMS_6: BillLineItem[] = [
  {
    particularsOnBill: '4 mm तार (Delta)',
    itemCode: 'ELEC-129',
    itemId: 'item-elec-129',
    name: 'Wire 4.0mm (Delta)',
    category: 'Wires & Cables',
    unit: 'roll',
    quantity: 1,
    rate: 8450,
    amount: 8450,
    marginPercent: 20,
    sellingPrice: 10140.00,
    isNew: true,
    description: 'Single-core copper FR wire 4.0 sq mm - Delta',
  },
  {
    particularsOnBill: '1.5 mm तार (जनता)',
    itemCode: 'ELEC-130',
    itemId: 'item-elec-130',
    name: 'Wire 1.5mm (Janata)',
    category: 'Wires & Cables',
    unit: 'roll',
    quantity: 3,
    rate: 3440,
    amount: 10320,
    marginPercent: 20,
    sellingPrice: 4128.00,
    isNew: true,
    description: 'Single-core copper FR wire 1.5 sq mm - Janata Cables',
  },
  {
    particularsOnBill: '0.75 mm तार (जनता)',
    itemCode: 'ELEC-131',
    itemId: 'item-elec-131',
    name: 'Wire 0.75mm (Janata)',
    category: 'Wires & Cables',
    unit: 'roll',
    quantity: 4,
    rate: 1730,
    amount: 6920,
    marginPercent: 20,
    sellingPrice: 2076.00,
    isNew: true,
    description: 'Single-core copper FR wire 0.75 sq mm - Janata Cables',
  },
  {
    particularsOnBill: '10 mm कालो तार (129m)',
    itemCode: 'ELEC-132',
    itemId: 'item-elec-132',
    name: 'Service Wire 10mm Black',
    category: 'Wires & Cables',
    unit: 'meter',
    quantity: 129,
    rate: 52,
    amount: 6708,
    marginPercent: 20,
    sellingPrice: 62.40,
    isNew: true,
    description: 'Heavy duty outdoor black service wire 10 sq mm',
  },
  {
    particularsOnBill: '10 mm कालो तार (71m)',
    itemCode: 'ELEC-132',
    itemId: 'item-elec-132',
    name: 'Service Wire 10mm Black',
    category: 'Wires & Cables',
    unit: 'meter',
    quantity: 71,
    rate: 52,
    amount: 3692,
    marginPercent: 20,
    sellingPrice: 62.40,
    isNew: false,
    description: 'Heavy duty outdoor black service wire 10 sq mm',
  },
  {
    particularsOnBill: '10 mm कालो तार (134m)',
    itemCode: 'ELEC-132',
    itemId: 'item-elec-132',
    name: 'Service Wire 10mm Black',
    category: 'Wires & Cables',
    unit: 'meter',
    quantity: 134,
    rate: 52,
    amount: 6968,
    marginPercent: 20,
    sellingPrice: 62.40,
    isNew: false,
    description: 'Heavy duty outdoor black service wire 10 sq mm',
  },
  {
    particularsOnBill: 'half inches लिस्ती',
    itemCode: 'ELEC-133',
    itemId: 'item-elec-133',
    name: 'PVC Casing Patti 1/2 Inch',
    category: 'Conduit & Boxes',
    unit: 'piece',
    quantity: 50,
    rate: 42,
    amount: 2100,
    marginPercent: 30,
    sellingPrice: 54.60,
    isNew: true,
    description: 'PVC channel wire casing patti 1/2 inch',
  },
  {
    particularsOnBill: '20x12 लिस्ती',
    itemCode: 'ELEC-134',
    itemId: 'item-elec-134',
    name: 'PVC Casing Patti 20x12mm',
    category: 'Conduit & Boxes',
    unit: 'piece',
    quantity: 100,
    rate: 47,
    amount: 4700,
    marginPercent: 30,
    sellingPrice: 61.10,
    isNew: true,
    description: 'PVC channel wire casing patti 20x12 mm',
  },
  {
    particularsOnBill: '25x15 लिस्ती',
    itemCode: 'ELEC-135',
    itemId: 'item-elec-135',
    name: 'PVC Casing Patti 25x15mm',
    category: 'Conduit & Boxes',
    unit: 'piece',
    quantity: 100,
    rate: 57,
    amount: 5700,
    marginPercent: 30,
    sellingPrice: 74.10,
    isNew: true,
    description: 'PVC channel wire casing patti 25x15 mm',
  },
  {
    particularsOnBill: '30x15 लिस्ती',
    itemCode: 'ELEC-136',
    itemId: 'item-elec-136',
    name: 'PVC Casing Patti 30x15mm',
    category: 'Conduit & Boxes',
    unit: 'piece',
    quantity: 50,
    rate: 85,
    amount: 4250,
    marginPercent: 30,
    sellingPrice: 110.50,
    isNew: true,
    description: 'PVC channel wire casing patti 30x15 mm',
  },
  {
    particularsOnBill: '8 gang swiches (Asian)',
    itemCode: 'ELEC-137',
    itemId: 'item-elec-137',
    name: 'Modular Switch 8-Gang (Asian)',
    category: 'Switches & Sockets',
    unit: 'piece',
    quantity: 6,
    rate: 310,
    amount: 1860,
    marginPercent: 30,
    sellingPrice: 403.00,
    isNew: true,
    description: '8-Gang modular switch plate assembly (Asian)',
  },
  {
    particularsOnBill: '10 gang swiches (Asian)',
    itemCode: 'ELEC-138',
    itemId: 'item-elec-138',
    name: 'Modular Switch 10-Gang (Asian)',
    category: 'Switches & Sockets',
    unit: 'piece',
    quantity: 6,
    rate: 385,
    amount: 2310,
    marginPercent: 30,
    sellingPrice: 500.50,
    isNew: true,
    description: '10-Gang modular switch plate assembly (Asian)',
  },
  {
    particularsOnBill: 'Power Socket (Asian)',
    itemCode: 'ELEC-139',
    itemId: 'item-elec-139',
    name: 'Power Socket (Asian)',
    category: 'Switches & Sockets',
    unit: 'piece',
    quantity: 20,
    rate: 130,
    amount: 2600,
    marginPercent: 30,
    sellingPrice: 169.00,
    isNew: true,
    description: 'Modular power socket (Asian)',
  },
  {
    particularsOnBill: '1 gang swiches (Asian)',
    itemCode: 'ELEC-140',
    itemId: 'item-elec-140',
    name: 'Modular Switch 1-Gang (Asian)',
    category: 'Switches & Sockets',
    unit: 'piece',
    quantity: 20,
    rate: 64,
    amount: 1280,
    marginPercent: 30,
    sellingPrice: 83.20,
    isNew: true,
    description: '1-Gang modular switch (Asian)',
  },
  {
    particularsOnBill: '6+ Socket (Asian)',
    itemCode: 'ELEC-141',
    itemId: 'item-elec-141',
    name: 'Multi Socket 6+ (Asian)',
    category: 'Switches & Sockets',
    unit: 'piece',
    quantity: 12,
    rate: 310,
    amount: 3720,
    marginPercent: 30,
    sellingPrice: 403.00,
    isNew: true,
    description: 'Multi-pin universal modular socket 6+ (Asian)',
  },
];

export async function processPurchaseBill6() {
  const client = await pool.connect();
  try {
    console.log('=== Processing Electric Purchase Bill 6 ===');

    // 1. Ensure any new items exist in public.items
    for (const item of BILL_ITEMS_6) {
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
      }
    }

    // 2. Validate arithmetic
    let calculatedSubtotal = 0;
    let totalQuantity = 0;
    for (const item of BILL_ITEMS_6) {
      const lineTotal = item.quantity * item.rate;
      if (lineTotal !== item.amount) {
        throw new Error(`Math discrepancy on ${item.name}: ${item.quantity} * ${item.rate} = ${lineTotal}, expected ${item.amount}`);
      }
      calculatedSubtotal += lineTotal;
      totalQuantity += item.quantity;
    }

    console.log(`Verified Subtotal: Rs. ${calculatedSubtotal} across ${totalQuantity} units/meters (Bill Target: Rs. 71578)`);
    if (calculatedSubtotal !== 71578) {
      throw new Error(`Subtotal mismatch! Calculated: ${calculatedSubtotal}, Expected: 71578`);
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
      items: BILL_ITEMS_6.map((item) => ({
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
    for (const item of BILL_ITEMS_6) {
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
    const uniqueItemIds = Array.from(new Set(BILL_ITEMS_6.map(b => b.itemId)));
    const itemCheck = await client.query(`
      SELECT item_code, name, category, unit, cost_price, price, stock
      FROM public.items
      WHERE id = ANY($1)
      ORDER BY item_code;
    `, [uniqueItemIds]);

    console.log('\n=== Updated Items Master Table (Bill 6) ===');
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
      itemsCount: BILL_ITEMS_6.length,
    };
  } finally {
    client.release();
  }
}

if (require.main === module) {
  processPurchaseBill6()
    .then((res) => {
      console.log('\nPurchase bill 6 processed successfully:', res);
      return pool.end();
    })
    .catch((err) => {
      console.error('\nFailed to process purchase bill 6:', err);
      process.exit(1);
    });
}
