import { toAD, toBS } from '@/lib/nepali-date-converter';

// Test the conversion from BS to AD
// Nepali Date: 2082-07-28
// English Date: 24-Oct-25 (2025-10-24)

console.log('Testing date conversion...');
console.log('Nepali Date: 2082-07-28');
console.log('Expected English Date: 2025-10-24');

try {
  const adDate = toAD({ year: 2082, month: 7, day: 28 });
  console.log('Converted AD Date:', adDate.toISOString().split('T')[0]);
  console.log('Converted AD Date (local):', adDate.toLocaleDateString());
  
  // Also test the reverse conversion with a UTC date
  const testUTCDate = new Date(Date.UTC(2025, 9, 24)); // Month 9 = October (0-indexed)
  console.log('Testing reverse conversion with UTC date:', testUTCDate.toISOString().split('T')[0]);
  const bsDate = toBS(testUTCDate);
  console.log('Reverse conversion BS Date:', bsDate);
} catch (error: any) {
  console.error('Error in conversion:', error);
}