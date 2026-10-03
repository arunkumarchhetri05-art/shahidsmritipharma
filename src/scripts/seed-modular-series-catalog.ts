import { pool } from '../lib/db';

interface CatalogEntry {
  sNo: number;
  productName: string;
  whitePrice: number;
  chromePrice: number;
  boxCtn: string;
}

export const MODULAR_SERIES_SHEET: CatalogEntry[] = [
  { sNo: 1, productName: '1 gang switch', whitePrice: 205, chromePrice: 260, boxCtn: '10PCS/100PCS' },
  { sNo: 2, productName: '2 gang switch', whitePrice: 315, chromePrice: 400, boxCtn: '10PCS/100PCS' },
  { sNo: 3, productName: '3 gang switch', whitePrice: 430, chromePrice: 530, boxCtn: '10PCS/100PCS' },
  { sNo: 4, productName: '4 gang switch', whitePrice: 545, chromePrice: 670, boxCtn: '10PCS/100PCS' },
  { sNo: 5, productName: '6 gang switch', whitePrice: 850, chromePrice: 1075, boxCtn: '6PCS/60PCS' },
  { sNo: 6, productName: '8 gang switch', whitePrice: 1060, chromePrice: 1315, boxCtn: '6PCS/60PCS' },
  { sNo: 7, productName: '10 gang switch', whitePrice: 1285, chromePrice: 1540, boxCtn: '6PCS/60PCS' },
  { sNo: 8, productName: '5/13/15A power socket', whitePrice: 520, chromePrice: 620, boxCtn: '10PCS/100PCS' },
  { sNo: 9, productName: 'double power socket', whitePrice: 1025, chromePrice: 1220, boxCtn: '6PCS/60PCS' },
  { sNo: 10, productName: '2gang switch + MF', whitePrice: 570, chromePrice: 650, boxCtn: '10PCS/100PCS' },
  { sNo: 11, productName: '4gang switch + MF', whitePrice: 790, chromePrice: 980, boxCtn: '6PCS/60PCS' },
  { sNo: 12, productName: '6gang switch + MF', whitePrice: 1025, chromePrice: 1220, boxCtn: '6PCS/60PCS' },
  { sNo: 13, productName: 'Bell switch', whitePrice: 360, chromePrice: 400, boxCtn: '10PCS/100PCS' },
  { sNo: 14, productName: 'LAN socket', whitePrice: 555, chromePrice: 700, boxCtn: '10PCS/100PCS' },
  { sNo: 15, productName: 'TV socket', whitePrice: 315, chromePrice: 420, boxCtn: '10PCS/100PCS' },
  { sNo: 16, productName: 'TEL socket', whitePrice: 315, chromePrice: 420, boxCtn: '10PCS/100PCS' },
  { sNo: 17, productName: 'TV+TEL socket', whitePrice: 475, chromePrice: 600, boxCtn: '10PCS/100PCS' },
  { sNo: 18, productName: '20A DP 2way s', whitePrice: 750, chromePrice: 860, boxCtn: '10PCS/100PCS' },
  { sNo: 19, productName: '1 way knob', whitePrice: 120, chromePrice: 140, boxCtn: '80PCS/800 PER CTN' },
  { sNo: 20, productName: '2-way knob', whitePrice: 120, chromePrice: 150, boxCtn: '80 PCS/800 PER CTN' },
  { sNo: 21, productName: '2 pin knobs', whitePrice: 120, chromePrice: 150, boxCtn: '80PCS/800 PER CTN' },
  { sNo: 22, productName: 'Step dimmer knob', whitePrice: 600, chromePrice: 760, boxCtn: '40PCS/400 PER CTN' },
  { sNo: 23, productName: 'LAN socket KNOB', whitePrice: 380, chromePrice: 510, boxCtn: '40PCS/400 PER CTN' },
  { sNo: 24, productName: 'Bell knob', whitePrice: 120, chromePrice: 150, boxCtn: '40PCS/400 PER CTN' },
  { sNo: 25, productName: 'blank plate 3*3', whitePrice: 120, chromePrice: 0, boxCtn: '20PCS/200PCS' },
  { sNo: 26, productName: 'blank plate 3*5', whitePrice: 190, chromePrice: 0, boxCtn: '12PCS/120PCS' },
];

