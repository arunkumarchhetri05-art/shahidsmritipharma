import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// Convert numbers to South Asian / Nepali English words (Crore, Lakh, Thousand)
export function numberToSouthAsianWords(num: number): string {
  const n = Math.floor(Math.abs(num));
  if (n === 0) return "Zero Rupees Only";

  const singleDigits = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine"];
  const teens = ["Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
  const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

  function convertTwoDigits(val: number): string {
    if (val === 0) return "";
    if (val < 10) return singleDigits[val];
    if (val < 20) return teens[val - 10];
    const t = Math.floor(val / 10);
    const rem = val % 10;
    return tens[t] + (rem > 0 ? " " + singleDigits[rem] : "");
  }

  function convertThreeDigits(val: number): string {
    const hundred = Math.floor(val / 100);
    const rem = val % 100;
    let res = "";
    if (hundred > 0) {
      res += singleDigits[hundred] + " Hundred";
      if (rem > 0) res += " ";
    }
    if (rem > 0) {
      res += convertTwoDigits(rem);
    }
    return res;
  }

  const crore = Math.floor(n / 10000000);
  const remCrore = n % 10000000;
  const lakh = Math.floor(remCrore / 100000);
  const remLakh = remCrore % 100000;
  const thousand = Math.floor(remLakh / 1000);
  const remThousand = remLakh % 1000;

  let result = "";
  if (crore > 0) {
    result += convertTwoDigits(crore) + " Crore ";
  }
  if (lakh > 0) {
    result += convertTwoDigits(lakh) + " Lakh ";
  }
  if (thousand > 0) {
    result += convertTwoDigits(thousand) + " Thousand ";
  }
  if (remThousand > 0) {
    result += convertThreeDigits(remThousand) + " ";
  }

  const paisa = Math.round((Math.abs(num) - n) * 100);
  let finalStr = result.trim() + " Rupees";
  if (paisa > 0) {
    finalStr += " and " + convertTwoDigits(paisa) + " Paisa";
  }
  return finalStr + " Only";
}

// Format numbers without currency prefix for clean scannable tables
export function formatIndianNumber(val: number | string | undefined): string {
  const n = parseFloat(String(val ?? 0)) || 0;
  return n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
