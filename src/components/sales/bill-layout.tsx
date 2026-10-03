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

// ════════════════════════════════════════════════════════════════════════════
// PRINT / PDF ENGINE
// Both outputs are produced from ONE "stage": an off-screen clone of the live
// bill rendered with the app's own CSS at a fixed A4-landscape width.
//  • Print: every element of the stage gets its *computed* style inlined, then
//    the result is written into an isolated iframe → identical to app preview.
//  • PDF:   the stage is rasterised by html2canvas → identical to app preview.
// Nothing is restyled by class-name guessing, so no content (footer, Thank You,
// Signature, PAN, INVOICE …) can be lost or re-arranged.
// ════════════════════════════════════════════════════════════════════════════

const BILL_STAGE_WIDTH = 1000; // px – two 480px copies + gap fit A4 landscape
const BILL_COPY_WIDTH = 480;

// CSS properties copied from computed style → inline (print iframe path)
const INLINE_STYLE_PROPS = [
  'display', 'position', 'top', 'right', 'bottom', 'left', 'box-sizing',
  'flex-direction', 'flex-wrap', 'flex-grow', 'flex-shrink', 'flex-basis',
  'align-items', 'align-self', 'justify-content', 'row-gap', 'column-gap',
  'width', 'min-width', 'max-width', 'height', 'min-height', 'max-height',
  'margin-top', 'margin-right', 'margin-bottom', 'margin-left',
  'padding-top', 'padding-right', 'padding-bottom', 'padding-left',
  'border-top-width', 'border-right-width', 'border-bottom-width', 'border-left-width',
  'border-top-style', 'border-right-style', 'border-bottom-style', 'border-left-style',
  'border-top-color', 'border-right-color', 'border-bottom-color', 'border-left-color',
  'border-collapse', 'border-spacing', 'table-layout',
  'font-family', 'font-size', 'font-weight', 'font-style', 'line-height',
  'letter-spacing', 'text-align', 'text-transform', 'text-decoration-line',
  'white-space', 'word-break', 'overflow-wrap', 'overflow', 'text-overflow',
  'vertical-align', 'color', 'background-color', 'object-fit', 'visibility',
];

/** Build an off-screen clone of the bill laid out at a fixed print width using the app's CSS. */
function createBillStage(source: HTMLElement): { stage: HTMLElement; root: HTMLElement } {
  const stage = document.createElement('div');
  stage.setAttribute('aria-hidden', 'true');
  stage.style.cssText = `position:absolute;left:-30000px;top:0;width:${BILL_STAGE_WIDTH}px;background:#ffffff;pointer-events:none;`;

  const root = source.cloneNode(true) as HTMLElement;
  root.removeAttribute('id');
  root.className = '';
  root.style.cssText = `display:flex;flex-direction:row;justify-content:center;align-items:stretch;gap:16px;width:${BILL_STAGE_WIDTH}px;padding:8px;box-sizing:border-box;background:#ffffff;`;

  root.querySelectorAll<HTMLElement>('.bill-copy').forEach((card) => {
    card.style.width = `${BILL_COPY_WIDTH}px`;
    card.style.maxWidth = `${BILL_COPY_WIDTH}px`;
    card.style.flex = `0 0 ${BILL_COPY_WIDTH}px`;
    card.style.boxShadow = 'none';
    card.style.borderRadius = '0';
  });

  stage.appendChild(root);
  document.body.appendChild(stage);
  return { stage, root };
}

/** Wait until all images inside an element are decoded (logo). */
async function waitForImages(el: HTMLElement): Promise<void> {
  const imgs = Array.from(el.querySelectorAll('img'));
  await Promise.all(
    imgs.map((img) =>
      img.complete && img.naturalWidth > 0
        ? Promise.resolve()
        : new Promise<void>((resolve) => {
            img.onload = () => resolve();
            img.onerror = () => resolve();
          })
    )
  );
}

