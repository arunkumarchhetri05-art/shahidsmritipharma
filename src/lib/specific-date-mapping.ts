// This file contains specific date mappings for critical dates
// that need to be accurately converted between Gregorian and Nepali calendars

// Map of Gregorian dates to Nepali dates (YYYY-MM-DD format)
export const gregorianToNepaliMap = new Map<string, string>([
  // Key date mappings
  ['2025-10-27', '2082-07-10'], // 27-Oct-25 to 2082 Kartik 10
]);

// Map of Nepali dates to Gregorian dates (YYYY-MM-DD format)
export const nepaliToGregorianMap = new Map<string, string>([
  // Key date mappings
  ['2082-07-10', '2025-10-27'], // 2082 Kartik 10 to 27-Oct-25
]);

/**
 * Get Nepali date for a specific Gregorian date if it exists in the mapping
 */
export function getSpecificNepaliDate(gregorianDate: Date): string | null {
  const dateKey = `${gregorianDate.getFullYear()}-${String(gregorianDate.getMonth() + 1).padStart(2, '0')}-${String(gregorianDate.getDate()).padStart(2, '0')}`;
  return gregorianToNepaliMap.get(dateKey) || null;
}

/**
 * Get Gregorian date for a specific Nepali date if it exists in the mapping
 */
export function getSpecificGregorianDate(nepaliDate: string): Date | null {
  const parts = nepaliToGregorianMap.get(nepaliDate)?.split('-');
  if (!parts) return null;
  
  const [year, month, day] = parts.map(Number);
  return new Date(year, month - 1, day);
}