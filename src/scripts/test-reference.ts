import { toAD, toBS } from '@/lib/nepali-date-converter';

console.log('Testing reference date conversions:');

// Test 2000-01-01 BS
try {
  const adDate = toAD({ year: 2000, month: 1, day: 1 });
  console.log('2000-01-01 BS =', adDate.toISOString().split('T')[0], 'AD');
  
  // Test the reverse
  const bsDate = toBS(adDate);
  console.log('Reverse conversion:', bsDate);
} catch (error: any) {
  console.error('Error:', error.message);
}

// Test with a few other known dates
console.log('\nTesting other dates:');
try {
  // Test 2082-01-01 BS
  const adDate2 = toAD({ year: 2082, month: 1, day: 1 });
  console.log('2082-01-01 BS =', adDate2.toISOString().split('T')[0], 'AD');
  
  // Test the reverse
  const bsDate2 = toBS(adDate2);
  console.log('Reverse conversion:', bsDate2);
} catch (error: any) {
  console.error('Error:', error.message);
}