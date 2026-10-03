import { pool } from '../lib/db';

interface MasterItemDef {
  sNo: number;
  name: string;
  description: string;
  category: string;
  unit: string;
}

export const ELECTRIC_MASTER_CATALOG: MasterItemDef[] = [
  // Lighting & Bulbs (1 - 26)
  { sNo: 1, name: 'LED Bulb 3W', description: 'Pin-type LED bulb', category: 'Lighting & Bulbs', unit: 'piece' },
  { sNo: 2, name: 'LED Bulb 5W', description: 'Pin-type LED bulb', category: 'Lighting & Bulbs', unit: 'piece' },
  { sNo: 3, name: 'LED Bulb 7W', description: 'Pin-type LED bulb', category: 'Lighting & Bulbs', unit: 'piece' },
  { sNo: 4, name: 'LED Bulb 9W', description: 'Pin-type LED bulb', category: 'Lighting & Bulbs', unit: 'piece' },
  { sNo: 5, name: 'LED Bulb 12W', description: 'Pin-type LED bulb', category: 'Lighting & Bulbs', unit: 'piece' },
  { sNo: 6, name: 'LED Bulb 15W', description: 'Pin-type LED bulb', category: 'Lighting & Bulbs', unit: 'piece' },
  { sNo: 7, name: 'LED Bulb 18W', description: 'Pin-type LED bulb', category: 'Lighting & Bulbs', unit: 'piece' },
  { sNo: 8, name: 'LED Bulb 20W', description: 'Pin-type LED bulb', category: 'Lighting & Bulbs', unit: 'piece' },
  { sNo: 9, name: 'LED Bulb 30W', description: 'Pin-type LED bulb', category: 'Lighting & Bulbs', unit: 'piece' },
  { sNo: 10, name: 'LED Bulb 40W', description: 'Pin-type LED bulb', category: 'Lighting & Bulbs', unit: 'piece' },
  { sNo: 11, name: 'LED Bulb 50W', description: 'Pin-type LED bulb', category: 'Lighting & Bulbs', unit: 'piece' },
  { sNo: 12, name: 'LED Bulb E27 5W', description: 'Screw-type LED bulb', category: 'Lighting & Bulbs', unit: 'piece' },
  { sNo: 13, name: 'LED Bulb E27 9W', description: 'Screw-type LED bulb', category: 'Lighting & Bulbs', unit: 'piece' },
  { sNo: 14, name: 'LED Bulb E27 15W', description: 'Screw-type LED bulb', category: 'Lighting & Bulbs', unit: 'piece' },
  { sNo: 15, name: 'LED Bulb E27 30W', description: 'Screw-type LED bulb', category: 'Lighting & Bulbs', unit: 'piece' },
  { sNo: 16, name: 'Charging Bulb 7W', description: 'Rechargeable emergency bulb', category: 'Lighting & Bulbs', unit: 'piece' },
  { sNo: 17, name: 'Charging Bulb 15W', description: 'Rechargeable emergency bulb', category: 'Lighting & Bulbs', unit: 'piece' },
  { sNo: 18, name: 'Concealed Apollo Bulb 5W', description: 'Concealed-mount LED', category: 'Lighting & Bulbs', unit: 'piece' },
  { sNo: 19, name: 'Concealed Apollo Bulb 12W', description: 'Concealed-mount LED', category: 'Lighting & Bulbs', unit: 'piece' },
  { sNo: 20, name: 'DOM Tulip Bulb 6W', description: 'Dome-shaped LED', category: 'Lighting & Bulbs', unit: 'piece' },
  { sNo: 21, name: 'DOM Tulip Bulb 12W', description: 'Dome-shaped LED', category: 'Lighting & Bulbs', unit: 'piece' },
  { sNo: 22, name: 'LED Tube Light 2ft', description: 'Batten-type LED tube', category: 'Lighting & Bulbs', unit: 'piece' },
  { sNo: 23, name: 'LED Tube Light 4ft', description: 'Batten-type LED tube', category: 'Lighting & Bulbs', unit: 'piece' },
  { sNo: 24, name: 'LED Panel Light', description: 'Round/square ceiling panel', category: 'Lighting & Bulbs', unit: 'piece' },
  { sNo: 25, name: 'LED Flood Light', description: 'Outdoor flood light, 10-100W', category: 'Lighting & Bulbs', unit: 'piece' },
  { sNo: 26, name: 'Decorative String Light', description: 'Fairy/festive lighting', category: 'Lighting & Bulbs', unit: 'set' },

  // Holders & Tops (27 - 29)
  { sNo: 27, name: 'Batten Holder', description: 'Bulb holder, batten type', category: 'Holders & Tops', unit: 'piece' },
  { sNo: 28, name: 'Pendant Holder', description: 'Bulb holder, hanging type', category: 'Holders & Tops', unit: 'piece' },
  { sNo: 29, name: 'Angle Holder', description: 'Bulb holder, angle-mount', category: 'Holders & Tops', unit: 'piece' },

  // Wires & Cables (30 - 46)
  { sNo: 30, name: 'House Wire 0.75mm', description: 'Copper wire, per coil', category: 'Wires & Cables', unit: 'coil' },
  { sNo: 31, name: 'House Wire 1mm', description: 'Copper wire, per coil', category: 'Wires & Cables', unit: 'coil' },
  { sNo: 32, name: 'House Wire 1.5mm', description: 'Copper wire, per coil', category: 'Wires & Cables', unit: 'coil' },
  { sNo: 33, name: 'House Wire 2.5mm', description: 'Copper wire, per coil', category: 'Wires & Cables', unit: 'coil' },
  { sNo: 34, name: 'House Wire 4mm', description: 'Copper wire, per coil', category: 'Wires & Cables', unit: 'coil' },
  { sNo: 35, name: 'House Wire 6mm', description: 'Copper wire, per coil', category: 'Wires & Cables', unit: 'coil' },
  { sNo: 36, name: 'Wire 40/60 (Prakash)', description: 'Local-brand house wire', category: 'Wires & Cables', unit: 'roll' },
  { sNo: 37, name: 'Wire 23/60 (Janata)', description: 'Local-brand house wire', category: 'Wires & Cables', unit: 'roll' },
  { sNo: 38, name: 'Submersible Cable', description: 'Cable for submersible pumps', category: 'Wires & Cables', unit: 'meter' },
  { sNo: 39, name: 'Coaxial / TV Cable', description: 'Antenna/dish cable', category: 'Wires & Cables', unit: 'meter' },
  { sNo: 40, name: 'Telephone Wire', description: 'Landline wiring cable', category: 'Wires & Cables', unit: 'meter' },
  { sNo: 41, name: 'Doorbell Wire', description: 'Bell circuit wire', category: 'Wires & Cables', unit: 'meter' },
  { sNo: 42, name: 'Earth Wire (bare copper)', description: 'Grounding wire', category: 'Wires & Cables', unit: 'meter' },
  { sNo: 43, name: 'Black Cord (S.K.)', description: 'Flexible 2-core cord', category: 'Wires & Cables', unit: 'piece' },
  { sNo: 44, name: 'Wireless Cord', description: 'Flexible cord, generic', category: 'Wires & Cables', unit: 'piece' },
  { sNo: 45, name: 'Insulation Tape', description: 'PVC electrical tape', category: 'Wires & Cables', unit: 'roll' },
  { sNo: 46, name: 'PVC Casing/Capping', description: 'Wire concealment channel', category: 'Wires & Cables', unit: 'piece' },

  // Distribution Boxes & Switchgears (47 - 60)
  { sNo: 47, name: 'PVC DB 4-way', description: 'Distribution box, PVC', category: 'Distribution Boxes & Switchgears', unit: 'piece' },
  { sNo: 48, name: 'PVC DB 6-way', description: 'Distribution box, PVC', category: 'Distribution Boxes & Switchgears', unit: 'piece' },
  { sNo: 49, name: 'PVC DB 8-way', description: 'Distribution box, PVC', category: 'Distribution Boxes & Switchgears', unit: 'piece' },
  { sNo: 50, name: 'PVC DB 12-way', description: 'Distribution box, PVC', category: 'Distribution Boxes & Switchgears', unit: 'piece' },
  { sNo: 51, name: 'PVC DB 18-way', description: 'Distribution box, PVC', category: 'Distribution Boxes & Switchgears', unit: 'piece' },
  { sNo: 52, name: 'Metal DB 6-way', description: 'Distribution box, metal', category: 'Distribution Boxes & Switchgears', unit: 'piece' },
  { sNo: 53, name: 'Metal DB 10-way', description: 'Distribution box, metal', category: 'Distribution Boxes & Switchgears', unit: 'piece' },
  { sNo: 54, name: 'Metal DB 12-way', description: 'Distribution box, metal', category: 'Distribution Boxes & Switchgears', unit: 'piece' },
  { sNo: 55, name: 'SPMCB (single pole)', description: 'Miniature circuit breaker, e.g. Vsafe', category: 'Distribution Boxes & Switchgears', unit: 'piece' },
  { sNo: 56, name: 'DPMCB (double pole)', description: 'Miniature circuit breaker, e.g. Vsafe', category: 'Distribution Boxes & Switchgears', unit: 'piece' },
  { sNo: 57, name: 'RCCB / ELCB', description: 'Residual current breaker', category: 'Distribution Boxes & Switchgears', unit: 'piece' },
  { sNo: 58, name: 'Isolator', description: 'Circuit isolator switch', category: 'Distribution Boxes & Switchgears', unit: 'piece' },
  { sNo: 59, name: 'Changeover Switch', description: 'Manual power changeover', category: 'Distribution Boxes & Switchgears', unit: 'piece' },
  { sNo: 60, name: 'Bus Bar', description: 'Neutral/earth bus bar', category: 'Distribution Boxes & Switchgears', unit: 'piece' },

  // Switches & Sockets (61 - 74)
  { sNo: 61, name: 'Modular Switch 1-Gang', description: 'Wall switch, PC/WH', category: 'Switches & Sockets', unit: 'piece' },
  { sNo: 62, name: 'Modular Switch 2-Gang', description: 'Wall switch, PC/WH', category: 'Switches & Sockets', unit: 'piece' },
  { sNo: 63, name: 'Modular Switch 3-Gang', description: 'Wall switch, PC/WH', category: 'Switches & Sockets', unit: 'piece' },
  { sNo: 64, name: 'Modular Switch 4-Gang', description: 'Wall switch, PC/WH', category: 'Switches & Sockets', unit: 'piece' },
  { sNo: 65, name: '2-Way Switch / Knob', description: 'Two-way control switch', category: 'Switches & Sockets', unit: 'piece' },
  { sNo: 66, name: 'Bell Push Switch', description: 'Doorbell push button', category: 'Switches & Sockets', unit: 'piece' },
  { sNo: 67, name: 'Dimmer Switch', description: 'Fan/light dimmer', category: 'Switches & Sockets', unit: 'piece' },
  { sNo: 68, name: '2-Pin Socket', description: 'Standard 2-pin socket', category: 'Switches & Sockets', unit: 'piece' },
  { sNo: 69, name: '3-Pin Socket 6A', description: 'Standard 3-pin socket', category: 'Switches & Sockets', unit: 'piece' },
  { sNo: 70, name: '3-Pin Socket 16A', description: 'Heavy-duty 3-pin socket', category: 'Switches & Sockets', unit: 'piece' },
  { sNo: 71, name: 'Double Power Socket', description: 'Twin socket unit', category: 'Switches & Sockets', unit: 'piece' },
  { sNo: 72, name: 'Multi Socket (6+)', description: 'Multi-outlet socket', category: 'Switches & Sockets', unit: 'piece' },
  { sNo: 73, name: 'Blank Plate', description: 'Cover plate, no switch', category: 'Switches & Sockets', unit: 'piece' },
  { sNo: 74, name: 'Sunmica Plate', description: 'Decorative cover plate', category: 'Switches & Sockets', unit: 'piece' },

  // Conduit & Boxes (75 - 87)
  { sNo: 75, name: 'GI Box 3x3', description: 'Galvanized iron box', category: 'Conduit & Boxes', unit: 'piece' },
  { sNo: 76, name: 'GI Box 3x4', description: 'Galvanized iron box', category: 'Conduit & Boxes', unit: 'piece' },
  { sNo: 77, name: 'GI Box 3x5', description: 'Galvanized iron box', category: 'Conduit & Boxes', unit: 'piece' },
  { sNo: 78, name: 'GI Box 3x8', description: 'Galvanized iron box', category: 'Conduit & Boxes', unit: 'piece' },
  { sNo: 79, name: 'GI Box 5x5', description: 'Galvanized iron box', category: 'Conduit & Boxes', unit: 'piece' },
  { sNo: 80, name: 'PVC Box 3x3', description: 'Plastic switch box', category: 'Conduit & Boxes', unit: 'pack' },
  { sNo: 81, name: 'PVC Box 3x5', description: 'Plastic switch box', category: 'Conduit & Boxes', unit: 'pack' },
  { sNo: 82, name: 'PVC Conduit Pipe 1/2 Inch', description: 'Wiring conduit pipe', category: 'Conduit & Boxes', unit: 'piece' },
  { sNo: 83, name: 'PVC Conduit Pipe 3/4 Inch', description: 'Wiring conduit pipe', category: 'Conduit & Boxes', unit: 'piece' },
  { sNo: 84, name: 'PVC Conduit Pipe 1 Inch', description: 'Wiring conduit pipe', category: 'Conduit & Boxes', unit: 'piece' },
  { sNo: 85, name: 'Conduit Bend/Elbow', description: 'Pipe fitting accessory', category: 'Conduit & Boxes', unit: 'piece' },
  { sNo: 86, name: 'Junction Box', description: 'Wire joint housing', category: 'Conduit & Boxes', unit: 'piece' },
  { sNo: 87, name: 'Deep Gang Box', description: 'Extra-depth switch box', category: 'Conduit & Boxes', unit: 'piece' },

  // Holders & Tops (continued, 88 - 91)
  { sNo: 88, name: '2-Pin Plug/Top', description: 'Appliance plug', category: 'Holders & Tops', unit: 'piece' },
  { sNo: 89, name: '3-Pin Plug/Top (ABN)', description: 'Branded appliance plug', category: 'Holders & Tops', unit: 'piece' },
  { sNo: 90, name: 'Multi-Plug Adapter', description: 'Multi-device adapter', category: 'Holders & Tops', unit: 'piece' },
  { sNo: 91, name: 'Extension Board Top', description: 'Extension cord top unit', category: 'Holders & Tops', unit: 'piece' },

  // Electrical Tools (92 - 99)
  { sNo: 92, name: 'Line Tester', description: 'Voltage test screwdriver', category: 'Electrical Tools', unit: 'piece' },
  { sNo: 93, name: 'Digital Multimeter', description: 'Electrical measuring tool', category: 'Electrical Tools', unit: 'piece' },
  { sNo: 94, name: 'Wire Stripper', description: 'Cable stripping tool', category: 'Electrical Tools', unit: 'piece' },
  { sNo: 95, name: 'Heavy-Duty Wire Cutter', description: 'Cutting tool', category: 'Electrical Tools', unit: 'piece' },
  { sNo: 96, name: 'Drill Bit (assorted mm)', description: 'Drilling accessory', category: 'Electrical Tools', unit: 'piece' },
  { sNo: 97, name: 'Insulated Screwdriver Set', description: "Electrician's screwdriver set", category: 'Electrical Tools', unit: 'set' },
  { sNo: 98, name: 'Soldering Iron', description: 'Wire joining tool', category: 'Electrical Tools', unit: 'piece' },
  { sNo: 99, name: 'Crimping Tool', description: 'Connector crimping tool', category: 'Electrical Tools', unit: 'piece' },

  // Electrical Supplies (100 - 108)
  { sNo: 100, name: 'Fuse Wire', description: 'Rewireable fuse wire', category: 'Electrical Supplies', unit: 'roll' },
  { sNo: 101, name: 'Cartridge Fuse', description: 'Fuse cartridge', category: 'Electrical Supplies', unit: 'piece' },
  { sNo: 102, name: 'Cable Ties', description: 'Wire bundling ties', category: 'Electrical Supplies', unit: 'pack' },
  { sNo: 103, name: 'Terminal Block/Connector', description: 'Wire joining connector', category: 'Electrical Supplies', unit: 'piece' },
  { sNo: 104, name: 'PVC Tape', description: 'General-purpose electrical tape', category: 'Electrical Supplies', unit: 'roll' },
  { sNo: 105, name: 'Ceiling Rose', description: 'Wiring junction cover', category: 'Electrical Supplies', unit: 'piece' },
  { sNo: 106, name: 'Wire Clips/Clamps', description: 'Wire fixing clips', category: 'Electrical Supplies', unit: 'pack' },
  { sNo: 107, name: 'Sub Meter (RTC)', description: 'Prepaid/sub electric meter', category: 'Electrical Supplies', unit: 'piece' },
  { sNo: 108, name: 'Earthing Rod & Accessories', description: 'Grounding rod set', category: 'Electrical Supplies', unit: 'set' },
];

