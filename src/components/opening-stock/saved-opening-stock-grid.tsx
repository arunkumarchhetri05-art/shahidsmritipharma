"use client";

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Search,
  RefreshCw,
  Loader2,
  PackageOpen,
  ChevronLeft,
  ChevronRight,
  Keyboard,
  FileText,
  FileSpreadsheet,
  Printer,
  ChevronDown,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from '@/components/ui/dropdown-menu';
import { useToast } from '@/hooks/use-toast';
import { GridCell } from './grid-cell';

export interface OpeningEntry {
  movementId: number;
  itemId: string;
  itemCode: string | null;
  name: string;
  category: string | null;
  unit: string | null;
  batchId: number | null;
  batchNumber: string | null;
  expiryDate: string | null;
  quantity: number;
  currentStock: number;
  costPrice: number;
  sellingPrice: number;
  createdAt: string;
}

type EditableField = 'quantity' | 'costPrice' | 'sellingPrice' | 'batchNumber' | 'expiryDate';

const PAGE_SIZE = 50;
const money = (n: number) =>
  n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function formatDisplayDate(dateStr: string | null | undefined): string {
  if (!dateStr) return '—';
  const clean = String(dateStr).split('T')[0];
  const parts = clean.split('-');
  if (parts.length === 3 && parts[0].length === 4) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  return dateStr;
}

// Downloads a file directly via an invisible iframe from the server export endpoint.
// This guarantees native Content-Disposition filename and extension handling in Chrome.
function downloadViaApi(url: string) {
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.width = '0px';
  iframe.style.height = '0px';
  iframe.style.border = 'none';
  iframe.style.opacity = '0';
  iframe.src = url;
  document.body.appendChild(iframe);
  setTimeout(() => {
    if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
  }, 6000);
}

