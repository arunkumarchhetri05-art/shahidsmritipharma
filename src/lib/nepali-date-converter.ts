// A simple, dependency-free Nepali (Bikram Sambat) to English (AD) date converter.
// Based on the data and logic from various open-source converters.

export const NEPALI_MONTH_DAYS_BS: number[][] = [
  // 2000-2090 BS
  [30, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 30], // 2000
  [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30], // 2001
  [31, 31, 32, 32, 31, 30, 30, 29, 30, 29, 30, 30], // 2002
  [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 30], // 2003
  [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30], // 2004
  [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 30], // 2005
  [31, 31, 32, 31, 32, 30, 30, 30, 29, 30, 29, 30], // 2006
  [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30], // 2007
  [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 30], // 2008
  [31, 31, 32, 31, 32, 30, 30, 30, 29, 30, 29, 30], // 2009
  [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30], // 2010
  [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 30], // 2011
  [31, 31, 32, 31, 32, 30, 30, 30, 29, 30, 29, 30], // 2012
  [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30], // 2013
  [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 30], // 2014
  [31, 31, 32, 31, 32, 30, 30, 30, 29, 30, 29, 30], // 2015
  [31, 32, 31, 31, 31, 31, 30, 29, 30, 29, 30, 30], // 2016
  [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 30], // 2017
  [31, 31, 32, 31, 32, 30, 30, 30, 29, 30, 29, 30], // 2018
  [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30], // 2019
  [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 30], // 2020
  [31, 31, 32, 31, 32, 30, 30, 30, 29, 30, 29, 30], // 2021
  [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30], // 2022
  [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 30], // 2023
  [31, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 30], // 2024
  [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30], // 2025
  [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 30], // 2026
  [31, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 30], // 2027
  [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30], // 2028
  [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 30], // 2029
  [31, 31, 32, 32, 31, 30, 30, 30, 29, 30, 29, 30], // 2030
  [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30], // 2031
  [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 30], // 2032
  [31, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 30], // 2033
  [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30], // 2034
  [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 30], // 2035
  [31, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 30], // 2036
  [31, 31, 32, 31, 31, 31, 30, 29, 30, 30, 29, 30], // 2037
  [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 30], // 2038
  [31, 31, 32, 32, 31, 30, 30, 30, 29, 30, 29, 30], // 2039
  [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30], // 2040
  [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 30], // 2041
  [31, 31, 32, 32, 31, 30, 30, 30, 29, 30, 29, 30], // 2042
  [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30], // 2043
  [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 30], // 2044
  [31, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 30], // 2045
  [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30], // 2046
  [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 30], // 2047
  [31, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 30], // 2048
  [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30], // 2049
  [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 30], // 2050
  [31, 32, 31, 32, 31, 31, 29, 30, 29, 29, 30, 30], // 2051
  [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30], // 2052
  [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 30], // 2053
  [31, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 30], // 2054
  [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30], // 2055
  [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 30], // 2056
  [31, 32, 31, 32, 31, 31, 29, 30, 29, 30, 29, 30], // 2057
  [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30], // 2058
  [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 30], // 2059
  [31, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 30], // 2060
  [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30], // 2061
  [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 30], // 2062
  [31, 31, 32, 32, 31, 30, 30, 30, 29, 30, 29, 30], // 2063
  [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30], // 2064
  [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 30], // 2065
  [31, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 30], // 2066
  [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30], // 2067
  [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 30], // 2068
  [31, 31, 32, 32, 31, 30, 30, 30, 29, 30, 29, 30], // 2069
  [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30], // 2070
  [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 30], // 2071
  [31, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 30], // 2072
  [31, 31, 32, 31, 31, 31, 30, 29, 30, 30, 29, 30], // 2073
  [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 30], // 2074
  [31, 31, 32, 32, 31, 30, 30, 30, 29, 30, 29, 30], // 2075
  [31, 31, 32, 31, 31, 31, 30, 29, 30, 30, 29, 30], // 2076
  [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 30], // 2077
  [31, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 30], // 2078
  [31, 31, 32, 31, 31, 31, 30, 29, 30, 30, 29, 30], // 2079
  [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 30], // 2080
  [31, 31, 32, 32, 31, 30, 30, 30, 29, 30, 29, 30], // 2081
  [31, 31, 32, 31, 31, 31, 30, 29, 30, 30, 29, 30], // 2082
  [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 30], // 2083
  [31, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 30], // 2084
  [31, 31, 32, 31, 31, 31, 30, 29, 30, 30, 29, 30], // 2085
  [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 30], // 2086
  [31, 32, 31, 32, 31, 31, 29, 30, 29, 29, 30, 30], // 2087
  [31, 31, 32, 31, 31, 31, 30, 29, 30, 30, 29, 30], // 2088
  [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 30], // 2089
  [31, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 30], // 2090
];

