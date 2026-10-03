import { NEPALI_MONTH_DAYS_BS, START_BS_YEAR } from '@/lib/nepali-date-converter';

// Calculate how many days from 2000-01-01 BS to 2076-09-17 BS
const targetYear = 2076;
const targetMonth = 9; // September
const targetDay = 17;

console.log(`Calculating days from 2000-01-01 BS to ${targetYear}-${targetMonth}-${targetDay} BS`);

// Calculate total days
let totalDays = 0;
const yearIndex = targetYear - START_BS_YEAR;

console.log(`Year index: ${yearIndex} (for year ${targetYear})`);

// Add days for full years passed since START_BS_YEAR
for (let i = 0; i < yearIndex; i++) {
    const yearDays = NEPALI_MONTH_DAYS_BS[i].reduce((sum: number, days: number) => sum + days, 0);
    totalDays += yearDays;
    if (i % 10 === 0 || i === yearIndex - 1) {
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

console.log(`\nFinal total days from 2000-01-01 BS: ${totalDays}`);

// Now calculate what the reference date should be
const targetADDate = new Date('2020-01-01');
console.log(`\nTarget AD date: ${targetADDate.toISOString().split('T')[0]}`);

// Subtract the days from the target date to get the reference date
const referenceDate = new Date(targetADDate.getTime());
referenceDate.setUTCDate(referenceDate.getUTCDate() - totalDays);
console.log(`\nCalculated reference date: ${referenceDate.toISOString().split('T')[0]}`);