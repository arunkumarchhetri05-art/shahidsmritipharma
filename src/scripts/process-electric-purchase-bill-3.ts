import { pool } from '../lib/db';
import { createPurchaseOrder } from '../lib/db/purchase-orders';

interface BillLineItem {
  particularsNepali: string;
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

const BILL_ITEMS_3: BillLineItem[] = [
  {
    particularsNepali: '8 way DB Metal',
    itemCode: 'ELEC-110',
    itemId: 'item-elec-110',
    name: 'Metal DB 8-way',
    category: 'Distribution Boxes & Switchgears',
    unit: 'piece',
    quantity: 5,
    rate: 720,
    amount: 3600,
    marginPercent: 25,
    sellingPrice: 900.00,
    isNew: true,
    description: 'Distribution box, metal 8-way',
  },
  {
    particularsNepali: '12 way DB Metal',
    itemCode: 'ELEC-054',
    itemId: 'item-elec-054',
    name: 'Metal DB 12-way',
    category: 'Distribution Boxes & Switchgears',
    unit: 'piece',
    quantity: 10,
    rate: 890,
    amount: 8900,
    marginPercent: 25,
    sellingPrice: 1112.50,
  },
  {
    particularsNepali: 'कालो कर्ड (S.K.)',
    itemCode: 'ELEC-043',
    itemId: 'item-elec-043',
    name: 'Black Cord (S.K.)',
    category: 'Wires & Cables',
    unit: 'piece',
    quantity: 6,
    rate: 380,
    amount: 2280,
    marginPercent: 20,
    sellingPrice: 456.00,
  },
  {
    particularsNepali: '6W DOM (DOB)',
    itemCode: 'ELEC-020',
    itemId: 'item-elec-020',
    name: 'DOM Tulip Bulb 6W',
    category: 'Lighting & Bulbs',
    unit: 'piece',
    quantity: 50,
    rate: 165,
    amount: 8250,
    marginPercent: 25,
    sellingPrice: 206.25,
  },
  {
    particularsNepali: '12W DOM (Tulip)',
    itemCode: 'ELEC-021',
    itemId: 'item-elec-021',
    name: 'DOM Tulip Bulb 12W',
    category: 'Lighting & Bulbs',
    unit: 'piece',
    quantity: 80,
    rate: 260,
    amount: 20800,
    marginPercent: 25,
    sellingPrice: 325.00,
  },
  {
    particularsNepali: 'Apple Twopin',
    itemCode: 'ELEC-088',
    itemId: 'item-elec-088',
    name: '2-Pin Plug/Top',
    category: 'Holders & Tops',
    unit: 'piece',
    quantity: 48,
    rate: 16,
    amount: 768,
    marginPercent: 30,
    sellingPrice: 20.80,
  },
  {
    particularsNepali: 'Box Bar',
    itemCode: 'ELEC-060',
    itemId: 'item-elec-060',
    name: 'Bus Bar',
    category: 'Distribution Boxes & Switchgears',
    unit: 'piece',
    quantity: 5,
    rate: 270,
    amount: 1350,
    marginPercent: 25,
    sellingPrice: 337.50,
  },
  {
    particularsNepali: '16A Three pin Top',
    itemCode: 'ELEC-111',
    itemId: 'item-elec-111',
    name: '3-Pin Plug/Top 16A',
    category: 'Holders & Tops',
    unit: 'piece',
    quantity: 12,
    rate: 85,
    amount: 1020,
    marginPercent: 30,
    sellingPrice: 110.50,
    isNew: true,
    description: 'Heavy-duty 16A appliance plug top',
  },
  {
    particularsNepali: '6A Three pin Top (ABN)',
    itemCode: 'ELEC-089',
    itemId: 'item-elec-089',
    name: '3-Pin Plug/Top (ABN)',
    category: 'Holders & Tops',
    unit: 'piece',
    quantity: 20,
    rate: 42,
    amount: 840,
    marginPercent: 30,
    sellingPrice: 54.60,
  },
  {
    particularsNepali: 'सानो टेस्ट (-+)',
    itemCode: 'ELEC-092',
    itemId: 'item-elec-092',
    name: 'Line Tester',
    category: 'Electrical Tools',
    unit: 'piece',
    quantity: 20,
    rate: 18,
    amount: 360,
    marginPercent: 25,
    sellingPrice: 22.50,
  },
  {
    particularsNepali: '4x6 सनमाइका प्लेट',
    itemCode: 'ELEC-112',
    itemId: 'item-elec-112',
    name: 'Sunmica Plate 4x6',
    category: 'Switches & Sockets',
    unit: 'piece',
    quantity: 20,
    rate: 30,
    amount: 600,
    marginPercent: 30,
    sellingPrice: 39.00,
    isNew: true,
    description: 'Decorative cover plate 4x6',
  },
  {
    particularsNepali: '6.5 mm ड्रिल बिट्',
    itemCode: 'ELEC-096',
    itemId: 'item-elec-096',
    name: 'Drill Bit (assorted mm)',
    category: 'Electrical Tools',
    unit: 'piece',
    quantity: 10,
    rate: 60,
    amount: 600,
    marginPercent: 25,
    sellingPrice: 75.00,
  },
  {
    particularsNepali: '6x8 सनमाइका प्लेट',
    itemCode: 'ELEC-113',
    itemId: 'item-elec-113',
    name: 'Sunmica Plate 6x8',
    category: 'Switches & Sockets',
    unit: 'piece',
    quantity: 20,
    rate: 44,
    amount: 880,
    marginPercent: 30,
    sellingPrice: 57.20,
    isNew: true,
    description: 'Decorative cover plate 6x8',
  },
  {
    particularsNepali: 'wireless कर्ड',
    itemCode: 'ELEC-044',
    itemId: 'item-elec-044',
    name: 'Wireless Cord',
    category: 'Wires & Cables',
    unit: 'piece',
    quantity: 10,
    rate: 100,
    amount: 1000,
    marginPercent: 20,
    sellingPrice: 120.00,
  },
  {
    particularsNepali: 'सबा मिटर (RTC)',
    itemCode: 'ELEC-107',
    itemId: 'item-elec-107',
    name: 'Sub Meter (RTC)',
    category: 'Electrical Supplies',
    unit: 'piece',
    quantity: 10,
    rate: 490,
    amount: 4900,
    marginPercent: 25,
    sellingPrice: 612.50,
  },
];

export async function processPurchaseBill3() {
  const client = await pool.connect();
  try {
    console.log('=== Processing Electric Purchase Bill 3 ===');

    // 1. Ensure any new items exist in public.items
    for (const item of BILL_ITEMS_3) {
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
    for (const item of BILL_ITEMS_3) {
      const lineTotal = item.quantity * item.rate;
      if (lineTotal !== item.amount) {
        throw new Error(`Math discrepancy on ${item.name}: ${item.quantity} * ${item.rate} = ${lineTotal}, expected ${item.amount}`);
      }
      calculatedSubtotal += lineTotal;
      totalQuantity += item.quantity;
    }

    console.log(`Verified Subtotal: Rs. ${calculatedSubtotal} across ${totalQuantity} items (Bill Target: Rs. 56148)`);
    if (calculatedSubtotal !== 56148) {
      throw new Error(`Subtotal mismatch! Calculated: ${calculatedSubtotal}, Expected: 56148`);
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
      items: BILL_ITEMS_3.map((item) => ({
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
    for (const item of BILL_ITEMS_3) {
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
    `, [BILL_ITEMS_3.map(b => b.itemId)]);

    console.log('\n=== Updated Items Master Table (Bill 3) ===');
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
      itemsCount: BILL_ITEMS_3.length,
    };
  } finally {
    client.release();
  }
}

if (require.main === module) {
  processPurchaseBill3()
    .then((res) => {
      console.log('\nPurchase bill 3 processed successfully:', res);
      return pool.end();
    })
    .catch((err) => {
      console.error('\nFailed to process purchase bill 3:', err);
      process.exit(1);
    });
}
