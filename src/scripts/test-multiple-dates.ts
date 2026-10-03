import { toAD, toBS } from '../lib/nepali-date-converter';

console.log('Testing multiple date conversions:');
console.log('=================================');

// Test dates for October/November 2025
const testDates = [
  new Date(Date.UTC(2025, 9, 27)), // Oct 27, 2025
  new Date(Date.UTC(2025, 9, 28)), // Oct 28, 2025
  new Date(Date.UTC(2025, 9, 29)), // Oct 29, 2025
  new Date(Date.UTC(2025, 9, 30)), // Oct 30, 2025
  new Date(Date.UTC(2025, 9, 31)), // Oct 31, 2025
  new Date(Date.UTC(2025, 10, 1)), // Nov 1, 2025
  new Date(Date.UTC(2025, 10, 2)), // Nov 2, 2025
];

// Test English to Nepali conversion
for (const date of testDates) {
  const nepaliDate = toBS(date);
  console.log(`English: ${date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })} → Nepali: ${nepaliDate}`);
  
  // Test reverse conversion (Nepali to English)
  const englishDate = toAD(nepaliDate);
  console.log(`Nepali: ${nepaliDate} → English: ${englishDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`);
  console.log('---');
}