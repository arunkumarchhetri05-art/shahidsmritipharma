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

export const BILL_ITEMS_5: BillLineItem[] = [
  {
    particularsOnBill: '4-1 Socket (PC, WH)',
    itemCode: 'ELEC-115',
    itemId: 'item-elec-115',
    name: '4+1 Multi Socket (PC, WH)',
    category: 'Switches & Sockets',
    unit: 'piece',
    quantity: 60,
    rate: 355,
    amount: 21300,
    marginPercent: 30,
    sellingPrice: 461.50,
    isNew: true,
    description: 'Modular 4-in-1 multi socket (PC White)',
  },
  {
    particularsOnBill: 'Power Socket (PC, WH)',
    itemCode: 'ELEC-116',
    itemId: 'item-elec-116',
    name: 'Power Socket (PC, WH)',
    category: 'Switches & Sockets',
    unit: 'piece',
    quantity: 100,
    rate: 230,
    amount: 23000,
    marginPercent: 30,
    sellingPrice: 299.00,
    isNew: true,
    description: 'Modular power socket (PC White)',
  },
  {
    particularsOnBill: '10 A Switches (GM, WH)',
    itemCode: 'ELEC-117',
    itemId: 'item-elec-117',
    name: '10A Modular Switch (GM, WH)',
    category: 'Switches & Sockets',
    unit: 'piece',
    quantity: 100,
    rate: 93,
    amount: 9300,
    marginPercent: 30,
    sellingPrice: 120.90,
    isNew: true,
    description: '10 Amp modular switch (GM White)',
  },
  {
    particularsOnBill: '16 A Socket (GM, WH)',
    itemCode: 'ELEC-070',
    itemId: 'item-elec-070',
    name: '16A Modular Socket (GM, WH)',
    category: 'Switches & Sockets',
    unit: 'piece',
    quantity: 30,
    rate: 388,
    amount: 11640,
    marginPercent: 30,
    sellingPrice: 504.40,
    isNew: false,
    description: '16 Amp heavy duty socket (GM White)',
  },
  {
    particularsOnBill: '13 A Socket (GM, WH)',
    itemCode: 'ELEC-118',
    itemId: 'item-elec-118',
    name: '13A Universal Socket (GM, WH)',
    category: 'Switches & Sockets',
    unit: 'piece',
    quantity: 30,
    rate: 354,
    amount: 10620,
    marginPercent: 30,
    sellingPrice: 460.20,
    isNew: true,
    description: '13 Amp international modular socket (GM White)',
  },
  {
    particularsOnBill: '2 pin Socket (GM, WH)',
    itemCode: 'ELEC-119',
    itemId: 'item-elec-119',
    name: '2-Pin Modular Socket (GM, WH)',
    category: 'Switches & Sockets',
    unit: 'piece',
    quantity: 20,
    rate: 195,
    amount: 3900,
    marginPercent: 30,
    sellingPrice: 253.50,
    isNew: true,
    description: '2-Pin modular socket (GM White)',
  },
  {
    particularsOnBill: '20 A Switches (GM, WH)',
    itemCode: 'ELEC-120',
    itemId: 'item-elec-120',
    name: '20A Heavy Duty Switch (GM, WH)',
    category: 'Switches & Sockets',
    unit: 'piece',
    quantity: 100,
    rate: 265,
    amount: 26500,
    marginPercent: 30,
    sellingPrice: 344.50,
    isNew: true,
    description: '20 Amp appliance switch (GM White)',
  },
  {
    particularsOnBill: 'Indicator (GM, WH)',
    itemCode: 'ELEC-121',
    itemId: 'item-elec-121',
    name: 'Modular Indicator (GM, WH)',
    category: 'Switches & Sockets',
    unit: 'piece',
    quantity: 20,
    rate: 194,
    amount: 3880,
    marginPercent: 30,
    sellingPrice: 252.20,
    isNew: true,
    description: 'Modular neon indicator lamp (GM White)',
  },
  {
    particularsOnBill: '2 model Plate (GM, WH)',
    itemCode: 'ELEC-122',
    itemId: 'item-elec-122',
    name: 'Modular Plate 2-Module (GM, WH)',
    category: 'Switches & Sockets',
    unit: 'piece',
    quantity: 30,
    rate: 154,
    amount: 4620,
    marginPercent: 30,
    sellingPrice: 200.20,
    isNew: true,
    description: '2-Module cover plate with frame (GM White)',
  },
  {
    particularsOnBill: '4 model Plate (GM, WH)',
    itemCode: 'ELEC-123',
    itemId: 'item-elec-123',
    name: 'Modular Plate 4-Module (GM, WH)',
    category: 'Switches & Sockets',
    unit: 'piece',
    quantity: 10,
    rate: 192,
    amount: 1920,
    marginPercent: 30,
    sellingPrice: 249.60,
    isNew: true,
    description: '4-Module cover plate with frame (GM White)',
  },
  {
    particularsOnBill: '8 model Plate (GM, WH)',
    itemCode: 'ELEC-124',
    itemId: 'item-elec-124',
    name: 'Modular Plate 8-Module (GM, WH)',
    category: 'Switches & Sockets',
    unit: 'piece',
    quantity: 10,
    rate: 340,
    amount: 3400,
    marginPercent: 30,
    sellingPrice: 442.00,
    isNew: true,
    description: '8-Module cover plate with frame (GM White)',
  },
  {
    particularsOnBill: '1 mm तार (Delta)',
    itemCode: 'ELEC-125',
    itemId: 'item-elec-125',
    name: 'Wire 1.0mm (Delta)',
    category: 'Wires & Cables',
    unit: 'roll',
    quantity: 5,
    rate: 2230,
    amount: 11150,
    marginPercent: 20,
    sellingPrice: 2676.00,
    isNew: true,
    description: 'Single-core copper FR wire 1.0 sq mm - Delta',
  },
  {
    particularsOnBill: '1 mm तार (जनता)',
    itemCode: 'ELEC-126',
    itemId: 'item-elec-126',
    name: 'Wire 1.0mm (Janata)',
    category: 'Wires & Cables',
    unit: 'roll',
    quantity: 2,
    rate: 2265,
    amount: 4530,
    marginPercent: 20,
    sellingPrice: 2718.00,
    isNew: true,
    description: 'Single-core copper FR wire 1.0 sq mm - Janata Cables',
  },
  {
    particularsOnBill: '2.5 mm तार (Delta)',
    itemCode: 'ELEC-127',
    itemId: 'item-elec-127',
    name: 'Wire 2.5mm (Delta)',
    category: 'Wires & Cables',
    unit: 'roll',
    quantity: 4,
    rate: 5580,
    amount: 22320,
    marginPercent: 20,
    sellingPrice: 6696.00,
    isNew: true,
    description: 'Single-core copper FR wire 2.5 sq mm - Delta',
  },
  {
    particularsOnBill: '2.5 mm तार (जनता)',
    itemCode: 'ELEC-128',
    itemId: 'item-elec-128',
    name: 'Wire 2.5mm (Janata)',
    category: 'Wires & Cables',
    unit: 'roll',
    quantity: 2,
    rate: 5625,
    amount: 11250,
    marginPercent: 20,
    sellingPrice: 6750.00,
    isNew: true,
    description: 'Single-core copper FR wire 2.5 sq mm - Janata Cables',
  },
];

