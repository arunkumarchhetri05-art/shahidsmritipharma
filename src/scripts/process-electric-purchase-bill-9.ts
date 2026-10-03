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

export const BILL_ITEMS_9: BillLineItem[] = [
  {
    particularsOnBill: '५० वाट हेलोजन',
    itemCode: 'ELEC-162',
    itemId: 'item-elec-162',
    name: 'Halogen Floodlight 50W',
    category: 'Lighting & Bulbs',
    unit: 'piece',
    quantity: 6,
    rate: 1000,
    amount: 6000,
    marginPercent: 25,
    sellingPrice: 1250.00,
    isNew: true,
    description: '50 Watt outdoor LED/halogen floodlight fixture',
  },
  {
    particularsOnBill: '2+ स्विच एसियन',
    itemCode: 'ELEC-163',
    itemId: 'item-elec-163',
    name: 'Modular Switch 2-Pin/Tipper (Asian)',
    category: 'Switches & Sockets',
    unit: 'piece',
    quantity: 20,
    rate: 169,
    amount: 3380,
    marginPercent: 30,
    sellingPrice: 219.70,
    isNew: true,
    description: '2-Pin / 2-Way tipper rocker modular switch (Asian)',
  },
  {
    particularsOnBill: '6 मोडल प्लेट',
    itemCode: 'ELEC-164',
    itemId: 'item-elec-164',
    name: 'Modular Plate 6-Module',
    category: 'Switches & Sockets',
    unit: 'piece',
    quantity: 10,
    rate: 260,
    amount: 2600,
    marginPercent: 30,
    sellingPrice: 338.00,
    isNew: true,
    description: '6-Module modular cover plate with mounting frame',
  },
  {
    particularsOnBill: '4 मोडल',
    itemCode: 'ELEC-123',
    itemId: 'item-elec-123',
    name: 'Modular Plate 4-Module (GM, WH)',
    category: 'Switches & Sockets',
    unit: 'piece',
    quantity: 10,
    rate: 195,
    amount: 1950,
    marginPercent: 30,
    sellingPrice: 253.50,
    isNew: false,
    description: '4-Module modular cover plate with frame',
  },
  {
    particularsOnBill: '2 मोडल',
    itemCode: 'ELEC-122',
    itemId: 'item-elec-122',
    name: 'Modular Plate 2-Module (GM, WH)',
    category: 'Switches & Sockets',
    unit: 'piece',
    quantity: 10,
    rate: 155,
    amount: 1550,
    marginPercent: 30,
    sellingPrice: 201.50,
    isNew: false,
    description: '2-Module modular cover plate with frame',
  },
  {
    particularsOnBill: 'मेटल बक्स / 1 way',
    itemCode: 'ELEC-165',
    itemId: 'item-elec-165',
    name: 'Metal Concealed Box / Gang Box',
    category: 'Conduit & Boxes',
    unit: 'piece',
    quantity: 10,
    rate: 150,
    amount: 1500,
    marginPercent: 30,
    sellingPrice: 195.00,
    isNew: true,
    description: 'Heavy gauge metal concealed gang/modular back box',
  },
];

export async function processPurchaseBill9() {
  const client = await pool.connect();
  try {
    console.log('=== Processing Electric Purchase Bill 9 ===');

    // 1. Ensure any new items exist in public.items
    for (const item of BILL_ITEMS_9) {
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
    for (const item of BILL_ITEMS_9) {
      const lineTotal = item.quantity * item.rate;
      if (lineTotal !== item.amount) {
        throw new Error(`Math discrepancy on ${item.name}: ${item.quantity} * ${item.rate} = ${lineTotal}, expected ${item.amount}`);
      }
      calculatedSubtotal += lineTotal;
      totalQuantity += item.quantity;
    }

    const tradeDiscount = 2000; // Credit deduction for color tube lights return
    const netPayable = calculatedSubtotal - tradeDiscount;

    console.log(`Verified Gross Subtotal: Rs. ${calculatedSubtotal} across ${totalQuantity} units (Bill Subtotal: Rs. 16980)`);
    console.log(`Credit Deduction (Color Tube): -Rs. ${tradeDiscount} -> Net Payable: Rs. ${netPayable} (Bill Net: Rs. 14980)`);

    if (calculatedSubtotal !== 16980) {
      throw new Error(`Gross subtotal mismatch! Calculated: ${calculatedSubtotal}, Expected: 16980`);
    }
    if (netPayable !== 14980) {
      throw new Error(`Net total mismatch! Calculated: ${netPayable}, Expected: 14980`);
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
      discount: tradeDiscount,
      vat: 0,
      total: netPayable,
      items: BILL_ITEMS_9.map((item) => ({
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
    for (const item of BILL_ITEMS_9) {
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
    const uniqueItemIds = Array.from(new Set(BILL_ITEMS_9.map(b => b.itemId)));
    const itemCheck = await client.query(`
      SELECT item_code, name, category, unit, cost_price, price, stock
      FROM public.items
      WHERE id = ANY($1)
      ORDER BY item_code;
    `, [uniqueItemIds]);

    console.log('\n=== Updated Items Master Table (Bill 9) ===');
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
      discount: tradeDiscount,
      netTotal: netPayable,
      totalQuantity,
      itemsCount: BILL_ITEMS_9.length,
    };
  } finally {
    client.release();
  }
}

if (require.main === module) {
  processPurchaseBill9()
    .then((res) => {
      console.log('\nPurchase bill 9 processed successfully:', res);
      return pool.end();
    })
    .catch((err) => {
      console.error('\nFailed to process purchase bill 9:', err);
      process.exit(1);
    });
}
