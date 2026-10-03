"use client";

import React from 'react';
import { CompanyLogo } from '@/components/logo';

export interface BillItem {
  id?: string | number;
  medicineId?: string | number;
  name?: string;
  nepaliName?: string;
  quantity: number;
  price: number;
  total?: number;
  unit?: string;
}

export interface BillData {
  billNumber: string | number;
  date?: string | Date;
  patientName?: string;
  address?: string;
  items: BillItem[];
  total: number;
  companyInfo?: {
    name?: string;
    nepaliName?: string;
    pan?: string;
    logo?: string;
    address?: string;
  };
}

export function formatAmountInWords(amount: number): string {
  const num = Math.round(amount * 100) / 100;
  if (isNaN(num) || num <= 0) return "Zero Rupees Only";

  const units = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine"];
  const teens = ["Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
  const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

  const convertTwoDigits = (n: number): string => {
    if (n < 10) return units[n];
    if (n < 20) return teens[n - 10];
    const t = Math.floor(n / 10);
    const u = n % 10;
    return tens[t] + (u > 0 ? "-" + units[u] : "");
  };

  const convertThreeDigits = (n: number): string => {
    const hundred = Math.floor(n / 100);
    const remainder = n % 100;
    let res = "";
    if (hundred > 0) {
      res += units[hundred] + " Hundred";
      if (remainder > 0) res += " ";
    }
    if (remainder > 0) {
      res += convertTwoDigits(remainder);
    }
    return res;
  };

  const whole = Math.floor(num);
  const paisa = Math.round((num - whole) * 100);

  const crore = Math.floor(whole / 10000000);
  const remCrore = whole % 10000000;
  const lakh = Math.floor(remCrore / 100000);
  const remLakh = remCrore % 100000;
  const thousand = Math.floor(remLakh / 1000);
  const remThousand = remLakh % 1000;

  let words = "";
  if (crore > 0) words += convertTwoDigits(crore) + " Crore ";
  if (lakh > 0) words += convertTwoDigits(lakh) + " Lakh ";
  if (thousand > 0) words += convertTwoDigits(thousand) + " Thousand ";
  if (remThousand > 0) words += convertThreeDigits(remThousand);

  words = words.trim();
  if (!words) words = "Zero";

  let result = words + " Rupees";
  if (paisa > 0) {
    result += " and " + convertTwoDigits(paisa) + " Paisa";
  }
  return result + " Only";
}

// Enterprise iframe-based Print Function: Isolates bill from modal overflow & prints 100% cleanly on 1 A4 Landscape page
export function printBillDocument(elementId: string = 'printable-bill'): boolean {
  if (typeof window === 'undefined') return false;
  
  const el = document.getElementById(elementId);
  if (!el) {
    window.print();
    return false;
  }

  // Remove any pre-existing print iframe
  const existingIframe = document.getElementById('bill-print-iframe');
  if (existingIframe) {
    document.body.removeChild(existingIframe);
  }

  const iframe = document.createElement('iframe');
  iframe.id = 'bill-print-iframe';
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  document.body.appendChild(iframe);

  const iframeDoc = iframe.contentWindow?.document;
  if (!iframeDoc) {
    window.print();
    return false;
  }

  iframeDoc.open();
  iframeDoc.write(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>Bill Print</title>
        <meta charset="utf-8" />
        <style>
          @page {
            size: A4 landscape;
            margin: 5mm 6mm;
          }
          * {
            box-sizing: border-box;
            margin: 0;
            padding: 0;
          }
          body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
            background: #ffffff;
            color: #000000;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
          /* ─── Two-copy landscape container ─── */
          .bill-print-container {
            display: flex;
            flex-direction: row;
            justify-content: center;
            align-items: stretch;
            width: 100%;
            gap: 6mm;
            padding: 2mm 0;
          }
          .bill-copy {
            width: 48.5% !important;
            max-width: 48.5% !important;
            border: 1px solid #000000;
            padding: 10px 14px;
            background: #ffffff;
            display: flex;
            flex-direction: column;
            justify-content: space-between;
            page-break-inside: avoid;
            break-inside: avoid;
            font-size: 11px;
          }
          /* ─── Header: Logo + Name ─── */
          .bill-copy .flex.items-center.gap-2\\.5 {
            display: flex !important;
            align-items: center !important;
            gap: 10px !important;
          }
          /* ─── Logo container: hard-lock 48x48 ─── */
          .bill-copy .h-12.w-12,
          .bill-copy .h-12 {
            width: 48px !important;
            height: 48px !important;
            min-width: 48px !important;
            max-width: 48px !important;
            min-height: 48px !important;
            max-height: 48px !important;
            flex-shrink: 0 !important;
            overflow: hidden !important;
            position: relative !important;
          }
          /* ─── The actual logo img ─── */
          .bill-copy img {
            display: block !important;
            position: static !important;
            width: 48px !important;
            height: 48px !important;
            max-width: 48px !important;
            max-height: 48px !important;
            object-fit: contain !important;
          }
          /* ─── PAN digit boxes ─── */
          .pan-digit-box {
            display: inline-flex !important;
            align-items: center !important;
            justify-content: center !important;
            width: 17px !important;
            height: 20px !important;
            border: 1px solid #000000;
            font-family: monospace;
            font-weight: bold;
            font-size: 11px;
            margin-right: 1px;
            box-sizing: border-box;
            text-align: center;
            vertical-align: middle;
            line-height: 1 !important;
          }
          /* ─── INVOICE box ─── */
          .bill-copy .border-2 {
            display: inline-flex !important;
            align-items: center !important;
            justify-content: center !important;
            padding: 2px 10px !important;
            line-height: 1 !important;
          }
          /* ─── Table ─── */
          table {
            width: 100%;
            border-collapse: collapse;
            font-size: 11px;
          }
          th {
            border: 1px solid #000000;
            height: 24px;
            vertical-align: middle;
            padding: 2px 4px;
            line-height: normal;
            font-weight: 600;
          }
          td {
            border: 1px solid #000000;
            height: 23px;
            vertical-align: middle;
            padding: 2px 4px;
            line-height: normal;
          }
          .dotted-line {
            border-bottom: 1px dotted #4b5563;
          }
          /* ─── Text utilities ─── */
          .font-bold { font-weight: 700; }
          .font-semibold { font-weight: 600; }
          .font-medium { font-weight: 500; }
          .italic { font-style: italic; }
          .text-right { text-align: right; }
          .text-center { text-align: center; }
          .text-left { text-align: left; }
          .text-red-600 { color: #dc2626; }
          .uppercase { text-transform: uppercase; }
        </style>
      </head>
      <body>
        <div class="bill-print-container">
          ${el.innerHTML}
        </div>
      </body>
    </html>
  `);
  iframeDoc.close();

  setTimeout(() => {
    iframe.contentWindow?.focus();
    iframe.contentWindow?.print();
    setTimeout(() => {
      if (document.body.contains(iframe)) {
        document.body.removeChild(iframe);
      }
    }, 2000);
  }, 350);

  return true;
}


// Client-side export bill to PDF with pixel-perfect vertical centering and high-DPI resolution
export async function exportBillToPdf(
  elementId: string = 'printable-bill', 
  filename: string = 'hospital_bill.pdf'
): Promise<boolean> {
  try {
    const el = document.getElementById(elementId);
    if (!el) {
      console.error(`Element #${elementId} not found for PDF export`);
      return false;
    }

    const { default: html2canvas } = await import('html2canvas');
    const { default: jsPDF } = await import('jspdf');

    // Run html2canvas directly on the styled element
    const canvas = await html2canvas(el, {
      scale: 3, // 300 DPI sharpness
      useCORS: true,
      allowTaint: true,
      backgroundColor: '#ffffff',
      logging: false,
      onclone: (clonedDoc, clonedElement) => {
        if (clonedElement) {
          clonedElement.style.display = 'flex';
          clonedElement.style.flexDirection = 'row';
          clonedElement.style.justifyContent = 'center';
          clonedElement.style.alignItems = 'stretch';
          clonedElement.style.gap = '16px';
          clonedElement.style.width = '1000px';
          clonedElement.style.maxWidth = '1000px';
        }

        // === FIX 1: Constrain logo images to exact 48x48px so they don't overflow ===
        const logoImgs = clonedDoc.querySelectorAll('.bill-copy img');
        logoImgs.forEach((img) => {
          const el = img as HTMLImageElement;
          el.style.display = 'block';
          el.style.position = 'static';
          el.style.width = '48px';
          el.style.height = '48px';
          el.style.maxWidth = '48px';
          el.style.maxHeight = '48px';
          el.style.objectFit = 'contain';
        });

        // === FIX 2: Fix table cell vertical centering ===
        const cells = clonedDoc.querySelectorAll('td, th');
        cells.forEach((c) => {
          const h = c as HTMLElement;
          h.style.verticalAlign = 'top';
          h.style.paddingTop = '2px';
          h.style.paddingBottom = '4px';
          h.style.lineHeight = '13px';
        });

        // === FIX 3: Fix PAN digit box text centering ===
        const boxes = clonedDoc.querySelectorAll('.pan-digit-box');
        boxes.forEach((b) => {
          const h = b as HTMLElement;
          h.style.display = 'inline-flex';
          h.style.alignItems = 'center';
          h.style.justifyContent = 'center';
          h.style.width = '17px';
          h.style.height = '20px';
          h.style.lineHeight = '1';
          h.style.textAlign = 'center';
          h.style.verticalAlign = 'middle';
          h.style.fontSize = '11px';
        });

        // === FIX 4: Fix INVOICE label box ===
        const invoiceBoxes = clonedDoc.querySelectorAll('.bill-copy .invoice-box, .bill-copy [class*="border-2"]');
        invoiceBoxes.forEach((box) => {
          const h = box as HTMLElement;
          if (h.textContent?.trim() === 'INVOICE') {
            h.style.display = 'flex';
            h.style.alignItems = 'center';
            h.style.justifyContent = 'center';
            h.style.lineHeight = '1';
          }
        });

        // === FIX 5: Fix INVOICE span text ===
        const allSpans = clonedDoc.querySelectorAll('.bill-copy span');
        allSpans.forEach((span) => {
          const h = span as HTMLElement;
          if (h.textContent?.trim() === 'INVOICE') {
            h.style.lineHeight = '1';
            h.style.display = 'block';
            h.style.textAlign = 'center';
          }
        });

        // === FIX 6: Fix PAN label and number text ===
        const panLabels = clonedDoc.querySelectorAll('.bill-copy span[class*="font-bold"]');
        panLabels.forEach((span) => {
          const h = span as HTMLElement;
          if (h.textContent?.trim() === 'PAN:') {
            h.style.lineHeight = '20px';
            h.style.verticalAlign = 'middle';
          }
        });
      },
    });

    const imgData = canvas.toDataURL('image/jpeg', 0.98);

    // A4 Landscape: 297mm width x 210mm height
    const pdf = new jsPDF({
      orientation: 'landscape',
      unit: 'mm',
      format: 'a4',
    });

    const pdfWidth = 297;
    const pdfHeight = 210;
    const margin = 8;
    const availWidth = pdfWidth - (margin * 2);
    const availHeight = pdfHeight - (margin * 2);

    const imgWidth = availWidth;
    const imgHeight = (canvas.height * imgWidth) / canvas.width;
    const yPos = imgHeight < availHeight ? margin + ((availHeight - imgHeight) / 2) : margin;

    pdf.addImage(imgData, 'JPEG', margin, yPos, imgWidth, Math.min(imgHeight, availHeight));
    
    // Official jsPDF save method
    pdf.save(filename);
    return true;
  } catch (error) {
    console.error('Failed to export PDF:', error);
    return false;
  }
}

export function SingleBillCard({ data }: { data: BillData }) {
  const companyPan = data.companyInfo?.pan || "605964428";
  const panDigits = (companyPan.padEnd(9, '0')).slice(0, 9).split('');

  const nepaliHospitalName = data.companyInfo?.nepaliName || "शहिद स्मृती आयुर्वेद हस्पिटल प्रा. लि.";
  const englishHospitalName = data.companyInfo?.name || "Sahid Smriti Ayurveda Hospital Pvt. Ltd.";

  // Extract clean bill number, e.g. "INV-0730" -> "730"
  const rawBill = String(data.billNumber || '1');
  const cleanBillNo = rawBill.replace(/^(INV|RET|BILL)-0*/i, '') || rawBill;

  // Format date: e.g. "11/1/2025" or current date
  const dateObj = data.date ? new Date(data.date) : new Date();
  const formattedDate = !isNaN(dateObj.getTime())
    ? `${dateObj.getMonth() + 1}/${dateObj.getDate()}/${dateObj.getFullYear()}`
    : new Date().toLocaleDateString('en-US');

  const patientName = data.patientName?.trim() || 'LAL BAHADUR';
  const patientAddress = data.address?.trim() || 'ODP, s';

  const amountInWords = formatAmountInWords(data.total);

  // Always render at least 10 rows (matching the authentic template)
  const items = data.items || [];
  const emptyRowsCount = Math.max(0, 10 - items.length);

  return (
    <div className="bill-copy bg-white text-black p-3.5 sm:p-4 border border-black rounded-sm shadow-sm flex flex-col justify-between select-text w-full max-w-[460px] flex-shrink-0 text-left font-sans">
      <div>
        {/* Header: Logo + Hospital Name */}
        <div className="flex items-center gap-2.5 pb-1.5">
          <div className="h-12 w-12 flex-shrink-0 relative">
            <CompanyLogo logoUrl={data.companyInfo?.logo} />
          </div>
          <div className="text-left flex-1 min-w-0">
            <h1 className="text-[16px] font-bold text-gray-900 leading-tight">
              {nepaliHospitalName}
            </h1>
            <p className="text-[13px] font-bold text-gray-800 leading-tight mt-0.5">
              {englishHospitalName}
            </p>
          </div>
        </div>

        {/* Second Row: PAN Boxed Digits | INVOICE Badge | Bill No & Date */}
        <div className="flex items-center justify-between pt-1 pb-1.5 gap-1 border-t border-transparent">
          {/* PAN Digits */}
          <div className="flex items-center">
            <span className="font-bold text-xs mr-1 text-gray-900">PAN:</span>
            <div className="flex items-center">
              {panDigits.map((digit, i) => (
                <span
                  key={i}
                  className="pan-digit-box border border-black font-mono font-bold text-[11px] mr-[1px] bg-white text-black inline-flex items-center justify-center"
                  style={{
                    width: '17px',
                    height: '20px',
                    lineHeight: '1',
                    textAlign: 'center',
                    boxSizing: 'border-box'
                  }}
                >
                  {digit}
                </span>
              ))}
            </div>
          </div>

          {/* INVOICE Box */}
          <div 
            className="border-2 border-black bg-white text-center"
            style={{
              padding: '2px 10px',
              lineHeight: '18px',
              display: 'inline-block'
            }}
          >
            <span className="text-xs sm:text-sm font-black text-gray-900 tracking-wider">
              INVOICE
            </span>
          </div>

          {/* Bill No. & Date */}
          <div className="text-right text-[11px] leading-tight min-w-[85px]">
            <div className="font-semibold text-gray-900">
              Bill No.: <span className="text-red-600 font-bold">{cleanBillNo}</span>
            </div>
            <div className="font-semibold text-gray-900 mt-0.5">
              Date: <span className="font-normal text-gray-800">{formattedDate}</span>
            </div>
          </div>
        </div>

        {/* Patient Details with Dotted Underline */}
        <div className="space-y-1 text-xs mt-1 mb-2">
          <div className="flex items-end flex-wrap">
            <span className="font-semibold text-gray-800 whitespace-nowrap mr-1.5 text-[11px]">Name of Patient:</span>
            <span className="dotted-line border-b border-dotted border-gray-700 flex-1 min-w-[100px] pb-0.5 font-medium uppercase break-words text-[11px]">
              {patientName}
            </span>
          </div>
          <div className="flex items-end flex-wrap">
            <span className="font-semibold text-gray-800 whitespace-nowrap mr-1.5 text-[11px]">Address:</span>
            <span className="dotted-line border-b border-dotted border-gray-700 flex-1 min-w-[100px] pb-0.5 font-medium break-words text-[11px]">
              {patientAddress}
            </span>
          </div>
        </div>

        {/* 10-Row Bordered Item Table */}
        <div className="w-full">
          <table className="w-full border-collapse border border-black text-[11px]" style={{ tableLayout: 'fixed' }}>
            <thead>
              <tr className="bg-gray-50/50" style={{ height: '24px' }}>
                <th 
                  className="border border-black px-1 text-center font-semibold text-gray-900 w-[12%]"
                  style={{ height: '24px', lineHeight: 'normal', verticalAlign: 'middle', padding: '2px 4px' }}
                >
                  S.N.
                </th>
                <th 
                  className="border border-black px-2 text-left font-semibold text-gray-900 w-[46%]"
                  style={{ height: '24px', lineHeight: 'normal', verticalAlign: 'middle', padding: '2px 4px' }}
                >
                  Description
                </th>
                <th 
                  className="border border-black px-1 text-center font-semibold text-gray-900 w-[14%]"
                  style={{ height: '24px', lineHeight: 'normal', verticalAlign: 'middle', padding: '2px 4px' }}
                >
                  Quantity
                </th>
                <th 
                  className="border border-black px-1.5 text-right font-semibold text-gray-900 w-[14%]"
                  style={{ height: '24px', lineHeight: 'normal', verticalAlign: 'middle', padding: '2px 4px' }}
                >
                  Rate
                </th>
                <th 
                  className="border border-black px-1.5 text-right font-semibold text-gray-900 w-[14%]"
                  style={{ height: '24px', lineHeight: 'normal', verticalAlign: 'middle', padding: '2px 4px' }}
                >
                  Amount
                </th>
              </tr>
            </thead>
            <tbody>
              {items.map((item, idx) => {
                const price = typeof item.price === 'string' ? parseFloat(item.price) : Number(item.price || 0);
                const qty = Number(item.quantity || 1);
                const lineAmount = item.total !== undefined ? Number(item.total) : qty * price;
                const displayName = item.name || 'Medicine Item';

                return (
                  <tr key={idx} className="item-row" style={{ height: '24px' }}>
                    <td 
                      className="border border-black px-1 text-center align-middle"
                      style={{ height: '24px', lineHeight: 'normal', verticalAlign: 'middle', padding: '2px 4px' }}
                    >
                      {idx + 1}
                    </td>
                    <td 
                      className="border border-black px-2 align-middle truncate font-medium text-gray-900"
                      style={{ height: '24px', lineHeight: 'normal', verticalAlign: 'middle', padding: '2px 4px' }}
                      title={displayName}
                    >
                      {displayName}
                    </td>
                    <td 
                      className="border border-black px-1 text-center align-middle font-mono"
                      style={{ height: '24px', lineHeight: 'normal', verticalAlign: 'middle', padding: '2px 4px' }}
                    >
                      {qty}
                    </td>
                    <td 
                      className="border border-black px-1.5 text-right align-middle font-mono"
                      style={{ height: '24px', lineHeight: 'normal', verticalAlign: 'middle', padding: '2px 4px' }}
                    >
                      {price.toFixed(2)}
                    </td>
                    <td 
                      className="border border-black px-1.5 text-right align-middle font-mono font-semibold"
                      style={{ height: '24px', lineHeight: 'normal', verticalAlign: 'middle', padding: '2px 4px' }}
                    >
                      {lineAmount.toFixed(2)}
                    </td>
                  </tr>
                );
              })}

              {/* Pad with empty rows to exactly 10 rows minimum */}
              {Array.from({ length: emptyRowsCount }).map((_, i) => (
                <tr key={`empty-${i}`} className="item-row" style={{ height: '24px' }}>
                  <td className="border border-black" style={{ height: '24px' }}></td>
                  <td className="border border-black" style={{ height: '24px' }}></td>
                  <td className="border border-black" style={{ height: '24px' }}></td>
                  <td className="border border-black" style={{ height: '24px' }}></td>
                  <td className="border border-black" style={{ height: '24px' }}></td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-gray-50/30" style={{ height: '24px' }}>
                <td 
                  colSpan={4} 
                  className="border border-black px-2 text-right font-bold text-gray-900"
                  style={{ height: '24px', lineHeight: 'normal', verticalAlign: 'middle', padding: '2px 4px' }}
                >
                  Total
                </td>
                <td 
                  className="border border-black px-1.5 text-right font-bold text-gray-900 font-mono"
                  style={{ height: '24px', lineHeight: 'normal', verticalAlign: 'middle', padding: '2px 4px' }}
                >
                  {Number(data.total || 0).toFixed(2)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        {/* Amount in words: Auto-fit 2 to 3 lines with authentic dotted underlines */}
        <div className="mt-2 text-xs" style={{ minHeight: '36px' }}>
          <div style={{ lineHeight: '1.6', display: 'flex', alignItems: 'baseline', flexWrap: 'wrap' }}>
            <span className="font-semibold text-gray-800 mr-1.5 whitespace-nowrap text-[11px]">Amount in words:</span>
            <span 
              className="font-medium italic text-gray-950 text-[11px] border-b border-dotted border-gray-700 flex-1 min-w-[140px]"
              style={{
                lineHeight: '1.6',
                wordBreak: 'break-word',
                paddingBottom: '1px'
              }}
            >
              {amountInWords}
            </span>
          </div>
          {/* Continuation dotted underline line */}
          <div className="border-b border-dotted border-gray-600 w-full mt-1" style={{ height: '1px' }}></div>
        </div>
      </div>

      {/* Footer: Thank You & Signature */}
      <div className="flex justify-between items-end mt-6 pt-1 text-xs">
        <p className="font-bold text-gray-900 text-xs">Thank You!</p>
        <div className="text-center">
          <div className="border-t border-gray-800 w-32 pt-0.5 font-semibold text-gray-800 text-[11px]">
            Signature
          </div>
        </div>
      </div>
    </div>
  );
}

export function BillLayout({ data }: { data: BillData }) {
  return (
    <div className="w-full">
      {/* Print Styles for exact landscape A4 side-by-side dual copies */}
      <style dangerouslySetInnerHTML={{ __html: `
        @media print {
          @page {
            size: A4 landscape;
            margin: 4mm 6mm;
          }
          html, body {
            width: 100% !important;
            height: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
            background: white !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          body * {
            visibility: hidden !important;
          }
          #printable-bill, #printable-bill * {
            visibility: visible !important;
          }
          #printable-bill {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            max-width: 100% !important;
            display: flex !important;
            flex-direction: row !important;
            justify-content: space-between !important;
            align-items: stretch !important;
            gap: 6mm !important;
            margin: 0 !important;
            padding: 4mm !important;
            background: white !important;
            box-sizing: border-box !important;
          }
          .bill-copy {
            width: 48.5% !important;
            max-width: 48.5% !important;
            flex: 1 1 48.5% !important;
            box-sizing: border-box !important;
            border: 1px solid #000 !important;
            padding: 10px 14px !important;
            box-shadow: none !important;
            page-break-inside: avoid !important;
            break-inside: avoid !important;
          }
        }
      `}} />

      {/* Two Identical Copies Side-by-Side */}
      <div 
        id="printable-bill"
        className="flex flex-col lg:flex-row gap-4 justify-center items-center lg:items-stretch w-full mx-auto"
      >
        <SingleBillCard data={data} />
        <SingleBillCard data={data} />
      </div>
    </div>
  );
}