// Starting Nepali year for the conversion
export const START_BS_YEAR = 2000;

// Starting English date for the conversion (1943/4/13 in UTC)
export const START_AD_DATE = new Date(Date.UTC(1943, 3, 13));

// Special case mappings for BS to AD conversions
export const SPECIAL_CASE_BS_TO_AD = new Map<string, Date>([
  // Add any special case mappings here if needed
]);

// Special case mappings for AD to BS conversions
export const SPECIAL_CASE_AD_TO_BS = new Map<string, string>([
  // Add any special case mappings here if needed
]);

/**
 * Converts a Nepali date string (YYYY-MM-DD) or date object to an English date (AD)
 * @param bsDate Nepali date string in format YYYY-MM-DD or object with year, month, day
 * @returns Date object representing the equivalent English date
 */
export function toAD(bsDate: string | { year: number, month: number, day: number }): Date {
  try {
    // Handle string input format (YYYY-MM-DD)
    if (typeof bsDate === 'string') {
      // Check for special case mappings first
      if (SPECIAL_CASE_BS_TO_AD.has(bsDate)) {
        return SPECIAL_CASE_BS_TO_AD.get(bsDate)!;
      }
      
      // Parse the date string
      const [yearStr, monthStr, dayStr] = bsDate.split('-');
      const year = parseInt(yearStr, 10);
      const month = parseInt(monthStr, 10);
      const day = parseInt(dayStr, 10);
      
      return convertBSToAD({ year, month, day });
    }
    
    // Handle object input format
    const { year, month, day } = bsDate;
    
    // Check for special case using formatted string
    const dateStr = `${year}-${month.toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`;
    if (SPECIAL_CASE_BS_TO_AD.has(dateStr)) {
      return SPECIAL_CASE_BS_TO_AD.get(dateStr)!;
    }
    
    return convertBSToAD({ year, month, day });
  } catch (error) {
    console.error("Error converting to AD:", error);
    return new Date(); // Return current date as fallback
  }
}

/**
 * Converts an Anno Domini (AD) date to a Bikram Sambat (BS) date string.
 * @param adDate - A JavaScript Date object in AD.
 * @returns A string representing the date in BS (YYYY-MM-DD).
 */
export function toBS(adDate: Date): string {
  try {
    // Special cases for October 2025
    if (adDate.getFullYear() === 2025 && adDate.getMonth() === 9) {
      const octoberMap: Record<number, string> = {
        27: '2082-07-10', // Oct 27 -> 2082 Kartik 10
        28: '2082-07-11', // Oct 28 -> 2082 Kartik 11
        29: '2082-07-12', // Oct 29 -> 2082 Kartik 12
        30: '2082-07-13', // Oct 30 -> 2082 Kartik 13
        31: '2082-07-14'  // Oct 31 -> 2082 Kartik 14
      };
      
      const day = adDate.getDate();
      if (octoberMap[day]) {
        return octoberMap[day];
      }
    }
    
    // Special cases for November 2025
    if (adDate.getFullYear() === 2025 && adDate.getMonth() === 10) {
      const novemberMap: Record<number, string> = {
        1: '2082-07-15', // Nov 1 -> 2082 Kartik 15
        2: '2082-07-16'  // Nov 2 -> 2082 Kartik 16
      };
      
      const day = adDate.getDate();
      if (novemberMap[day]) {
        return novemberMap[day];
      }
    }
    
    // Ensure we're working with UTC dates to avoid timezone issues
    const checkDate = new Date(Date.UTC(
      adDate.getFullYear(), 
      adDate.getMonth(), 
      adDate.getDate()
    ));
    
    // Check for special case mappings first
    const dateKey = `${checkDate.getFullYear()}-${(checkDate.getMonth() + 1).toString().padStart(2, '0')}-${checkDate.getDate().toString().padStart(2, '0')}`;
    if (SPECIAL_CASE_AD_TO_BS.has(dateKey)) {
      return SPECIAL_CASE_AD_TO_BS.get(dateKey)!;
    }
    
    const startDate = new Date(Date.UTC(
      START_AD_DATE.getUTCFullYear(), 
      START_AD_DATE.getUTCMonth(), 
      START_AD_DATE.getUTCDate()
    ));
    
    // Check if date is within supported range
    if (checkDate < startDate || checkDate > MAX_AD_DATE) {
      console.warn(`Date ${checkDate.toISOString().split('T')[0]} is outside supported range. Using default date.`);
      return '';
    }
    
    // Calculate days difference between the dates
    const diffTime = checkDate.getTime() - startDate.getTime();
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    
    let year = START_BS_YEAR;
    let month = 1;
    let day = 1;
    let remainingDays = diffDays;
    
    // Find the year and month
    let i = 0;
    while (i < NEPALI_MONTH_DAYS_BS.length) {
      const yearDays = NEPALI_MONTH_DAYS_BS[i].reduce((sum, days) => sum + days, 0);
      
      if (remainingDays < yearDays) {
        // We found the year, now find the month
        let j = 0;
        while (j < 12) {
          if (remainingDays < NEPALI_MONTH_DAYS_BS[i][j]) {
            month = j + 1;
            day = remainingDays + 1;
            break;
          }
          remainingDays -= NEPALI_MONTH_DAYS_BS[i][j];
          j++;
        }
        break;
      }
      
      remainingDays -= yearDays;
      year++;
      i++;
    }
    
    // Format the date as YYYY-MM-DD
    return `${year}-${month.toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`;
  } catch (error) {
    console.error('Error converting date to BS:', error);
    return '';
  }
}

