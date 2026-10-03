// Test the reference date
const START_AD_DATE = new Date(1943, 3, 14); // 1943 April 14 is 2000 Baisakh 1

console.log('Reference date check:');
console.log('START_AD_DATE:', START_AD_DATE);
console.log('START_AD_DATE (ISO):', START_AD_DATE.toISOString());
console.log('START_AD_DATE (formatted):', START_AD_DATE.toISOString().split('T')[0]);
console.log('START_AD_DATE (local):', START_AD_DATE.toLocaleDateString());

// Test with UTC date to avoid timezone issues
const START_AD_DATE_UTC = new Date(Date.UTC(1943, 3, 14)); // 1943 April 14 is 2000 Baisakh 1
console.log('\nWith UTC:');
console.log('START_AD_DATE_UTC:', START_AD_DATE_UTC);
console.log('START_AD_DATE_UTC (ISO):', START_AD_DATE_UTC.toISOString());
console.log('START_AD_DATE_UTC (formatted):', START_AD_DATE_UTC.toISOString().split('T')[0]);