export async function processPurchaseBill5() {
  const client = await pool.connect();
  try {
    console.log('=== Processing Electric Purchase Bill 5 ===');

    // 1. Ensure any new items exist in public.items
    for (const item of BILL_ITEMS_5) {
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
        // Update name/category if needed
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
    for (const item of BILL_ITEMS_5) {
      const lineTotal = item.quantity * item.rate;
      if (lineTotal !== item.amount) {
        throw new Error(`Math discrepancy on ${item.name}: ${item.quantity} * ${item.rate} = ${lineTotal}, expected ${item.amount}`);
      }
      calculatedSubtotal += lineTotal;
      totalQuantity += item.quantity;
    }

    console.log(`Verified Subtotal: Rs. ${calculatedSubtotal} across ${totalQuantity} items (Bill Target: Rs. 169330)`);
    if (calculatedSubtotal !== 169330) {
      throw new Error(`Subtotal mismatch! Calculated: ${calculatedSubtotal}, Expected: 169330`);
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
      items: BILL_ITEMS_5.map((item) => ({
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
    for (const item of BILL_ITEMS_5) {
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
    const itemCheck = await client.query(`
      SELECT item_code, name, category, unit, cost_price, price, stock
      FROM public.items
      WHERE id = ANY($1)
      ORDER BY item_code;
    `, [BILL_ITEMS_5.map(b => b.itemId)]);

    console.log('\n=== Updated Items Master Table (Bill 5) ===');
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
      itemsCount: BILL_ITEMS_5.length,
    };
  } finally {
    client.release();
  }
}

if (require.main === module) {
  processPurchaseBill5()
    .then((res) => {
      console.log('\nPurchase bill 5 processed successfully:', res);
      return pool.end();
    })
    .catch((err) => {
      console.error('\nFailed to process purchase bill 5:', err);
      process.exit(1);
    });
}
