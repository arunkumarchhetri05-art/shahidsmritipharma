import { toBS } from '@/lib/nepali-date-converter';

// Debug the conversion of 2020-01-01 AD to BS
const testDate = new Date('2020-01-01');
console.log('Testing conversion of:', testDate.toISOString().split('T')[0]);

try {
  const bsDate = toBS(testDate);
  console.log('Converted to BS:', bsDate);
} catch (error: any) {
  console.error('Error:', error.message);
}