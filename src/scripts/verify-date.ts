import { toAD, toBS } from '@/lib/nepali-date-converter';

// Test English date: 27-Oct-25 (2025-10-27)
const englishDate = new Date(2025, 9, 27); // Month is 0-indexed in JavaScript
console.log('English Date (27-Oct-25):', englishDate.toLocaleDateString('en-US', {
  year: 'numeric',
  month: 'short',
  day: 'numeric'
}));

// Convert to Nepali date
const nepaliDate = toBS(englishDate);
console.log('Converted to Nepali Date:', nepaliDate);
console.log('Expected Nepali Date: 2082-07-10');

// Also test the reverse conversion
console.log('\nTesting reverse conversion:');
const bsDate = { year: 2082, month: 7, day: 10 };
const adDate = toAD(bsDate);
console.log('Nepali Date 2082-07-10 converts to English:', 
  adDate.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  })
);