import { NEPALI_MONTH_DAYS_BS, START_BS_YEAR } from '@/lib/nepali-date-converter';

// Manual calculation for 2082-07-28 BS
const targetYear = 2082;
const targetMonth = 7;
const targetDay = 28;

console.log(`Calculating days from reference date to ${targetYear}-${targetMonth}-${targetDay} BS`);

// Calculate total days
let totalDays = 0;
const yearIndex = targetYear - START_BS_YEAR;

console.log(`Year index: ${yearIndex} (for year ${targetYear})`);

// Add days for full years passed since START_BS_YEAR
for (let i = 0; i < yearIndex; i++) {
    const yearDays = NEPALI_MONTH_DAYS_BS[i].reduce((sum: number, days: number) => sum + days, 0);
    totalDays += yearDays;
    if (i === yearIndex - 1 || i % 10 === 0) {
        console.log(`Year ${START_BS_YEAR + i} has ${yearDays} days, cumulative: ${totalDays}`);
    }
}

console.log(`Total days after full years: ${totalDays}`);

// Add days for full months passed in the current year
for (let i = 0; i < targetMonth - 1; i++) {
    totalDays += NEPALI_MONTH_DAYS_BS[yearIndex][i];
    console.log(`Month ${i+1} (${NEPALI_MONTH_DAYS_BS[yearIndex][i]} days), cumulative: ${totalDays}`);
}

console.log(`Total days after full months: ${totalDays}`);

// Add days in the current month
totalDays += targetDay - 1;
console.log(`Adding ${targetDay - 1} days for current month, total: ${totalDays}`);

console.log(`\nFinal total days from reference: ${totalDays}`);

// Let's also check the reference date
const START_AD_DATE = new Date(Date.UTC(1943, 3, 14));
console.log(`\nReference AD date: ${START_AD_DATE.toISOString()}`);

const resultDate = new Date(START_AD_DATE.getTime());
resultDate.setUTCDate(resultDate.getUTCDate() + totalDays);
console.log(`\nCalculated AD date: ${resultDate.toISOString()}`);
console.log(`Calculated AD date (formatted): ${resultDate.toISOString().split('T')[0]}`);