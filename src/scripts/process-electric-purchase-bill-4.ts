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

const BILL_ITEMS_4: BillLineItem[] = [
  {
    particularsOnBill: '6W concile (Apllo)',
    itemCode: 'ELEC-114',
    itemId: 'item-elec-114',
    name: 'Concealed Apollo Bulb 6W',
    category: 'Lighting & Bulbs',
    unit: 'piece',
    quantity: 38,
    rate: 170,
    amount: 6460,
    marginPercent: 25,
    sellingPrice: 212.50,
    isNew: true,
    description: 'Concealed-mount LED 6W',
  },
  {
    particularsOnBill: '12w concile (Apllo)',
    itemCode: 'ELEC-019',
    itemId: 'item-elec-019',
    name: 'Concealed Apollo Bulb 12W',
    category: 'Lighting & Bulbs',
    unit: 'piece',
    quantity: 20,
    rate: 380,
    amount: 7600,
    marginPercent: 25,
    sellingPrice: 475.00,
  },
  {
    particularsOnBill: 'SPMCB (V safe)',
    itemCode: 'ELEC-055',
    itemId: 'item-elec-055',
    name: 'SPMCB (single pole)',
    category: 'Distribution Boxes & Switchgears',
    unit: 'piece',
    quantity: 144,
    rate: 137,
    amount: 19728,
    marginPercent: 25,
    sellingPrice: 171.25,
  },
  {
    particularsOnBill: 'DPMCB (V safe)',
    itemCode: 'ELEC-056',
    itemId: 'item-elec-056',
    name: 'DPMCB (double pole)',
    category: 'Distribution Boxes & Switchgears',
    unit: 'piece',
    quantity: 2,
    rate: 405,
    amount: 810,
    marginPercent: 25,
    sellingPrice: 506.25,
  },
  {
    particularsOnBill: '7W charging Bulb',
    itemCode: 'ELEC-016',
    itemId: 'item-elec-016',
    name: 'Charging Bulb 7W',
    category: 'Lighting & Bulbs',
    unit: 'piece',
    quantity: 8,
    rate: 230,
    amount: 1840,
    marginPercent: 25,
    sellingPrice: 287.50,
  },
  {
    particularsOnBill: '15w charging Bulb',
    itemCode: 'ELEC-017',
    itemId: 'item-elec-017',
    name: 'Charging Bulb 15W',
    category: 'Lighting & Bulbs',
    unit: 'piece',
    quantity: 8,
    rate: 330,
    amount: 2640,
    marginPercent: 25,
    sellingPrice: 412.50,
  },
  {
    particularsOnBill: '2 gang swiches (PC, WH)',
    itemCode: 'ELEC-062',
    itemId: 'item-elec-062',
    name: 'Modular Switch 2-Gang',
    category: 'Switches & Sockets',
    unit: 'piece',
    quantity: 20,
    rate: 144,
    amount: 2880,
    marginPercent: 30,
    sellingPrice: 187.20,
  },
  {
    particularsOnBill: '1 gang swiches (PC, WH)',
    itemCode: 'ELEC-061',
    itemId: 'item-elec-061',
    name: 'Modular Switch 1-Gang',
    category: 'Switches & Sockets',
    unit: 'piece',
    quantity: 20,
    rate: 92,
    amount: 1840,
    marginPercent: 30,
    sellingPrice: 119.60,
  },
  {
    particularsOnBill: '3 gang swiches (PC, WH)',
    itemCode: 'ELEC-063',
    itemId: 'item-elec-063',
    name: 'Modular Switch 3-Gang',
    category: 'Switches & Sockets',
    unit: 'piece',
    quantity: 20,
    rate: 192,
    amount: 3840,
    marginPercent: 30,
    sellingPrice: 249.60,
  },
  {
    particularsOnBill: '4 gang swiches (PC, WH)',
    itemCode: 'ELEC-064',
    itemId: 'item-elec-064',
    name: 'Modular Switch 4-Gang',
    category: 'Switches & Sockets',
    unit: 'piece',
    quantity: 20,
    rate: 245,
    amount: 4900,
    marginPercent: 30,
    sellingPrice: 318.50,
  },
  {
    particularsOnBill: 'Blank Plate (PC, WH)',
    itemCode: 'ELEC-073',
    itemId: 'item-elec-073',
    name: 'Blank Plate',
    category: 'Switches & Sockets',
    unit: 'piece',
    quantity: 20,
    rate: 54,
    amount: 1080,
    marginPercent: 30,
    sellingPrice: 70.20,
  },
  {
    particularsOnBill: '2 way Nove (", ")',
    itemCode: 'ELEC-065',
    itemId: 'item-elec-065',
    name: '2-Way Switch / Knob',
    category: 'Switches & Sockets',
    unit: 'piece',
    quantity: 20,
    rate: 141,
    amount: 2820,
    marginPercent: 30,
    sellingPrice: 183.30,
  },
  {
    particularsOnBill: '2 pin socket (", ")',
    itemCode: 'ELEC-068',
    itemId: 'item-elec-068',
    name: '2-Pin Socket',
    category: 'Switches & Sockets',
    unit: 'piece',
    quantity: 20,
    rate: 65,
    amount: 1300,
    marginPercent: 30,
    sellingPrice: 84.50,
  },
  {
    particularsOnBill: 'Double power socket (", ")',
    itemCode: 'ELEC-071',
    itemId: 'item-elec-071',
    name: 'Double Power Socket',
    category: 'Switches & Sockets',
    unit: 'piece',
    quantity: 30,
    rate: 461,
    amount: 13830,
    marginPercent: 30,
    sellingPrice: 599.30,
  },
  {
    particularsOnBill: 'G+ Socket (", ")',
    itemCode: 'ELEC-072',
    itemId: 'item-elec-072',
    name: 'Multi Socket (G+)',
    category: 'Switches & Sockets',
    unit: 'piece',
    quantity: 60,
    rate: 461,
    amount: 27660,
    marginPercent: 30,
    sellingPrice: 599.30,
  },
];

export async function processPurchaseBill4() {
  const client = await pool.connect();
  try {
    console.log('=== Processing Electric Purchase Bill 4 ===');

    // 1. Ensure any new items exist in public.items
    for (const item of BILL_ITEMS_4) {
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
    for (const item of BILL_ITEMS_4) {
      const lineTotal = item.quantity * item.rate;
      if (lineTotal !== item.amount) {
        throw new Error(`Math discrepancy on ${item.name}: ${item.quantity} * ${item.rate} = ${lineTotal}, expected ${item.amount}`);
      }
      calculatedSubtotal += lineTotal;
      totalQuantity += item.quantity;
    }

    console.log(`Verified Subtotal: Rs. ${calculatedSubtotal} across ${totalQuantity} items (Bill Target: Rs. 99228)`);
    if (calculatedSubtotal !== 99228) {
      throw new Error(`Subtotal mismatch! Calculated: ${calculatedSubtotal}, Expected: 99228`);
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
      items: BILL_ITEMS_4.map((item) => ({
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
    for (const item of BILL_ITEMS_4) {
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
    `, [BILL_ITEMS_4.map(b => b.itemId)]);

    console.log('\n=== Updated Items Master Table (Bill 4) ===');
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
      itemsCount: BILL_ITEMS_4.length,
    };
  } finally {
    client.release();
  }
}

if (require.main === module) {
  processPurchaseBill4()
    .then((res) => {
      console.log('\nPurchase bill 4 processed successfully:', res);
      return pool.end();
    })
    .catch((err) => {
      console.error('\nFailed to process purchase bill 4:', err);
      process.exit(1);
    });
}
