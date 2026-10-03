// Let's verify our reference date with known conversions
// According to various sources, some known conversions are:
// 2020-01-01 AD = 2076-09-17 BS
// 2021-01-01 AD = 2077-09-16 BS
// 2022-01-01 AD = 2078-09-17 BS
// 2023-01-01 AD = 2079-09-17 BS
// 2024-01-01 AD = 2080-09-17 BS

import { toBS, toAD } from '@/lib/nepali-date-converter';

const knownConversions = [
  { ad: '2020-01-01', bs: '2076-09-17' },
  { ad: '2021-01-01', bs: '2077-09-16' },
  { ad: '2022-01-01', bs: '2078-09-17' },
  { ad: '2023-01-01', bs: '2079-09-17' },
  { ad: '2024-01-01', bs: '2080-09-17' },
];

console.log('Verifying known conversions:');
console.log('================================');

for (const { ad, bs } of knownConversions) {
  try {
    // Test AD to BS conversion
    const adDate = new Date(ad);
    const convertedBS = toBS(adDate);
    
    // Test BS to AD conversion
    const [bsYear, bsMonth, bsDay] = bs.split('-').map(Number);
    const convertedAD = toAD({ year: bsYear, month: bsMonth, day: bsDay });
    const convertedADString = convertedAD.toISOString().split('T')[0];
    
    console.log(`AD ${ad} -> BS ${bs}`);
    console.log(`  Our conversion: AD ${ad} -> BS ${convertedBS} ${convertedBS === bs ? '✓' : '✗'}`);
    console.log(`  Our conversion: BS ${bs} -> AD ${convertedADString} ${convertedADString === ad ? '✓' : '✗'}`);
    console.log('');
  } catch (error: any) {
    console.error(`Error testing ${ad} <-> ${bs}:`, error.message);
  }
}