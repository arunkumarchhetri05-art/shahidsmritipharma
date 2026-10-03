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

export const BILL_ITEMS_7: BillLineItem[] = [
  {
    particularsOnBill: '2 gang (2 way) Asian',
    itemCode: 'ELEC-142',
    itemId: 'item-elec-142',
    name: 'Modular Switch 2-Gang 2-Way (Asian)',
    category: 'Switches & Sockets',
    unit: 'piece',
    quantity: 20,
    rate: 122,
    amount: 2440,
    marginPercent: 30,
    sellingPrice: 158.60,
    isNew: true,
    description: '2-Gang 2-Way modular switch (Asian)',
  },
  {
    particularsOnBill: '५०० वाट हेलोजन',
    itemCode: 'ELEC-143',
    itemId: 'item-elec-143',
    name: 'Halogen Floodlight 500W',
    category: 'Lighting & Bulbs',
    unit: 'piece',
    quantity: 5,
    rate: 1850,
    amount: 9250,
    marginPercent: 25,
    sellingPrice: 2312.50,
    isNew: true,
    description: '500 Watt heavy duty halogen flood light / lamp fixture',
  },
  {
    particularsOnBill: '16 mm सादा',
    itemCode: 'ELEC-144',
    itemId: 'item-elec-144',
    name: 'Corrugated Pipe 16mm Plain',
    category: 'Conduit & Boxes',
    unit: 'roll',
    quantity: 50,
    rate: 130,
    amount: 6500,
    marginPercent: 30,
    sellingPrice: 169.00,
    isNew: true,
    description: '16mm flexible plain corrugated electrical conduit pipe',
  },
  {
    particularsOnBill: '20 mm सादा',
    itemCode: 'ELEC-145',
    itemId: 'item-elec-145',
    name: 'Corrugated Pipe 20mm Plain',
    category: 'Conduit & Boxes',
    unit: 'roll',
    quantity: 50,
    rate: 130,
    amount: 6500,
    marginPercent: 30,
    sellingPrice: 169.00,
    isNew: true,
    description: '20mm flexible plain corrugated electrical conduit pipe',
  },
  {
    particularsOnBill: 'ट्युबलाईट',
    itemCode: 'ELEC-146',
    itemId: 'item-elec-146',
    name: 'LED Tube Light Batten',
    category: 'Lighting & Bulbs',
    unit: 'piece',
    quantity: 30,
    rate: 120,
    amount: 3600,
    marginPercent: 25,
    sellingPrice: 150.00,
    isNew: true,
    description: 'Standard T8/T5 LED tube light batten fixture',
  },
  {
    particularsOnBill: 'पट्टी -',
    itemCode: 'ELEC-147',
    itemId: 'item-elec-147',
    name: 'PVC Casing Patti Strip',
    category: 'Conduit & Boxes',
    unit: 'piece',
    quantity: 30,
    rate: 105,
    amount: 3150,
    marginPercent: 30,
    sellingPrice: 136.50,
    isNew: true,
    description: 'PVC wire casing channel patti strip',
  },
  {
    particularsOnBill: 'Wall light (Led)',
    itemCode: 'ELEC-148',
    itemId: 'item-elec-148',
    name: 'LED Wall Light Sconce',
    category: 'Lighting & Bulbs',
    unit: 'piece',
    quantity: 6,
    rate: 1150,
    amount: 6900,
    marginPercent: 39.13,
    sellingPrice: 1600.00,
    isNew: true,
    description: 'Modern decorative LED indoor/outdoor wall light sconce',
  },
  {
    particularsOnBill: 'Wall light',
    itemCode: 'ELEC-149',
    itemId: 'item-elec-149',
    name: 'Decorative Wall Light Fixture',
    category: 'Lighting & Bulbs',
    unit: 'piece',
    quantity: 10,
    rate: 950,
    amount: 9500,
    marginPercent: 57.89,
    sellingPrice: 1500.00,
    isNew: true,
    description: 'Architectural decorative wall lamp fixture',
  },
  {
    particularsOnBill: 'Minigate light (Black)',
    itemCode: 'ELEC-150',
    itemId: 'item-elec-150',
    name: 'Mini Gate Light Black',
    category: 'Lighting & Bulbs',
    unit: 'piece',
    quantity: 6,
    rate: 700,
    amount: 4200,
    marginPercent: 64.29,
    sellingPrice: 1150.00,
    isNew: true,
    description: 'Mini exterior gate/pillar boundary light fixture (Black)',
  },
  {
    particularsOnBill: 'झुमर (9801-400)',
    itemCode: 'ELEC-151',
    itemId: 'item-elec-151',
    name: 'Chandelier Jhummar 9801-400',
    category: 'Lighting & Bulbs',
    unit: 'piece',
    quantity: 2,
    rate: 4500,
    amount: 9000,
    marginPercent: 33.33,
    sellingPrice: 6000.00,
    isNew: true,
    description: 'Decorative ceiling chandelier / jhummar model 9801-400',
  },
  {
    particularsOnBill: 'झुमर (8876-500 BK)',
    itemCode: 'ELEC-152',
    itemId: 'item-elec-152',
    name: 'Chandelier Jhummar 8876-500 BK',
    category: 'Lighting & Bulbs',
    unit: 'piece',
    quantity: 2,
    rate: 12500,
    amount: 25000,
    marginPercent: 12.00,
    sellingPrice: 14000.00,
    isNew: true,
    description: 'Modern black chandelier / jhummar model 8876-500 Black',
  },
  {
    particularsOnBill: 'झुमर (89940-450)',
    itemCode: 'ELEC-153',
    itemId: 'item-elec-153',
    name: 'Luxury Crystal Chandelier 89940-450',
    category: 'Lighting & Bulbs',
    unit: 'piece',
    quantity: 2,
    rate: 20000,
    amount: 40000,
    marginPercent: 25.00,
    sellingPrice: 25000.00,
    isNew: true,
    description: 'Grand luxury crystal chandelier / jhummar model 89940-450',
  },
];

