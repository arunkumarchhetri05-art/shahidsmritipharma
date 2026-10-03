import { toBS } from '@/lib/nepali-date-converter';

// Check what today's date should be in BS
const today = new Date();
console.log('Today in AD (UTC):', today.toISOString().split('T')[0]);
console.log('Today in AD (local):', today.toLocaleDateString());

// Convert today to BS
try {
  const bsDate = toBS(today);
  console.log('Today in BS:', bsDate);
  
  // Also check what day of the week it is
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  console.log('Day of week (AD):', days[today.getDay()]);
} catch (error: any) {
  console.error('Error converting today\'s date:', error.message);
}