interface NewItemToInsert {
  itemCode: string;
  itemId: string;
  name: string;
  series: 'White' | 'Chrome';
  description: string;
  category: string;
  unit: string;
  costPrice: number;
  price: number;
  mrp: number;
  packaging: string;
}

export async function seedModularSeriesCatalog() {
  const client = await pool.connect();
  try {
    console.log('=== Seeding Modular Series Catalog into Item Setup ===');

    // 1. Get current max item_code
    const maxRes = await client.query(`
      SELECT MAX(CAST(SUBSTRING(item_code FROM 6) AS INTEGER)) as max_num
      FROM public.items
      WHERE item_code LIKE 'ELEC-%';
    `);
    let nextNum = (maxRes.rows[0].max_num || 165) + 1;
    console.log(`Starting next ELEC item code from: ELEC-${String(nextNum).padStart(3, '0')}`);

    const itemsToInsert: NewItemToInsert[] = [];

    for (const row of MODULAR_SERIES_SHEET) {
      // 1. White Series
      if (row.whitePrice > 0) {
        const itemNum = nextNum++;
        const code = `ELEC-${String(itemNum).padStart(3, '0')}`;
        const id = `item-elec-${String(itemNum).padStart(3, '0')}`;
        const standardizedName = formatItemName(row.productName, 'White');
        const cost = Math.round(row.whitePrice * 0.75 * 100) / 100; // Estimated 25% wholesale margin

        itemsToInsert.push({
          itemCode: code,
          itemId: id,
          name: standardizedName,
          series: 'White',
          description: `${row.productName} (White Series) - Packing: ${row.boxCtn}`,
          category: 'Switches & Sockets',
          unit: 'piece',
          costPrice: cost,
          price: row.whitePrice,
          mrp: row.whitePrice,
          packaging: row.boxCtn,
        });
      }

      // 2. Chrome Series (if chromePrice > 0)
      if (row.chromePrice > 0) {
        const itemNum = nextNum++;
        const code = `ELEC-${String(itemNum).padStart(3, '0')}`;
        const id = `item-elec-${String(itemNum).padStart(3, '0')}`;
        const standardizedName = formatItemName(row.productName, 'Chrome');
        const cost = Math.round(row.chromePrice * 0.75 * 100) / 100;

        itemsToInsert.push({
          itemCode: code,
          itemId: id,
          name: standardizedName,
          series: 'Chrome',
          description: `${row.productName} (Chrome Luxury Series) - Packing: ${row.boxCtn}`,
          category: 'Switches & Sockets',
          unit: 'piece',
          costPrice: cost,
          price: row.chromePrice,
          mrp: row.chromePrice,
          packaging: row.boxCtn,
        });
      }
    }

    console.log(`Total new items to register: ${itemsToInsert.length}`);

    // Insert each into public.items
    for (const item of itemsToInsert) {
      await client.query(`
        INSERT INTO public.items (
          id, item_code, name, generic_name, category, unit,
          cost_price, price, mrp, stock, min_stock_level, max_stock_level,
          tax_category_id, is_serialized, requires_prescription, is_controlled,
          created_at, updated_at
        ) VALUES (
          $1, $2, $3, $4, $5, $6,
          $7, $8, $9, 0, 5, 50,
          'tax-cat-exempt', false, false, false,
          NOW(), NOW()
        )
        ON CONFLICT (id) DO UPDATE SET
          name = EXCLUDED.name,
          generic_name = EXCLUDED.generic_name,
          category = EXCLUDED.category,
          unit = EXCLUDED.unit,
          cost_price = EXCLUDED.cost_price,
          price = EXCLUDED.price,
          mrp = EXCLUDED.mrp,
          updated_at = NOW();
      `, [
        item.itemId,
        item.itemCode,
        item.name,
        item.description,
        item.category,
        item.unit,
        item.costPrice,
        item.price,
        item.mrp,
      ]);
    }

    console.log('Successfully registered all modular catalog items into public.items!');

    // Query summary
    const countRes = await client.query(`
      SELECT count(*) as total_count FROM public.items WHERE item_code LIKE 'ELEC-%';
    `);
    console.log(`Total ELEC items in database now: ${countRes.rows[0].total_count}`);

    return {
      addedCount: itemsToInsert.length,
      startCode: itemsToInsert[0].itemCode,
      endCode: itemsToInsert[itemsToInsert.length - 1].itemCode,
      items: itemsToInsert,
    };
  } finally {
    client.release();
  }
}