export async function processPurchaseBill7() {
  const client = await pool.connect();
  try {
    console.log('=== Processing Electric Purchase Bill 7 ===');

    // 1. Ensure any new items exist in public.items
    for (const item of BILL_ITEMS_7) {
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
    for (const item of BILL_ITEMS_7) {
      const lineTotal = item.quantity * item.rate;
      if (lineTotal !== item.amount) {
        throw new Error(`Math discrepancy on ${item.name}: ${item.quantity} * ${item.rate} = ${lineTotal}, expected ${item.amount}`);
      }
      calculatedSubtotal += lineTotal;
      totalQuantity += item.quantity;
    }

    console.log(`Verified Subtotal: Rs. ${calculatedSubtotal} across ${totalQuantity} units/pieces (Bill Target: Rs. 126040)`);
    if (calculatedSubtotal !== 126040) {
      throw new Error(`Subtotal mismatch! Calculated: ${calculatedSubtotal}, Expected: 126040`);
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
      items: BILL_ITEMS_7.map((item) => ({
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
    for (const item of BILL_ITEMS_7) {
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
    const uniqueItemIds = Array.from(new Set(BILL_ITEMS_7.map(b => b.itemId)));
    const itemCheck = await client.query(`
      SELECT item_code, name, category, unit, cost_price, price, stock
      FROM public.items
      WHERE id = ANY($1)
      ORDER BY item_code;
    `, [uniqueItemIds]);

    console.log('\n=== Updated Items Master Table (Bill 7) ===');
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
      itemsCount: BILL_ITEMS_7.length,
    };
  } finally {
    client.release();
  }
}

if (require.main === module) {
  processPurchaseBill7()
    .then((res) => {
      console.log('\nPurchase bill 7 processed successfully:', res);
      return pool.end();
    })
    .catch((err) => {
      console.error('\nFailed to process purchase bill 7:', err);
      process.exit(1);
    });
}
