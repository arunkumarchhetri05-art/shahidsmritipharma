import { toAD, toBS } from '@/lib/nepali-date-converter';

console.log('Verifying our understanding:');
console.log('==========================');

// Test 1: Today's date (confirmed by user)
const todayAD = new Date(Date.UTC(2025, 9, 24)); // 2025-10-24
const todayBS = toBS(todayAD);
console.log(`Today (2025-10-24 AD) = ${todayBS} BS`);

// Test 2: The date we were originally testing
const testBS = { year: 2082, month: 7, day: 28 }; // 2082-07-28 BS
const testAD = toAD(testBS);
console.log(`Test date (2082-07-28 BS) = ${testAD.toISOString().split('T')[0]} AD`);

// Calculate the difference in days between these two dates
const timeDiff = testAD.getTime() - todayAD.getTime();
const dayDiff = Math.floor(timeDiff / (1000 * 60 * 60 * 24));
console.log(`Difference: ${dayDiff} days`);

// Test 3: Reverse conversion of the test AD date
const reverseBS = toBS(testAD);
console.log(`Reverse conversion (${testAD.toISOString().split('T')[0]} AD) = ${reverseBS} BS`);