function formatItemName(rawName: string, series: 'White' | 'Chrome'): string {
  // Clean product name and title-case
  let name = rawName.trim();
  
  if (name.toLowerCase() === '1 gang switch') name = 'Modular Switch 1-Gang';
  else if (name.toLowerCase() === '2 gang switch') name = 'Modular Switch 2-Gang';
  else if (name.toLowerCase() === '3 gang switch') name = 'Modular Switch 3-Gang';
  else if (name.toLowerCase() === '4 gang switch') name = 'Modular Switch 4-Gang';
  else if (name.toLowerCase() === '6 gang switch') name = 'Modular Switch 6-Gang';
  else if (name.toLowerCase() === '8 gang switch') name = 'Modular Switch 8-Gang';
  else if (name.toLowerCase() === '10 gang switch') name = 'Modular Switch 10-Gang';
  else if (name.toLowerCase() === '5/13/15a power socket') name = 'Power Socket Universal 5/13/15A';
  else if (name.toLowerCase() === 'double power socket') name = 'Double Power Socket';
  else if (name.toLowerCase() === '2gang switch + mf') name = '2-Gang Switch + Multi Socket (MF)';
  else if (name.toLowerCase() === '4gang switch + mf') name = '4-Gang Switch + Multi Socket (MF)';
  else if (name.toLowerCase() === '6gang switch + mf') name = '6-Gang Switch + Multi Socket (MF)';
  else if (name.toLowerCase() === 'bell switch') name = 'Modular Bell Push Switch';
  else if (name.toLowerCase() === 'lan socket') name = 'Modular LAN Socket RJ45';
  else if (name.toLowerCase() === 'tv socket') name = 'Modular TV Socket Coaxial';
  else if (name.toLowerCase() === 'tel socket') name = 'Modular Telephone Socket RJ11';
  else if (name.toLowerCase() === 'tv+tel socket') name = 'Dual TV + Telephone Socket';
  else if (name.toLowerCase() === '20a dp 2way s') name = '20A DP 2-Way Switch with Indicator';
  else if (name.toLowerCase() === '1 way knob') name = 'Modular 1-Way Switch Knob';
  else if (name.toLowerCase() === '2-way knob') name = 'Modular 2-Way Switch Knob';
  else if (name.toLowerCase() === '2 pin knobs') name = 'Modular 2-Pin Socket Knob';
  else if (name.toLowerCase() === 'step dimmer knob') name = 'Modular Step Dimmer Regulator Knob';
  else if (name.toLowerCase() === 'lan socket knob') name = 'Modular LAN RJ45 Socket Knob';
  else if (name.toLowerCase() === 'bell knob') name = 'Modular Bell Push Switch Knob';
  else if (name.toLowerCase() === 'blank plate 3*3') name = 'Modular Blank Plate 3x3';
  else if (name.toLowerCase() === 'blank plate 3*5') name = 'Modular Blank Plate 3x5';

  return `${name} (${series} Series)`;
}

if (require.main === module) {
  seedModularSeriesCatalog()
    .then((res) => {
      console.log(`\nModular catalog seeded successfully: Added ${res.addedCount} items (${res.startCode} to ${res.endCode})`);
      return pool.end();
    })
    .catch((err) => {
      console.error('\nFailed to seed modular catalog:', err);
      process.exit(1);
    });
}