export function SavedOpeningStockGrid({
  refreshKey,
  currency = 'Rs',
  companyInfo,
  showBatch = true,
  showExpiry = true,
  onChanged,
}: {
  refreshKey: number;
  currency?: string;
  companyInfo?: {
    name?: string;
    pan?: string;
    address?: string;
    phone?: string;
  };
  showBatch?: boolean;
  showExpiry?: boolean;
  onChanged?: () => void;
}) {
  const { toast } = useToast();
  const [rows, setRows] = useState<OpeningEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(0);
  const [exportingPdf, setExportingPdf] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/opening-stock/entries', { cache: 'no-store' });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || json.message || 'Failed to load');
      setRows(json.data);
    } catch (e: any) {
      toast({ variant: 'destructive', title: 'Could not load opening stock', description: e.message });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load, refreshKey]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) =>
      [r.name, r.itemCode, r.category, r.batchNumber].some((v) => v && v.toLowerCase().includes(q))
    );
  }, [rows, query]);

  useEffect(() => setPage(0), [query]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const pageRows = filtered.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE);

  const totals = useMemo(
    () =>
      filtered.reduce(
        (acc, r) => {
          acc.qty += r.quantity;
          acc.inStock += r.currentStock;
          acc.cost += r.quantity * r.costPrice;
          acc.sale += r.quantity * r.sellingPrice;
          return acc;
        },
        { qty: 0, inStock: 0, cost: 0, sale: 0 }
      ),
    [filtered]
  );

  // Optimistic in-place cell saving: updates UI instantly without waiting or reloading
  const saveCell = async (row: OpeningEntry, field: EditableField, raw: string): Promise<boolean> => {
    const value = ['quantity', 'costPrice', 'sellingPrice'].includes(field) ? Number(raw) : raw;
    if (typeof value === 'number' && (!Number.isFinite(value) || value < 0)) {
      toast({ variant: 'destructive', title: 'Invalid number', description: 'Enter 0 or a positive number.' });
      return false;
    }

    // 1. Optimistic update: instantly update UI locally
    const previousRows = rows;
    setRows((prev) =>
      prev.map((r) => {
        if (r.movementId === row.movementId) {
          const updated = { ...r };
          if (field === 'quantity') {
            const num = Number(value);
            const delta = num - r.quantity;
            updated.quantity = num;
            updated.currentStock = Math.max(0, r.currentStock + delta);
          } else if (field === 'costPrice') {
            updated.costPrice = Number(value);
          } else if (field === 'sellingPrice') {
            updated.sellingPrice = Number(value);
          } else if (field === 'batchNumber') {
            updated.batchNumber = String(value);
          } else if (field === 'expiryDate') {
            updated.expiryDate = String(value);
          }
          return updated;
        }
        // selling price is item-level → keep sibling batches of the same item in sync
        if (r.itemId === row.itemId && field === 'sellingPrice') {
          return { ...r, sellingPrice: Number(value) };
        }
        return r;
      })
    );

    // 2. Background PATCH to database
    try {
      const res = await fetch('/api/opening-stock/entries', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ movementId: row.movementId, field, value }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || json.message || 'Update failed');

      const serverUpdated: OpeningEntry = json.data;
      // Reconcile with official server record
      setRows((prev) =>
        prev.map((r) => {
          if (r.movementId === serverUpdated.movementId) return serverUpdated;
          if (r.itemId === serverUpdated.itemId && field === 'sellingPrice') {
            return { ...r, sellingPrice: serverUpdated.sellingPrice };
          }
          return r;
        })
      );
      onChanged?.();
      return true;
    } catch (e: any) {
      // Revert optimistic update on failure
      setRows(previousRows);
      toast({ variant: 'destructive', title: 'Not saved', description: e.message });
      return false;
    }
  };

  // --- Export to Excel (.csv format with UTF-8 BOM, downloaded cleanly via server endpoint) ---
  const handleExportExcel = () => {
    const records = filtered.length > 0 ? filtered : rows;
    if (records.length === 0) {
      toast({ title: 'No records', description: 'There are no opening stock records to export.' });
      return;
    }

    const q = query.trim() ? encodeURIComponent(query.trim()) : '';
    const exportUrl = `/api/opening-stock/export?format=excel${q ? `&query=${q}` : ''}`;
    downloadViaApi(exportUrl);

    toast({
      title: 'Excel Download Started',
      description: `Downloading ${records.length} opening stock records as .csv file. Check your Downloads.`,
    });
  };

  // --- Export to PDF (Downloaded cleanly via server endpoint with Content-Disposition) ---
  const handleExportPdf = () => {
    const records = filtered.length > 0 ? filtered : rows;
    if (records.length === 0) {
      toast({ title: 'No records', description: 'There are no opening stock records to export.' });
      return;
    }

    setExportingPdf(true);
    const q = query.trim() ? encodeURIComponent(query.trim()) : '';
    const exportUrl = `/api/opening-stock/export?format=pdf${q ? `&query=${q}` : ''}`;
    downloadViaApi(exportUrl);

    setTimeout(() => setExportingPdf(false), 2000);

    toast({
      title: 'PDF Download Started',
      description: `Downloading ${records.length} opening stock records as .pdf file. Check your Downloads.`,
    });
  };

  // --- Print Opening Stock Statement (Supports both Landscape and Portrait) ---
  const handlePrint = (orientation: 'landscape' | 'portrait' = 'landscape') => {
    const records = filtered.length > 0 ? filtered : rows;
    if (records.length === 0) {
      toast({ title: 'No records', description: 'There are no opening stock records to print.' });
      return;
    }

    const companyName = companyInfo?.name || 'Shahid Smriti Ayurveda Hospital Pvt. Ltd.';
    const address = companyInfo?.address || 'Balaju, Kathmandu, Nepal';
    const pan = companyInfo?.pan ? `PAN: ${companyInfo.pan}` : '';
    const printDate = new Date().toLocaleString('en-GB');

    const printWindow = window.open('', '_blank', 'width=1200,height=850');
    if (!printWindow) {
      toast({
        variant: 'destructive',
        title: 'Popup blocked',
        description: 'Please allow popups to open the print report window.',
      });
      return;
    }

    const rowsHtml = records
      .map((r, i) => {
        const margin =
          r.costPrice > 0 ? `${(((r.sellingPrice - r.costPrice) / r.costPrice) * 100).toFixed(1)}%` : '—';
        const amount = money(r.quantity * r.costPrice);
        return `
          <tr>
            <td style="text-align: center;">${i + 1}</td>
            <td style="font-family: monospace; font-size: 10px;">${r.itemCode || '—'}</td>
            <td>
              <div style="font-weight: 600;">${r.name}</div>
              ${r.category ? `<div style="font-size: 9.5px; color: #64748b;">${r.category}</div>` : ''}
            </td>
            ${showBatch ? `<td>${r.batchNumber || '—'}</td>` : ''}
            ${showExpiry ? `<td style="text-align: center;">${formatDisplayDate(r.expiryDate)}</td>` : ''}
            <td style="text-align: center;">${r.unit || '—'}</td>
            <td style="text-align: right; font-weight: 600;">${r.quantity}</td>
            <td style="text-align: right;">${r.currentStock}</td>
            <td style="text-align: right;">${r.costPrice.toFixed(2)}</td>
            <td style="text-align: right;">${r.sellingPrice.toFixed(2)}</td>
            <td style="text-align: right; font-weight: 600;">${amount}</td>
            <td style="text-align: right;">${margin}</td>
          </tr>
        `;
      })
      .join('');

    const html = `
      <!DOCTYPE html>
      <html id="doc-root" class="${orientation}">
        <head>
          <title>Opening Stock Statement - ${companyName}</title>
          <meta charset="utf-8" />
          <style>
            * { box-sizing: border-box; }
            body {
              font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
              color: #0f172a;
              margin: 0;
              padding: 0;
              background-color: #f1f5f9;
            }

            /* Interactive Preview Toolbar */
            .preview-toolbar {
              position: sticky;
              top: 0;
              z-index: 1000;
              background: #ffffff;
              border-bottom: 1px solid #cbd5e1;
              box-shadow: 0 2px 4px rgba(0,0,0,0.06);
              padding: 10px 20px;
              display: flex;
              align-items: center;
              justify-content: space-between;
              gap: 12px;
            }
            .toolbar-group {
              display: flex;
              align-items: center;
              gap: 8px;
            }
            .btn {
              display: inline-flex;
              align-items: center;
              gap: 6px;
              font-size: 13px;
              font-weight: 500;
              padding: 7px 14px;
              border-radius: 6px;
              cursor: pointer;
              border: 1px solid #cbd5e1;
              background: #ffffff;
              color: #334155;
              transition: all 0.15s ease;
            }
            .btn:hover { background: #f8fafc; }
            .btn-active {
              background: #059669 !important;
              color: #ffffff !important;
              border-color: #059669 !important;
              font-weight: 600;
            }
            .btn-primary {
              background: #059669;
              color: #ffffff;
              border-color: #047857;
              font-weight: 600;
            }
            .btn-primary:hover { background: #047857; }

            /* Printable Paper Sheet */
            .paper-sheet {
              background: #ffffff;
              margin: 20px auto;
              padding: 24px;
              box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1), 0 2px 4px -2px rgba(0,0,0,0.1);
              transition: width 0.2s ease;
            }

            /* Orientation Styles */
            html.landscape .paper-sheet {
              width: 1020px;
              max-width: 96%;
            }
            html.portrait .paper-sheet {
              width: 820px;
              max-width: 96%;
            }

            @page {
              size: A4 landscape;
              margin: 8mm 10mm;
            }
            html.portrait @page {
              size: A4 portrait;
              margin: 8mm 6mm;
            }

            .header {
              display: flex;
              justify-content: space-between;
              align-items: flex-start;
              border-bottom: 2px solid #059669;
              padding-bottom: 8px;
              margin-bottom: 12px;
            }
            .hospital-title {
              font-size: 18px;
              font-weight: 700;
              color: #065f46;
            }
            .sub {
              font-size: 11px;
              color: #475569;
              margin-top: 2px;
            }
            .report-tag { text-align: right; }
            .report-title {
              font-size: 14px;
              font-weight: 700;
              color: #047857;
              text-transform: uppercase;
              letter-spacing: 0.5px;
            }
            .stats {
              display: flex;
              flex-wrap: wrap;
              gap: 12px;
              margin-bottom: 12px;
              background: #f8fafc;
              border: 1px solid #e2e8f0;
              border-radius: 6px;
              padding: 8px 12px;
              font-size: 11px;
            }
            .stats-item strong { color: #065f46; }

            table {
              width: 100%;
              table-layout: fixed;
              border-collapse: collapse;
              font-size: 10px;
            }
            html.portrait table { font-size: 8.5px; }

            th {
              background-color: #059669;
              color: #ffffff;
              font-weight: 600;
              text-transform: uppercase;
              letter-spacing: 0.3px;
              padding: 6px 4px;
              border: 1px solid #047857;
              text-align: left;
              overflow: hidden;
            }
            td {
              padding: 4px 5px;
              border: 1px solid #cbd5e1;
              vertical-align: middle;
              word-break: break-word;
              overflow-wrap: break-word;
            }
            html.portrait td { padding: 3px 3px; }
            tr:nth-child(even) td { background-color: #f8fafc; }
            tfoot td {
              background-color: #e2e8f0 !important;
              font-weight: 700;
              border-top: 2px solid #64748b;
            }
            .sign-area {
              margin-top: 36px;
              display: flex;
              justify-content: space-between;
              font-size: 11px;
              color: #334155;
              page-break-inside: avoid;
            }
            .sign-box {
              border-top: 1px dashed #64748b;
              width: 170px;
              text-align: center;
              padding-top: 4px;
            }

            @media print {
              .preview-toolbar { display: none !important; }
              body { background: transparent !important; padding: 0 !important; }
              .paper-sheet {
                box-shadow: none !important;
                margin: 0 !important;
                padding: 0 !important;
                width: 100% !important;
                max-width: none !important;
              }
              thead { display: table-header-group; }
              tfoot { display: table-footer-group; }
              tr { page-break-inside: avoid; }
            }
          </style>
        </head>
        <body>
          <div class="preview-toolbar">
            <div class="toolbar-group">
              <span style="font-size: 12px; font-weight: 600; color: #475569; text-transform: uppercase;">Orientation:</span>
              <button id="btn-landscape" class="btn ${orientation === 'landscape' ? 'btn-active' : ''}" onclick="setOrientation('landscape')">
                <span>🖨️ Landscape (Wide)</span>
              </button>
              <button id="btn-portrait" class="btn ${orientation === 'portrait' ? 'btn-active' : ''}" onclick="setOrientation('portrait')">
                <span>📄 Portrait (Tall)</span>
              </button>
            </div>
            <div class="toolbar-group">
              <button class="btn btn-primary" onclick="window.print()">
                <span>🖨️ Print Now</span>
              </button>
              <button class="btn" onclick="window.close()">
                <span>Close</span>
              </button>
            </div>
          </div>

          <div class="paper-sheet">
            <div class="header">
              <div>
                <div class="hospital-title">${companyName}</div>
                <div class="sub">${address} ${pan ? ' | ' + pan : ''}</div>
              </div>
              <div class="report-tag">
                <div class="report-title">Opening Stock Statement</div>
                <div class="sub">Date: ${printDate}</div>
              </div>
            </div>

            <div class="stats">
              <div class="stats-item">Total Records: <strong>${records.length}</strong></div>
              <div class="stats-item">Opening Qty: <strong>${totals.qty.toLocaleString('en-IN')}</strong></div>
              <div class="stats-item">Current In Stock: <strong>${totals.inStock.toLocaleString('en-IN')}</strong></div>
              <div class="stats-item">Valuation (Cost): <strong>${currency} ${money(totals.cost)}</strong></div>
              <div class="stats-item">Sale Value: <strong>${currency} ${money(totals.sale)}</strong></div>
            </div>

            <table>
              <thead>
                <tr>
                  <th style="width: 3.5%; text-align: center;">#</th>
                  <th style="width: 8.5%;">Code</th>
                  <th style="width: 24%;">Item</th>
                  ${showBatch ? '<th style="width: 8%;">Batch</th>' : ''}
                  ${showExpiry ? '<th style="width: 8%; text-align: center;">Expiry</th>' : ''}
                  <th style="width: 6%; text-align: center;">Unit</th>
                  <th style="width: 8%; text-align: right;">Opening Qty</th>
                  <th style="width: 7.5%; text-align: right;">In Stock</th>
                  <th style="width: 8%; text-align: right;">Cost</th>
                  <th style="width: 8%; text-align: right;">Selling</th>
                  <th style="width: 11%; text-align: right;">Amount (${currency})</th>
                  <th style="width: 7.5%; text-align: right;">Margin</th>
                </tr>
              </thead>
              <tbody>
                ${rowsHtml}
              </tbody>
              <tfoot>
                <tr>
                  <td colspan="${3 + (showBatch ? 1 : 0) + (showExpiry ? 1 : 0) + 1}">Total (${records.length} Records)</td>
                  <td style="text-align: right;">${totals.qty.toLocaleString('en-IN')}</td>
                  <td style="text-align: right;">${totals.inStock.toLocaleString('en-IN')}</td>
                  <td colspan="2"></td>
                  <td style="text-align: right; color: #047857;">${money(totals.cost)}</td>
                  <td></td>
                </tr>
              </tfoot>
            </table>

            <div class="sign-area">
              <div class="sign-box">Prepared By (Pharmacist)</div>
              <div class="sign-box">Checked By (Store In-Charge)</div>
              <div class="sign-box">Authorized Signature</div>
            </div>
          </div>

          <script>
            function setOrientation(mode) {
              const root = document.getElementById('doc-root');
              const btnL = document.getElementById('btn-landscape');
              const btnP = document.getElementById('btn-portrait');
              if (mode === 'landscape') {
                root.className = 'landscape';
                btnL.className = 'btn btn-active';
                btnP.className = 'btn';
              } else {
                root.className = 'portrait';
                btnP.className = 'btn btn-active';
                btnL.className = 'btn';
              }
            }

            window.onload = function() {
              setTimeout(function() {
                window.print();
              }, 400);
            };
          </script>
        </body>
      </html>
    `;

    printWindow.document.open();
    printWindow.document.write(html);
    printWindow.document.close();
  };

  // Column indexes for keyboard navigation (only editable columns need distinct ids)
  const COL = { batch: 1, expiry: 2, qty: 3, cost: 4, sell: 5 };
  const th =
    'h-10 px-2 text-left align-middle text-[11px] font-semibold uppercase tracking-wide text-slate-500 whitespace-nowrap';
  const td = 'px-2 py-0.5 align-middle border-r border-slate-100';

  return (
    <Card className="overflow-hidden">
      <CardHeader className="py-3 px-4 sm:px-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Left: Title + Clean Inline Keyboard Guide */}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <CardTitle className="flex items-center gap-2 text-base md:text-lg shrink-0">
              <PackageOpen className="h-5 w-5 text-emerald-600 shrink-0" />
              <span>Saved Opening Stock</span>
              <span className="text-xs font-normal text-muted-foreground bg-slate-100 px-2 py-0.5 rounded-full">
                {filtered.length} entries
              </span>
            </CardTitle>

            <span className="text-slate-300 hidden md:inline">|</span>

            {/* Concise inline keyboard guide */}
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground whitespace-nowrap">
              <Keyboard className="h-3.5 w-3.5 text-slate-400 shrink-0" />
              <span className="text-[11px] text-slate-500">
                Click cell to edit ·{' '}
                <kbd className="px-1 py-0.5 rounded bg-slate-100 border text-[10px] font-mono text-slate-700">
                  Enter
                </kbd>{' '}
                next row ·{' '}
                <kbd className="px-1 py-0.5 rounded bg-slate-100 border text-[10px] font-mono text-slate-700">
                  Tab
                </kbd>{' '}
                next cell ·{' '}
                <kbd className="px-1 py-0.5 rounded bg-slate-100 border text-[10px] font-mono text-slate-700">
                  Esc
                </kbd>{' '}
                cancel
              </span>
            </div>
          </div>

          {/* Right: Search, Refresh, PDF, Excel, Print (with Landscape/Portrait) all inline */}
          <div className="flex items-center gap-1.5 flex-nowrap shrink-0">
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                id="opening-stock-search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search item, code, batch…"
                className="pl-8 w-44 md:w-52 h-8 text-xs bg-white"
              />
            </div>

            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8 shrink-0"
              onClick={load}
              disabled={loading}
              title="Reload list"
            >
              {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
            </Button>

            <div className="h-4 w-[1px] bg-slate-200 mx-0.5 hidden sm:block" />

            {/* PDF Button */}
            <Button
              variant="outline"
              size="sm"
              onClick={handleExportPdf}
              disabled={exportingPdf || filtered.length === 0}
              className="h-8 px-2.5 gap-1.5 text-xs font-medium text-rose-700 hover:text-rose-800 hover:bg-rose-50 border-rose-200 shrink-0"
              title="Download all opening stock records as .pdf"
            >
              {exportingPdf ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <FileText className="h-3.5 w-3.5 text-rose-600" />
              )}
              <span>PDF</span>
            </Button>

            {/* Excel Button */}
            <Button
              variant="outline"
              size="sm"
              onClick={handleExportExcel}
              disabled={filtered.length === 0}
              className="h-8 px-2.5 gap-1.5 text-xs font-medium text-emerald-700 hover:text-emerald-800 hover:bg-emerald-50 border-emerald-200 shrink-0"
              title="Download all opening stock records as .csv for Excel"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
              <span>Excel</span>
            </Button>

            {/* Print Dropdown with Landscape and Portrait options */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={filtered.length === 0}
                  className="h-8 px-2.5 gap-1 text-xs font-medium text-slate-700 hover:text-slate-900 hover:bg-slate-100 border-slate-300 shrink-0"
                  title="Print opening stock statement"
                >
                  <Printer className="h-3.5 w-3.5 text-slate-600" />
                  <span>Print</span>
                  <ChevronDown className="h-3 w-3 opacity-60 ml-0.5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52 text-xs">
                <DropdownMenuItem
                  onClick={() => handlePrint('landscape')}
                  className="flex items-center justify-between cursor-pointer py-2"
                >
                  <span className="font-semibold text-slate-800">Print Landscape</span>
                  <span className="text-[10px] text-muted-foreground bg-slate-100 px-1.5 py-0.5 rounded">
                    Wide
                  </span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => handlePrint('portrait')}
                  className="flex items-center justify-between cursor-pointer py-2"
                >
                  <span className="font-semibold text-slate-800">Print Portrait</span>
                  <span className="text-[10px] text-muted-foreground bg-slate-100 px-1.5 py-0.5 rounded">
                    Tall
                  </span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        <div className="overflow-x-auto border-y">
          <table className="w-full text-sm border-collapse">
            <thead className="bg-slate-50 sticky top-0 z-10">
              <tr className="border-b">
                <th className={`${th} w-10 text-center`}>#</th>
                <th className={th}>Code</th>
                <th className={`${th} min-w-[220px]`}>Item</th>
                {showBatch && <th className={`${th} w-28 bg-emerald-50/60`}>Batch ✎</th>}
                {showExpiry && <th className={`${th} w-36 bg-emerald-50/60`}>Expiry ✎</th>}
                <th className={th}>Unit</th>
                <th className={`${th} w-24 text-right bg-emerald-50/60`}>Opening Qty ✎</th>
                <th className={`${th} w-24 text-right`}>In Stock</th>
                <th className={`${th} w-28 text-right bg-emerald-50/60`}>Cost ✎</th>
                <th className={`${th} w-28 text-right bg-emerald-50/60`}>Selling ✎</th>
                <th className={`${th} w-32 text-right`}>Amount ({currency})</th>
                <th className={`${th} w-20 text-right`}>Margin</th>
              </tr>
            </thead>
            <tbody>
              {loading && rows.length === 0 ? (
                <tr>
                  <td colSpan={12} className="py-10 text-center text-muted-foreground">
                    <Loader2 className="h-5 w-5 animate-spin inline mr-2" /> Loading opening stock…
                  </td>
                </tr>
              ) : pageRows.length === 0 ? (
                <tr>
                  <td colSpan={12} className="py-10 text-center text-muted-foreground">
                    {query ? 'No entries match your search.' : 'No opening stock saved yet.'}
                  </td>
                </tr>
              ) : (
                pageRows.map((r, i) => {
                  const rowIdx = i;
                  const amount = r.quantity * r.costPrice;
                  const margin = r.costPrice > 0 ? ((r.sellingPrice - r.costPrice) / r.costPrice) * 100 : 0;
                  return (
                    <tr key={r.movementId} className="border-b hover:bg-slate-50/70 even:bg-slate-50/30">
                      <td className={`${td} text-center text-xs text-muted-foreground`}>
                        {page * PAGE_SIZE + i + 1}
                      </td>
                      <td className={`${td} font-mono text-xs text-muted-foreground whitespace-nowrap`}>
                        {r.itemCode}
                      </td>
                      <td className={td}>
                        <div className="font-medium leading-tight">{r.name}</div>
                        {r.category && <div className="text-[11px] text-muted-foreground">{r.category}</div>}
                      </td>
                      {showBatch && (
                        <td className={td}>
                          {r.batchId != null ? (
                            <GridCell
                              grid="saved"
                              row={rowIdx}
                              col={COL.batch}
                              value={r.batchNumber}
                              ariaLabel={`Batch for ${r.name}`}
                              onCommit={(v) => saveCell(r, 'batchNumber', v)}
                            />
                          ) : (
                            <span className="text-muted-foreground px-2">—</span>
                          )}
                        </td>
                      )}
                      {showExpiry && (
                        <td className={td}>
                          {r.batchId != null ? (
                            <GridCell
                              grid="saved"
                              row={rowIdx}
                              col={COL.expiry}
                              type="date"
                              value={r.expiryDate}
                              ariaLabel={`Expiry for ${r.name}`}
                              onCommit={(v) => saveCell(r, 'expiryDate', v)}
                            />
                          ) : (
                            <span className="text-muted-foreground px-2">—</span>
                          )}
                        </td>
                      )}
                      <td className={`${td} capitalize text-muted-foreground`}>{r.unit}</td>
                      <td className={td}>
                        <GridCell
                          grid="saved"
                          row={rowIdx}
                          col={COL.qty}
                          type="number"
                          step="1"
                          min={0}
                          align="right"
                          value={r.quantity}
                          ariaLabel={`Opening quantity for ${r.name}`}
                          className="font-semibold"
                          onCommit={(v) => saveCell(r, 'quantity', v)}
                        />
                      </td>
                      <td
                        className={`${td} text-right tabular-nums ${
                          r.currentStock !== r.quantity ? 'text-amber-700' : 'text-muted-foreground'
                        }`}
                      >
                        {r.currentStock}
                      </td>
                      <td className={td}>
                        <GridCell
                          grid="saved"
                          row={rowIdx}
                          col={COL.cost}
                          type="number"
                          step="0.01"
                          min={0}
                          align="right"
                          value={r.costPrice}
                          format={(v) => money(Number(v))}
                          ariaLabel={`Cost price for ${r.name}`}
                          onCommit={(v) => saveCell(r, 'costPrice', v)}
                        />
                      </td>
                      <td className={td}>
                        <GridCell
                          grid="saved"
                          row={rowIdx}
                          col={COL.sell}
                          type="number"
                          step="0.01"
                          min={0}
                          align="right"
                          value={r.sellingPrice}
                          format={(v) => money(Number(v))}
                          ariaLabel={`Selling price for ${r.name}`}
                          onCommit={(v) => saveCell(r, 'sellingPrice', v)}
                        />
                      </td>
                      <td className={`${td} text-right tabular-nums font-semibold`}>{money(amount)}</td>
                      <td
                        className={`px-2 text-right tabular-nums text-xs ${
                          margin < 0 ? 'text-rose-600' : 'text-emerald-700'
                        }`}
                      >
                        {r.costPrice > 0 ? `${margin.toFixed(1)}%` : '—'}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
            {filtered.length > 0 && (
              <tfoot className="bg-slate-100/80 font-semibold border-t-2 border-slate-300">
                <tr>
                  <td className="px-2 py-2.5" colSpan={3 + (showBatch ? 1 : 0) + (showExpiry ? 1 : 0) + 1}>
                    Total {query && <span className="font-normal text-muted-foreground">(filtered)</span>}
                  </td>
                  <td className="px-2 text-right tabular-nums">{totals.qty.toLocaleString('en-IN')}</td>
                  <td className="px-2 text-right tabular-nums text-muted-foreground">
                    {totals.inStock.toLocaleString('en-IN')}
                  </td>
                  <td colSpan={2} className="px-2 text-right text-xs font-normal text-muted-foreground">
                    Sale value: {currency} {money(totals.sale)}
                  </td>
                  <td className="px-2 text-right tabular-nums text-emerald-700">
                    {currency} {money(totals.cost)}
                  </td>
                  <td />
                </tr>
              </tfoot>
            )}
          </table>
        </div>
        {pageCount > 1 && (
          <div className="flex items-center justify-between px-4 py-2.5 text-xs text-muted-foreground">
            <span>
              Showing {page * PAGE_SIZE + 1}–{Math.min(filtered.length, (page + 1) * PAGE_SIZE)} of{' '}
              {filtered.length}
            </span>
            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="sm"
                disabled={page === 0}
                onClick={() => setPage((p) => p - 1)}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <span className="px-2">
                Page {page + 1} / {pageCount}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= pageCount - 1}
                onClick={() => setPage((p) => p + 1)}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
