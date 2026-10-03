import { pool } from '../lib/db';
import { createPurchaseOrder } from '../lib/db/purchase-orders';

interface BillLineItem {
  particulars: string;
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
}

const BILL_ITEMS_2: BillLineItem[] = [
  {
    particulars: '15W Bulb (E27)',
    itemCode: 'ELEC-014',
    itemId: 'item-elec-014',
    name: 'LED Bulb E27 15W',
    category: 'Lighting & Bulbs',
    unit: 'piece',
    quantity: 20,
    rate: 120,
    amount: 2400,
    marginPercent: 25,
    sellingPrice: 150.00,
  },
  {
    particulars: '5W Bulb (E27)',
    itemCode: 'ELEC-012',
    itemId: 'item-elec-012',
    name: 'LED Bulb E27 5W',
    category: 'Lighting & Bulbs',
    unit: 'piece',
    quantity: 20,
    rate: 54,
    amount: 1080,
    marginPercent: 25,
    sellingPrice: 67.50,
  },
  {
    particulars: '9W Bulb (E27)',
    itemCode: 'ELEC-013',
    itemId: 'item-elec-013',
    name: 'LED Bulb E27 9W',
    category: 'Lighting & Bulbs',
    unit: 'piece',
    quantity: 20,
    rate: 100,
    amount: 2000,
    marginPercent: 25,
    sellingPrice: 125.00,
  },
  {
    particulars: '40/60 तार (प्रकाश)',
    itemCode: 'ELEC-036',
    itemId: 'item-elec-036',
    name: 'Wire 40/60 (Prakash)',
    category: 'Wires & Cables',
    unit: 'roll',
    quantity: 1,
    rate: 2850,
    amount: 2850,
    marginPercent: 20,
    sellingPrice: 3420.00,
  },
  {
    particulars: '23/60 तार (जनता)',
    itemCode: 'ELEC-037',
    itemId: 'item-elec-037',
    name: 'Wire 23/60 (Janata)',
    category: 'Wires & Cables',
    unit: 'roll',
    quantity: 2,
    rate: 1790,
    amount: 3580,
    marginPercent: 20,
    sellingPrice: 2148.00,
  },
  {
    particulars: 'टेप',
    itemCode: 'ELEC-104',
    itemId: 'item-elec-104',
    name: 'PVC Tape',
    category: 'Electrical Supplies',
    unit: 'roll',
    quantity: 30,
    rate: 155,
    amount: 4650,
    marginPercent: 25,
    sellingPrice: 193.75,
  },
  {
    particulars: '3x3 PVC Box',
    itemCode: 'ELEC-080',
    itemId: 'item-elec-080',
    name: 'PVC Box 3x3',
    category: 'Conduit & Boxes',
    unit: 'pack',
    quantity: 10,
    rate: 228,
    amount: 2280,
    marginPercent: 30,
    sellingPrice: 296.40,
  },
  {
    particulars: '3x5 PVC Box',
    itemCode: 'ELEC-081',
    itemId: 'item-elec-081',
    name: 'PVC Box 3x5',
    category: 'Conduit & Boxes',
    unit: 'pack',
    quantity: 4,
    rate: 348,
    amount: 1392,
    marginPercent: 30,
    sellingPrice: 452.40,
  },
  {
    particulars: '16 way PVC DB',
    itemCode: 'ELEC-109',
    itemId: 'item-elec-109',
    name: 'PVC DB 16-way',
    category: 'Distribution Boxes & Switchgears',
    unit: 'piece',
    quantity: 1,
    rate: 760,
    amount: 760,
    marginPercent: 25,
    sellingPrice: 950.00,
    isNew: true,
  },
  {
    particulars: '12 way PVC DB',
    itemCode: 'ELEC-050',
    itemId: 'item-elec-050',
    name: 'PVC DB 12-way',
    category: 'Distribution Boxes & Switchgears',
    unit: 'piece',
    quantity: 4,
    rate: 560,
    amount: 2240,
    marginPercent: 25,
    sellingPrice: 700.00,
  },
  {
    particulars: '8 way PVC DB',
    itemCode: 'ELEC-049',
    itemId: 'item-elec-049',
    name: 'PVC DB 8-way',
    category: 'Distribution Boxes & Switchgears',
    unit: 'piece',
    quantity: 2,
    rate: 325,
    amount: 650,
    marginPercent: 25,
    sellingPrice: 406.25,
  },
  {
    particulars: 'पेन्डम होल्डर',
    itemCode: 'ELEC-028',
    itemId: 'item-elec-028',
    name: 'Pendant Holder',
    category: 'Holders & Tops',
    unit: 'piece',
    quantity: 80,
    rate: 18,
    amount: 1440,
    marginPercent: 30,
    sellingPrice: 23.40,
  },
  {
    particulars: 'बटन होल्डर (ABN)',
    itemCode: 'ELEC-027',
    itemId: 'item-elec-027',
    name: 'Batten Holder',
    category: 'Holders & Tops',
    unit: 'piece',
    quantity: 80,
    rate: 21,
    amount: 1680,
    marginPercent: 30,
    sellingPrice: 27.30,
  },
  {
    particulars: '10 way Metal DB',
    itemCode: 'ELEC-053',
    itemId: 'item-elec-053',
    name: 'Metal DB 10-way',
    category: 'Distribution Boxes & Switchgears',
    unit: 'piece',
    quantity: 10,
    rate: 830,
    amount: 8300,
    marginPercent: 25,
    sellingPrice: 1037.50,
  },
];