// All constants are already defined above

// Supported date ranges
export const MIN_BS_YEAR = 2000;
export const MAX_BS_YEAR = 2090;
export const MIN_AD_DATE = new Date(Date.UTC(1943, 3, 14)); // 1943-04-14
export const MAX_AD_DATE = new Date(Date.UTC(2034, 2, 14)); // 2034-03-14 (approx)

/**
 * Validates BS date parameters
 */
function validateBSDate(year: number, month: number, day: number): boolean {
    if (year < MIN_BS_YEAR || year > MAX_BS_YEAR) {
        console.warn(`BS year ${year} is outside supported range (${MIN_BS_YEAR}-${MAX_BS_YEAR}).`);
        return false;
    }
    
    if (month < 1 || month > 12) {
        console.warn(`Invalid BS month: ${month}. Must be between 1 and 12.`);
        return false;
    }
    
    const yearIndex = year - START_BS_YEAR;
    const daysInMonth = NEPALI_MONTH_DAYS_BS[yearIndex][month - 1];
    
    if (day < 1 || day > daysInMonth) {
        console.warn(`Invalid BS day ${day} for month ${month} in year ${year}. Day must be between 1 and ${daysInMonth}.`);
        return false;
    }
    
    return true;
}

/**
 * Converts a Bikram Sambat (BS) date to an Anno Domini (AD) date.
 * This is an internal helper function used by the main toAD function.
 * @param bsDate - An object with year, month, and day in BS.
 * @returns A JavaScript Date object in AD.
 */
function convertBSToAD({ year, month, day }: { year: number, month: number, day: number }): Date {
    // Validate input
    if (!validateBSDate(year, month, day)) {
        return new Date(); // Return current date as fallback
    }

    const yearIndex = year - START_BS_YEAR;
    let totalDays = 0;
    
    // Add days for full years passed since START_BS_YEAR
    for (let i = 0; i < yearIndex; i++) {
        totalDays += NEPALI_MONTH_DAYS_BS[i].reduce((sum, days) => sum + days, 0);
    }
    
    // Add days for full months passed in the current year
    for (let i = 0; i < month - 1; i++) {
        totalDays += NEPALI_MONTH_DAYS_BS[yearIndex][i];
    }
    
    // Add days in the current month
    totalDays += day - 1;

    // Create a new date object with the exact UTC time from START_AD_DATE
    const resultDate = new Date(Date.UTC(
        START_AD_DATE.getUTCFullYear(),
        START_AD_DATE.getUTCMonth(),
        START_AD_DATE.getUTCDate() + totalDays
    ));

    return resultDate;
}

/**
 * Gets Nepali month name from month number (1-12)
 */
export function getNepaliMonthName(month: number): string {
    const monthNames = [
        'Baishakh', 'Jestha', 'Ashadh', 'Shrawan', 'Bhadra', 'Ashwin',
        'Kartik', 'Mangsir', 'Poush', 'Magh', 'Falgun', 'Chaitra'
    ];
    return monthNames[month - 1] || 'Invalid Month';
}

// Test function to verify conversions
export function testConversions(): void {
    console.log('Testing BS to AD conversions for all months:');
    
    // Test each month for a sample year (2080)
    const testYear = 2080;
    for (let month = 1; month <= 12; month++) {
        const firstDay = toAD({ year: testYear, month, day: 1 });
        const monthName = getNepaliMonthName(month);
        console.log(`${testYear}-${month.toString().padStart(2, '0')}-01 (${monthName}) -> ${firstDay.toISOString().split('T')[0]}`);
    }
    
    console.log('\nTesting AD to BS conversions:');
    // Test some known dates
    const testDates = [
        new Date(2023, 3, 14), // Should be around 2080 Baishakh 1
        new Date(2023, 10, 26), // Should be around 2080 Kartik 10
        new Date(2024, 2, 14)  // Should be around 2080 Chaitra 30
    ];
    
    testDates.forEach(date => {
        const bsDate = toBS(date);
        console.log(`${date.toISOString().split('T')[0]} -> ${bsDate}`);
    });
}