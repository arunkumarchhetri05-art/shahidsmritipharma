import { pool } from '../lib/db';
import { getAllItems } from '../lib/db/items';
import { getAllSuppliers } from '../lib/db/suppliers';
import { getAllCustomers } from '../lib/db/customers';
import { createPurchaseOrder } from '../lib/db/purchase-orders';
import { createSale } from '../lib/db/sales';

export async function executeHardwareTransactions() {
  console.log('=== Executing Gautam Hardware Transactions ===');

  const items = await getAllItems();
  const itemMap = new Map(items.map(i => [i.name.toLowerCase().trim(), i]));

  const suppliers = await getAllSuppliers();
  const supplier: any = suppliers.find(s => s.name.includes('National Hardware')) || suppliers[0];

  const customers = await getAllCustomers();
  const customer: any = customers.find(c => c.name.includes('Bishal Builders')) || customers[0];

  // -------------------------------------------------------------
  // 1. PURCHASE ENTRY: 3 Items
  // -------------------------------------------------------------
  console.log('\n--- 1. Executing Purchase Entry (3 Items) ---');
  const paintItem = itemMap.get('asian paints apex 20l bucket')!;
  const valveItem = itemMap.get('watertec pvc ball valve 1"')!;
  const tapeItem = itemMap.get('stanley 5m/16ft measuring tape')!;

  if (!paintItem || !valveItem || !tapeItem) {
    throw new Error('Purchase items not found in catalog');
  }

  const purchaseItems = [
    {
      medicineId: paintItem.id,
      quantity: 15,
      costPrice: 4800,
      price: 5600,
      gross: 15 * 4800,
      batchNumber: 'APX-2026-01',
      expiryDate: '2028-12-31'
    },
    {
      medicineId: valveItem.id,
      quantity: 40,
      costPrice: 180,
      price: 260,
      gross: 40 * 180,
      batchNumber: 'BV-2026-01',
      expiryDate: '2029-12-31'
    },
    {
      medicineId: tapeItem.id,
      quantity: 20,
      costPrice: 280,
      price: 390,
      gross: 20 * 280,
      batchNumber: 'ST-2026-01',
      expiryDate: '2030-12-31'
    }
  ];

  const purchaseSubtotal = purchaseItems.reduce((acc, i) => acc + i.gross, 0); // 84800
  const poDate = '2026-08-10';

  const po = await createPurchaseOrder({
    date: poDate,
    supplierId: supplier.id,
    supplierName: supplier.name,
    supplierPan: supplier.panNumber || '301982734',
    supplierContact: supplier.phone || '021-523456',
    subtotal: purchaseSubtotal,
    discount: 0,
    vat: 0,
    total: purchaseSubtotal,
    items: purchaseItems,
    isPurchaseReturn: false
  });
  console.log(`Purchase Order Created: Ref ${po.id}, Total: Rs. ${po.total} for 3 items`);

  // -------------------------------------------------------------
  // 2. PURCHASE RETURN: 2 Items
  // -------------------------------------------------------------
  console.log('\n--- 2. Executing Purchase Return (2 Items) ---');
  const returnItems = [
    {
      medicineId: paintItem.id,
      quantity: 2, // Return 2 buckets
      costPrice: 4800,
      price: 5600,
      gross: 2 * 4800,
      batchNumber: 'APX-2026-01'
    },
    {
      medicineId: valveItem.id,
      quantity: 5, // Return 5 valves
      costPrice: 180,
      price: 260,
      gross: 5 * 180,
      batchNumber: 'BV-2026-01'
    }
  ];

  const returnSubtotal = returnItems.reduce((acc, i) => acc + i.gross, 0); // 9600 + 900 = 10500
  const prDate = '2026-08-15';

  const pr = await createPurchaseOrder({
    date: prDate,
    supplierId: supplier.id,
    supplierName: supplier.name,
    supplierPan: supplier.panNumber || '301982734',
    supplierContact: supplier.phone || '021-523456',
    subtotal: returnSubtotal,
    discount: 0,
    vat: 0,
    total: returnSubtotal,
    items: returnItems,
    isPurchaseReturn: true
  });
  console.log(`Purchase Return Created: Ref ${pr.id}, Total Return: Rs. ${pr.total} for 2 items`);

  // -------------------------------------------------------------
  // 3. SALES ORDER (POS Billing): 4 Items
  // -------------------------------------------------------------
  console.log('\n--- 3. Executing Sales POS Billing (4 Items) ---');
  const cementItem = itemMap.get('shivam opc cement 50kg')!;
  const wireItem = itemMap.get('finolex 1.5 sq mm copper wire 90m')!;
  const drillItem = itemMap.get('bosch gsb 13 re 13mm impact drill')!;
  const bulbItem = itemMap.get('havells 9w cool day led bulb')!;

  if (!cementItem || !wireItem || !drillItem || !bulbItem) {
    throw new Error('Sales items not found in catalog');
  }

  const saleItems = [
    {
      medicineId: cementItem.id,
      quantity: 5, // 5 bags @ 820 = 4100
      price: 820,
      costPrice: 720
    },
    {
      medicineId: wireItem.id,
      quantity: 2, // 2 coils @ 2200 = 4400
      price: 2200,
      costPrice: 1750
    },
    {
      medicineId: drillItem.id,
      quantity: 1, // 1 unit @ 4100 = 4100
      price: 4100,
      costPrice: 3200
    },
    {
      medicineId: bulbItem.id,
      quantity: 4, // 4 pcs @ 175 = 700
      price: 175,
      costPrice: 110
    }
  ];

  const saleSubtotal = saleItems.reduce((acc, i) => acc + (i.quantity * i.price), 0); // 13,300
  const saleDate = '2026-08-20';

  const sale = await createSale({
    date: saleDate,
    subtotal: saleSubtotal,
    tax: 0,
    total: saleSubtotal,
    customerInfo: `${customer.name} (PAN: ${customer.panNumber})`,
    doctorName: 'Walk-in Contractor Counter',
    items: saleItems
  });
  console.log(`Sales Invoice Created: Ref ${sale.id}, Total: Rs. ${sale.total} for 4 items`);

  console.log('\n=== All Transactions Successfully Executed ===');
}

executeHardwareTransactions()
  .then(() => {
    console.log('Finished successfully.');
    process.exit(0);
  })
  .catch((err) => {
    console.error('Transactions failed:', err);
    process.exit(1);
  });