/** Deep-clone `root` with every element's computed style inlined (class-independent). */
function cloneWithInlinedStyles(root: HTMLElement): HTMLElement {
  const clone = root.cloneNode(true) as HTMLElement;
  const srcEls = [root, ...Array.from(root.querySelectorAll<HTMLElement>('*'))];
  const dstEls = [clone, ...Array.from(clone.querySelectorAll<HTMLElement>('*'))];

  srcEls.forEach((src, i) => {
    const dst = dstEls[i];
    if (!dst) return;
    const cs = window.getComputedStyle(src);
    let css = '';
    for (const prop of INLINE_STYLE_PROPS) {
      const value = cs.getPropertyValue(prop);
      if (value) css += `${prop}:${value};`;
    }
    dst.setAttribute('style', css);
    dst.removeAttribute('class');
    if (dst instanceof HTMLImageElement && src instanceof HTMLImageElement) {
      dst.src = src.currentSrc || src.src; // absolute URL for the iframe
    }
  });
  return clone;
}

/** Render a style-inlined element to a canvas using the browser's native layout (SVG foreignObject). */
async function rasterizeWithForeignObject(
  node: HTMLElement,
  width: number,
  height: number,
  scale: number
): Promise<HTMLCanvasElement> {
  const xhtml = new XMLSerializer().serializeToString(node);
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width * scale}" height="${height * scale}" viewBox="0 0 ${width} ${height}">` +
    `<foreignObject x="0" y="0" width="${width}" height="${height}">${xhtml}</foreignObject></svg>`;
  const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const i = new Image();
    i.onload = () => resolve(i);
    i.onerror = () => reject(new Error('SVG foreignObject image failed to load'));
    i.src = url;
  });

  const canvas = document.createElement('canvas');
  canvas.width = width * scale;
  canvas.height = height * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D context unavailable');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  canvas.toDataURL('image/png'); // throws early if the canvas got tainted (→ fallback)
  return canvas;
}

// Enterprise iframe-based Print: isolates bill from the modal & prints on 1 A4 landscape page
export function printBillDocument(elementId: string = 'printable-bill'): boolean {
  if (typeof window === 'undefined') return false;

  const el = document.getElementById(elementId);
  if (!el) {
    window.print();
    return false;
  }

  document.getElementById('bill-print-iframe')?.remove();

  const { stage, root } = createBillStage(el);
  const printable = cloneWithInlinedStyles(root);
  stage.remove();

  const iframe = document.createElement('iframe');
  iframe.id = 'bill-print-iframe';
  iframe.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;';
  document.body.appendChild(iframe);

  const iframeDoc = iframe.contentWindow?.document;
  if (!iframeDoc) {
    window.print();
    return false;
  }

  iframeDoc.open();
  iframeDoc.write(`<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>Bill Print</title>
    <style>
      @page { size: A4 landscape; margin: 6mm; }
      html, body { margin: 0; padding: 0; background: #ffffff; }
      body {
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
        display: flex;
        justify-content: center;
      }
      /* ${BILL_STAGE_WIDTH}px stage → fit the printable width of A4 landscape (≈ 285mm) */
      .bill-print-root { zoom: 1.06; break-inside: avoid; page-break-inside: avoid; }
    </style>
  </head>
  <body><div class="bill-print-root">${printable.outerHTML}</div></body>
</html>`);
  iframeDoc.close();

  const doPrint = () => {
    iframe.contentWindow?.focus();
    iframe.contentWindow?.print();
    setTimeout(() => iframe.remove(), 2000);
  };

  const body = iframeDoc.body;
  if (body) {
    waitForImages(body).then(() => setTimeout(doPrint, 150));
  } else {
    setTimeout(doPrint, 400);
  }

  return true;
}

/** Force a real file download into the browser's Downloads folder (no in-tab PDF viewer). */
function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