export async function processPurchaseBill2() {
  const client = await pool.connect();
  try {
    console.log('=== Processing Electric Purchase Bill 2 ===');

    // 1. Ensure any new items exist in public.items
    for (const item of BILL_ITEMS_2) {
      if (item.isNew) {
        console.log(`Adding new item to catalog: ${item.itemCode} - ${item.name} (${item.category})`);
        await client.query(`
          INSERT INTO public.items (
            id, item_code, name, generic_name, category, unit,
            cost_price, price, mrp, stock, min_stock_level, max_stock_level,
            tax_category_id, is_serialized, requires_prescription, is_controlled,
            created_at, updated_at
          ) VALUES (
            $1, $2, $3, $4, $5, $6,
            $7, $8, $8, 0, 2, 20,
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
          `Distribution box, PVC 16-way`,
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
    for (const item of BILL_ITEMS_2) {
      const lineTotal = item.quantity * item.rate;
      if (lineTotal !== item.amount) {
        throw new Error(`Math discrepancy on ${item.name}: ${item.quantity} * ${item.rate} = ${lineTotal}, expected ${item.amount}`);
      }
      calculatedSubtotal += lineTotal;
      totalQuantity += item.quantity;
    }

    console.log(`Verified Subtotal: Rs. ${calculatedSubtotal} across ${totalQuantity} items/units (Bill Target: Rs. 35302)`);
    if (calculatedSubtotal !== 35302) {
      throw new Error(`Subtotal mismatch! Calculated: ${calculatedSubtotal}, Expected: 35302`);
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
      items: BILL_ITEMS_2.map((item) => ({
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
    for (const item of BILL_ITEMS_2) {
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
    `, [BILL_ITEMS_2.map(b => b.itemId)]);

    console.log('\n=== Updated Items Master Table (Bill 2) ===');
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
      itemsCount: BILL_ITEMS_2.length,
    };
  } finally {
    client.release();
  }
}

if (require.main === module) {
  processPurchaseBill2()
    .then((res) => {
      console.log('\nPurchase bill 2 processed successfully:', res);
      return pool.end();
    })
    .catch((err) => {
      console.error('\nFailed to process purchase bill 2:', err);
      process.exit(1);
    });
}
