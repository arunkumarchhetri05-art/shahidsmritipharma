import { pool } from '../lib/db';
import { updateCompanyInfo } from '../lib/db/company';
import { seedBusinessType } from '../lib/db/business-types';
import { createFiscalYear, getAllFiscalYears } from '../lib/db/fiscal-years';
import { createItem, getAllItems } from '../lib/db/items';
import { addBatchToInventory } from '../lib/db/batch-inventory';
import { recordInventoryMovement } from '../lib/db/inventory-engine';
import { createSupplier, getAllSuppliers } from '../lib/db/suppliers';
import { createCustomer, getAllCustomers } from '../lib/db/customers';

export async function setupGautamHardware() {
  console.log('--- Setting up Gautam Hardware Shop ---');

  // 1. Company Setup
  console.log('1. Updating Company Profile to Gautam Hardware Shop...');
  const company = await updateCompanyInfo({
    name: 'Gautam Hardware Shop',
    address: 'Main Road, Ward No. 4, Biratnagar, Nepal',
    pan: '304892145',
    registrationNumber: 'GH-2083/84',
    currency: 'Rs',
    fiscalYearStart: '2026-07-16',
    logo: ''
  });
  console.log('Company Profile Updated:', company.name, company.fiscalYearStart);

  // 2. Business Vertical: Hardware
  console.log('2. Seeding Hardware Business Vertical Template...');
  await seedBusinessType('hardware');
  // Also set system_settings business_type
  const client = await pool.connect();
  try {
    await client.query(`
      INSERT INTO system_settings (key, value)
      VALUES ('business_type', $1)
      ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value
    `, [JSON.stringify({ typeId: 'hardware', configuredAt: new Date().toISOString(), configuredBy: 'admin' })]);
  } finally {
    client.release();
  }

  // 3. Fiscal Year 2026/27 Setup
  console.log('3. Setting up Fiscal Year 2026/27...');
  const allFY = await getAllFiscalYears();
  let fy2026 = allFY.find(f => f.name.includes('2026/27') || f.name.includes('2026-2027'));
  if (!fy2026) {
    fy2026 = await createFiscalYear({
      name: 'Fiscal Year 2026/27',
      startDate: '2026-07-16',
      endDate: '2027-07-15',
      isCurrent: true
    });
  } else {
    const fyClient = await pool.connect();
    try {
      await fyClient.query('UPDATE fiscal_years SET is_current = false WHERE is_current = true');
      await fyClient.query('UPDATE fiscal_years SET is_current = true WHERE id = $1', [fy2026.id]);
    } finally {
      fyClient.release();
    }
  }
  console.log('Fiscal Year 2026/27 Active:', fy2026.id, fy2026.name);

  // 4. Supplier & Customer Setup
  console.log('4. Setting up Supplier and Customer...');
  const suppliers = await getAllSuppliers();
  let supplier = suppliers.find(s => s.name.includes('National Hardware'));
  if (!supplier) {
    supplier = await createSupplier({
      name: 'National Hardware & Industrial Suppliers Ltd.',
      contactPerson: 'Ramesh Gautam',
      phone: '021-523456',
      email: 'sales@nationalhardware.com.np',
      address: 'Industrial Area, Biratnagar',
      panNumber: '301982734',
      taxNumber: '301982734',
      paymentTerms: 'Credit 30 Days'
    } as any);
  }
  console.log('Supplier:', supplier.name);

  const customers = await getAllCustomers();
  let customer = customers.find(c => c.name.includes('Bishal Builders'));
  if (!customer) {
    customer = await createCustomer({
      name: 'Bishal Builders & Contractors',
      phone: '9842011223',
      email: 'bishal.builders@gmail.com',
      address: 'Traffic Chowk, Biratnagar',
      panNumber: '309827163',
      creditLimit: 500000,
      outstandingBalance: 0
    } as any);
  }
  console.log('Customer:', customer.name);

  // 5. Setup the 10 Initial Hardware Items with Opening Stock
  console.log('5. Setting up the 10 Initial Hardware Items...');
  
  const hardwareStock10 = [
    {
      itemCode: 'HW-MAT-001',
      name: 'Shivam OPC Cement 50kg',
      category: 'Building Materials',
      unit: 'bag',
      costPrice: 720,
      price: 820,
      stock: 20,
      minStockLevel: 10,
      batch: 'CEM-2026-B1',
      manufacturer: 'Shivam Cements Ltd.',
      location: 'Godown A - Rack 1'
    },
    {
      itemCode: 'HW-MAT-002',
      name: 'Jagdamba TMT Rebar 12mm',
      category: 'Building Materials',
      unit: 'kg',
      costPrice: 92,
      price: 108,
      stock: 100,
      minStockLevel: 50,
      batch: 'TMT-12MM-01',
      manufacturer: 'Jagdamba Steels',
      location: 'Yard Floor'
    },
    {
      itemCode: 'HW-PLM-001',
      name: 'CPVC Pipe 1" x 10ft',
      category: 'Plumbing',
      unit: 'piece',
      costPrice: 310,
      price: 400,
      stock: 30,
      minStockLevel: 15,
      batch: 'CPVC-1IN-01',
      manufacturer: 'Astral Pipes',
      location: 'Pipe Rack B'
    },
    {
      itemCode: 'HW-PLM-002',
      name: 'Brass Bib Cock 1/2" Faucet',
      category: 'Plumbing',
      unit: 'piece',
      costPrice: 420,
      price: 580,
      stock: 15,
      minStockLevel: 5,
      batch: 'BBC-12-01',
      manufacturer: 'Prayag Sanitation',
      location: 'Shelf P3'
    },
    {
      itemCode: 'HW-ELE-001',
      name: 'Havells 9W Cool Day LED Bulb',
      category: 'Electrical Supplies',
      unit: 'piece',
      costPrice: 110,
      price: 175,
      stock: 50,
      minStockLevel: 20,
      batch: 'LED-9W-01',
      manufacturer: 'Havells India',
      location: 'Display Rack E1'
    },
    {
      itemCode: 'HW-ELE-002',
      name: 'Finolex 1.5 sq mm Copper Wire 90m',
      category: 'Electrical Supplies',
      unit: 'piece',
      costPrice: 1750,
      price: 2200,
      stock: 10,
      minStockLevel: 5,
      batch: 'WIRE-15-01',
      manufacturer: 'Finolex Cables',
      location: 'Shelf E4'
    },
    {
      itemCode: 'HW-TLS-001',
      name: 'Drop-Forged Steel Claw Hammer 500g',
      category: 'Hand Tools',
      unit: 'piece',
      costPrice: 320,
      price: 480,
      stock: 12,
      minStockLevel: 5,
      batch: 'HAM-500-01',
      manufacturer: 'Stanley Works',
      location: 'Tool Pegboard'
    },
    {
      itemCode: 'HW-TLS-002',
      name: 'Bosch GSB 13 RE 13mm Impact Drill',
      category: 'Power Tools',
      unit: 'piece',
      costPrice: 3200,
      price: 4100,
      stock: 5,
      minStockLevel: 2,
      batch: 'DRL-13RE-01',
      manufacturer: 'Bosch Power Tools',
      location: 'Power Tool Cabinet'
    },
    {
      itemCode: 'HW-FAS-001',
      name: 'Drywall Self-Tapping Screws Box (1000 pcs)',
      category: 'Fasteners',
      unit: 'box',
      costPrice: 260,
      price: 380,
      stock: 25,
      minStockLevel: 10,
      batch: 'SCR-DW-01',
      manufacturer: 'Hilti Fasteners',
      location: 'Bin F-12'
    },
    {
      itemCode: 'HW-TLS-003',
      name: '4" Metal Cutting Disc Heavy Duty',
      category: 'Hand Tools',
      unit: 'piece',
      costPrice: 40,
      price: 70,
      stock: 60,
      minStockLevel: 30,
      batch: 'DISC-4IN-01',
      manufacturer: 'Norton Abrasives',
      location: 'Bin T-08'
    }
  ];

  // 3 Purchase Items (also added to catalog so they can be purchased)
  const purchaseItems3 = [
    {
      itemCode: 'HW-PNT-001',
      name: 'Asian Paints Apex 20L Bucket',
      category: 'Paints',
      unit: 'can',
      costPrice: 4800,
      price: 5600,
      stock: 0,
      minStockLevel: 5,
      batch: 'APX-20L-P1',
      manufacturer: 'Asian Paints',
      location: 'Paint Rack P1'
    },
    {
      itemCode: 'HW-PLM-003',
      name: 'Watertec PVC Ball Valve 1"',
      category: 'Plumbing',
      unit: 'piece',
      costPrice: 180,
      price: 260,
      stock: 0,
      minStockLevel: 10,
      batch: 'BV-1IN-P1',
      manufacturer: 'Watertec Systems',
      location: 'Shelf P2'
    },
    {
      itemCode: 'HW-TLS-004',
      name: 'Stanley 5m/16ft Measuring Tape',
      category: 'Hand Tools',
      unit: 'piece',
      costPrice: 280,
      price: 390,
      stock: 0,
      minStockLevel: 5,
      batch: 'ST-5M-P1',
      manufacturer: 'Stanley Works',
      location: 'Tool Rack T1'
    }
  ];

  const allItems = await getAllItems();
  const existingMap = new Map(allItems.map(i => [i.name.toLowerCase().trim(), i]));

  for (const itemData of [...hardwareStock10, ...purchaseItems3]) {
    const existing = existingMap.get(itemData.name.toLowerCase().trim());
    let itemId = existing?.id;

    if (!existing) {
      console.log(`Creating item: ${itemData.name}`);
      const created = await createItem({
        name: itemData.name,
        category: itemData.category,
        unit: itemData.unit,
        costPrice: itemData.costPrice,
        price: itemData.price,
        stock: itemData.stock,
        minStockLevel: itemData.minStockLevel,
        itemCode: itemData.itemCode,
        batch: itemData.batch,
        manufacturer: itemData.manufacturer,
        location: itemData.location,
        expiryDate: '2028-12-31'
      });
      itemId = created.id;
    } else {
      console.log(`Item exists: ${itemData.name} (id: ${existing.id}), ensuring stock and cost price`);
      // Update item in db
      const client = await pool.connect();
      try {
        await client.query(`
          UPDATE items SET 
            cost_price = $1, 
            price = $2, 
            stock = $3, 
            batch = $4,
            category = $5,
            unit = $6,
            min_stock_level = $7,
            location = $8
          WHERE id = $9
        `, [
          itemData.costPrice, 
          itemData.price, 
          itemData.stock, 
          itemData.batch,
          itemData.category,
          itemData.unit,
          itemData.minStockLevel,
          itemData.location,
          existing.id
        ]);
      } finally {
        client.release();
      }
    }

    // Ensure batch inventory
    if (itemData.stock > 0 && itemId) {
      const client = await pool.connect();
      try {
        const existingBatch = await client.query(
          'SELECT id FROM batch_inventory WHERE medicine_id = $1 AND batch_number = $2',
          [itemId, itemData.batch]
        );
        if (existingBatch.rows.length === 0) {
          await client.query(
            `INSERT INTO batch_inventory (medicine_id, batch_number, expiry_date, quantity, cost_price, received_date, location)
             VALUES ($1, $2, $3, $4, $5, $6, $7)`,
            [itemId, itemData.batch, '2028-12-31', itemData.stock, itemData.costPrice, '2026-07-16', itemData.location]
          );
        } else {
          await client.query(
            `UPDATE batch_inventory SET quantity = $1, cost_price = $2, location = $3 WHERE id = $4`,
            [itemData.stock, itemData.costPrice, itemData.location, existingBatch.rows[0].id]
          );
        }
      } finally {
        client.release();
      }
    }
  }

  console.log('--- Gautam Hardware Setup Complete ---');
}

setupGautamHardware()
  .then(() => {
    console.log('Setup successfully completed.');
    process.exit(0);
  })
  .catch((err) => {
    console.error('Setup failed:', err);
    process.exit(1);
  });