/** Place a canvas on an A4-landscape page (aspect-fit, centred) and download it. */
async function saveCanvasAsPdf(canvas: HTMLCanvasElement, filename: string) {
  const { default: jsPDF } = await import('jspdf');
  const imgData = canvas.toDataURL('image/jpeg', 0.98);
  const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const pdfWidth = 297;
  const pdfHeight = 210;
  const margin = 6;
  const availWidth = pdfWidth - margin * 2;
  const availHeight = pdfHeight - margin * 2;
  let imgWidth = availWidth;
  let imgHeight = (canvas.height * imgWidth) / canvas.width;
  if (imgHeight > availHeight) {
    imgHeight = availHeight;
    imgWidth = (canvas.width * imgHeight) / canvas.height;
  }
  pdf.addImage(imgData, 'JPEG', (pdfWidth - imgWidth) / 2, (pdfHeight - imgHeight) / 2, imgWidth, imgHeight);
  downloadBlob(pdf.output('blob'), filename);
}

// Preload the PDF libraries so the click → download gap stays short
export function preloadPdfLibs() {
  if (typeof window === 'undefined') return;
  void import('html2canvas');
  void import('jspdf');
}

// Client-side export of the bill to an A4 landscape PDF that matches the app preview
export async function exportBillToPdf(
  elementId: string = 'printable-bill',
  filename: string = 'hospital_bill.pdf'
): Promise<boolean> {
  const el = document.getElementById(elementId);
  if (!el) {
    console.error(`Element #${elementId} not found for PDF export`);
    return false;
  }
  let stage: HTMLElement | null = null;
  try {
    const { default: html2canvas } = await import('html2canvas');

    const built = createBillStage(el);
    stage = built.stage;
    await waitForImages(built.root);

    // Same class-independent, style-inlined clone that the print path uses
    const printable = cloneWithInlinedStyles(built.root);
    // Embed images as data URLs so the browser-native (foreignObject) renderer can draw them
    const srcImgs = Array.from(built.root.querySelectorAll('img'));
    Array.from(printable.querySelectorAll('img')).forEach((img, i) => {
      const src = srcImgs[i];
      if (!src || !src.naturalWidth) return;
      try {
        const c = document.createElement('canvas');
        c.width = src.naturalWidth;
        c.height = src.naturalHeight;
        c.getContext('2d')?.drawImage(src, 0, 0);
        img.src = c.toDataURL('image/png');
      } catch {
        /* cross-origin logo: keep original src */
      }
    });
    stage.replaceChildren(printable);

    // Rasterise with the browser's own layout engine (SVG foreignObject), so the
    // PDF is pixel-identical to the app/print view (no html2canvas text "sinking").
    const width = Math.ceil(printable.offsetWidth);
    const height = Math.ceil(printable.offsetHeight);
    let canvas: HTMLCanvasElement;
    try {
      canvas = await rasterizeWithForeignObject(printable, width, height, 3);
    } catch (err) {
      console.warn('Native rasteriser unavailable, falling back to html2canvas', err);
      canvas = await html2canvas(printable, {
        scale: 3,
        useCORS: true,
        backgroundColor: '#ffffff',
        logging: false,
        windowWidth: BILL_STAGE_WIDTH + 200,
      });
    }

    stage.remove();
    stage = null;
    await saveCanvasAsPdf(canvas, filename);
    return true;
  } catch (error) {
    console.error('Primary PDF export failed, using live-element fallback:', error);
    stage?.remove();
    stage = null;
    // Last resort: rasterise the live bill exactly as shown on screen
    try {
      const { default: html2canvas } = await import('html2canvas');
      const canvas = await html2canvas(el, { scale: 2, useCORS: true, backgroundColor: '#ffffff', logging: false });
      await saveCanvasAsPdf(canvas, filename);
      return true;
    } catch (fallbackError) {
      console.error('Failed to export PDF:', fallbackError);
      return false;
    }
  } finally {
    stage?.remove();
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
          <div className="text-right text-[11px] leading-tight min-w-[85px] whitespace-nowrap flex-shrink-0">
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
