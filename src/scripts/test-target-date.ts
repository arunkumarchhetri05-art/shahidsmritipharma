import { toAD, toBS } from '@/lib/nepali-date-converter';

console.log('Testing target date conversion:');

// Test 2082-07-28 BS (should be 2025-10-24 AD)
try {
  const adDate = toAD({ year: 2082, month: 7, day: 28 });
  console.log('2082-07-28 BS =', adDate.toISOString().split('T')[0], 'AD');
  
  // Test the reverse with a UTC date to avoid timezone issues
  const testADDate = new Date(Date.UTC(2025, 9, 24)); // Month 9 = October (0-indexed)
  console.log('Testing reverse with UTC date:', testADDate.toISOString().split('T')[0]);
  const bsDate = toBS(testADDate);
  console.log('Reverse conversion:', bsDate);
} catch (error: any) {
  console.error('Error:', error.message);
}