import { toBS, toAD } from '@/lib/nepali-date-converter';

console.log('Debugging reverse conversion...');

// Test with the date we know should work
const testDate = new Date(2025, 9, 24); // 2025-10-24 (month is 0-indexed)
console.log('Testing AD date:', testDate.toISOString().split('T')[0]);

const bsDate = toBS(testDate);
console.log('Converted to BS:', bsDate);

// Also test the forward conversion
const adDate = toAD({ year: 2082, month: 7, day: 28 });
console.log('Forward conversion of 2082-07-28 BS:', adDate.toISOString().split('T')[0]);