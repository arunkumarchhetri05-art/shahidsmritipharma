import { pool } from '../lib/db';
import { createAttributeDefinition } from '../lib/db/items';

async function seedVerticalAttributes() {
  console.log('Seeding initial attribute definitions for multi-vertical profiles...');

  const attributes = [
    // Medicines Attributes
    {
      name: 'Dosage Form',
      code: 'dosage_form',
      dataType: 'select' as const,
      options: ['Tablet', 'Capsule', 'Syrup', 'Injection', 'Ointment', 'Eye Drops'],
      isRequired: false,
      category: 'Medicines',
    },
    {
      name: 'Storage Condition',
      code: 'storage_condition',
      dataType: 'select' as const,
      options: ['Room Temperature (15-25°C)', 'Refrigerated (2-8°C)', 'Protect from Light', 'Deep Freeze'],
      isRequired: false,
      category: 'Medicines',
    },
    // Apparel Attributes
    {
      name: 'Size',
      code: 'apparel_size',
      dataType: 'select' as const,
      options: ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
      isRequired: false,
      category: 'Apparel',
    },
    {
      name: 'Fabric Material',
      code: 'fabric_material',
      dataType: 'select' as const,
      options: ['100% Cotton', 'Polyester Blend', 'Denim', 'Linen', 'Wool', 'Silk'],
      isRequired: false,
      category: 'Apparel',
    },
    {
      name: 'Fit Type',
      code: 'fit_type',
      dataType: 'select' as const,
      options: ['Regular Fit', 'Slim Fit', 'Relaxed Fit', 'Oversized'],
      isRequired: false,
      category: 'Apparel',
    },
    // Hardware Attributes
    {
      name: 'Warranty Period',
      code: 'warranty_years',
      dataType: 'select' as const,
      options: ['None', '6 Months', '1 Year', '2 Years', '5 Years Lifetime'],
      isRequired: false,
      category: 'Hardware',
    },
    {
      name: 'Power Rating / Voltage',
      code: 'power_rating',
      dataType: 'text' as const,
      isRequired: false,
      category: 'Hardware',
    },
    {
      name: 'Industrial Grade',
      code: 'is_industrial',
      dataType: 'boolean' as const,
      isRequired: false,
      category: 'Hardware',
    },
  ];

  for (const attr of attributes) {
    const created = await createAttributeDefinition(attr);
    console.log(`✓ Seeded attribute "${created.name}" (${created.code}) for category "${created.category}"`);
  }

  console.log('Seeding complete.');
  await pool.end();
}

seedVerticalAttributes().catch((err) => {
  console.error('Seed error:', err);
  process.exit(1);
});