export async function seedElectricMasterCatalog() {
  const client = await pool.connect();
  try {
    console.log(`Starting to seed ${ELECTRIC_MASTER_CATALOG.length} electric shop master catalog items...`);

    let inserted = 0;
    let updated = 0;

    for (const item of ELECTRIC_MASTER_CATALOG) {
      const codeNumber = String(item.sNo).padStart(3, '0');
      const itemCode = `ELEC-${codeNumber}`;
      const itemId = `item-elec-${codeNumber}`;

      const res = await client.query(`
        INSERT INTO public.items (
          id, item_code, name, generic_name, category, unit,
          cost_price, price, mrp, stock, min_stock_level, max_stock_level,
          tax_category_id, is_serialized, requires_prescription, is_controlled,
          created_at, updated_at
        ) VALUES (
          $1, $2, $3, $4, $5, $6,
          0.00, 0.00, 0.00, 0, 5, 100,
          'tax-cat-exempt', false, false, false,
          NOW(), NOW()
        )
        ON CONFLICT (id) DO UPDATE SET
          name = EXCLUDED.name,
          generic_name = EXCLUDED.generic_name,
          category = EXCLUDED.category,
          unit = EXCLUDED.unit,
          updated_at = NOW()
        RETURNING id;
      `, [itemId, itemCode, item.name, item.description, item.category, item.unit]);

      if (res.rows.length > 0) {
        inserted++;
      }
    }

    console.log(`Successfully registered ${inserted} master items in public.items table!`);
    return inserted;
  } finally {
    client.release();
  }
}

if (require.main === module) {
  seedElectricMasterCatalog()
    .then(() => pool.end())
    .catch((err) => {
      console.error('Failed to seed master catalog:', err);
      process.exit(1);
    });
}
