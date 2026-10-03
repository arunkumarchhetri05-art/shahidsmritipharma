"use client";

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Search, RefreshCw, Loader2, PackageOpen, ChevronLeft, ChevronRight, Keyboard } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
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
const money = (n: number) => n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function SavedOpeningStockGrid({
  refreshKey,
  currency = 'Rs',
  showBatch = true,
  showExpiry = true,
  onChanged,
}: {
  refreshKey: number;
  currency?: string;
  showBatch?: boolean;
  showExpiry?: boolean;
  onChanged?: () => void;
}) {
  const { toast } = useToast();
  const [rows, setRows] = useState<OpeningEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(0);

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
          acc.cost += r.quantity * r.costPrice;
          acc.sale += r.quantity * r.sellingPrice;
          return acc;
        },
        { qty: 0, cost: 0, sale: 0 }
      ),
    [filtered]
  );

  const saveCell = async (row: OpeningEntry, field: EditableField, raw: string): Promise<boolean> => {
    const value = ['quantity', 'costPrice', 'sellingPrice'].includes(field) ? Number(raw) : raw;
    if (typeof value === 'number' && (!Number.isFinite(value) || value < 0)) {
      toast({ variant: 'destructive', title: 'Invalid number', description: 'Enter 0 or a positive number.' });
      return false;
    }
    try {
      const res = await fetch('/api/opening-stock/entries', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ movementId: row.movementId, field, value }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || json.message || 'Update failed');
      const updated: OpeningEntry = json.data;
      setRows((prev) =>
        prev.map((r) => {
          if (r.movementId === updated.movementId) return updated;
          // selling price is item-level → keep sibling batches of the same item in sync
          if (r.itemId === updated.itemId && field === 'sellingPrice') {
            return { ...r, sellingPrice: updated.sellingPrice };
          }
          return r;
        })
      );
      onChanged?.();
      return true;
    } catch (e: any) {
      toast({ variant: 'destructive', title: 'Not saved', description: e.message });
      return false;
    }
  };

  // Column indexes for keyboard navigation (only editable columns need distinct ids)
  const COL = { batch: 1, expiry: 2, qty: 3, cost: 4, sell: 5 };
  const th = 'h-10 px-2 text-left align-middle text-[11px] font-semibold uppercase tracking-wide text-slate-500 whitespace-nowrap';
  const td = 'px-2 py-0.5 align-middle border-r border-slate-100';

  return (
    <Card className="overflow-hidden">
      <CardHeader className="pb-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2">
              <PackageOpen className="h-5 w-5 text-emerald-600" />
              Saved Opening Stock
              <span className="text-sm font-normal text-muted-foreground">({filtered.length} entries)</span>
            </CardTitle>
            <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1.5">
              <Keyboard className="h-3.5 w-3.5" />
              Click a white cell to edit like Excel · <kbd className="px-1 rounded bg-muted">Enter</kbd> save &amp; next row ·
              <kbd className="px-1 rounded bg-muted">Tab</kbd> next cell · <kbd className="px-1 rounded bg-muted">Esc</kbd> cancel
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                id="opening-stock-search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search item, code, batch…"
                className="pl-8 w-64"
              />
            </div>
            <Button variant="outline" size="icon" onClick={load} disabled={loading} aria-label="Reload">
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
            </Button>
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
                      <td className={`${td} text-center text-xs text-muted-foreground`}>{page * PAGE_SIZE + i + 1}</td>
                      <td className={`${td} font-mono text-xs text-muted-foreground whitespace-nowrap`}>{r.itemCode}</td>
                      <td className={td}>
                        <div className="font-medium leading-tight">{r.name}</div>
                        {r.category && <div className="text-[11px] text-muted-foreground">{r.category}</div>}
                      </td>
                      {showBatch && (
                        <td className={td}>
                          {r.batchId != null ? (
                            <GridCell grid="saved" row={rowIdx} col={COL.batch} value={r.batchNumber}
                              ariaLabel={`Batch for ${r.name}`}
                              onCommit={(v) => saveCell(r, 'batchNumber', v)} />
                          ) : <span className="text-muted-foreground px-2">—</span>}
                        </td>
                      )}
                      {showExpiry && (
                        <td className={td}>
                          {r.batchId != null ? (
                            <GridCell grid="saved" row={rowIdx} col={COL.expiry} type="date" value={r.expiryDate}
                              ariaLabel={`Expiry for ${r.name}`}
                              onCommit={(v) => saveCell(r, 'expiryDate', v)} />
                          ) : <span className="text-muted-foreground px-2">—</span>}
                        </td>
                      )}
                      <td className={`${td} capitalize text-muted-foreground`}>{r.unit}</td>
                      <td className={td}>
                        <GridCell grid="saved" row={rowIdx} col={COL.qty} type="number" step="1" min={0} align="right"
                          value={r.quantity} ariaLabel={`Opening quantity for ${r.name}`}
                          className="font-semibold"
                          onCommit={(v) => saveCell(r, 'quantity', v)} />
                      </td>
                      <td className={`${td} text-right tabular-nums ${r.currentStock !== r.quantity ? 'text-amber-700' : 'text-muted-foreground'}`}>
                        {r.currentStock}
                      </td>
                      <td className={td}>
                        <GridCell grid="saved" row={rowIdx} col={COL.cost} type="number" step="0.01" min={0} align="right"
                          value={r.costPrice} format={(v) => money(Number(v))} ariaLabel={`Cost price for ${r.name}`}
                          onCommit={(v) => saveCell(r, 'costPrice', v)} />
                      </td>
                      <td className={td}>
                        <GridCell grid="saved" row={rowIdx} col={COL.sell} type="number" step="0.01" min={0} align="right"
                          value={r.sellingPrice} format={(v) => money(Number(v))} ariaLabel={`Selling price for ${r.name}`}
                          onCommit={(v) => saveCell(r, 'sellingPrice', v)} />
                      </td>
                      <td className={`${td} text-right tabular-nums font-semibold`}>{money(amount)}</td>
                      <td className={`px-2 text-right tabular-nums text-xs ${margin < 0 ? 'text-rose-600' : 'text-emerald-700'}`}>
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
                  <td />
                  <td colSpan={2} className="px-2 text-right text-xs font-normal text-muted-foreground">
                    Sale value: {currency} {money(totals.sale)}
                  </td>
                  <td className="px-2 text-right tabular-nums text-emerald-700">{currency} {money(totals.cost)}</td>
                  <td />
                </tr>
              </tfoot>
            )}
          </table>
        </div>
        {pageCount > 1 && (
          <div className="flex items-center justify-between px-4 py-2.5 text-xs text-muted-foreground">
            <span>
              Showing {page * PAGE_SIZE + 1}–{Math.min(filtered.length, (page + 1) * PAGE_SIZE)} of {filtered.length}
            </span>
            <div className="flex items-center gap-1">
              <Button variant="outline" size="sm" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <span className="px-2">Page {page + 1} / {pageCount}</span>
              <Button variant="outline" size="sm" disabled={page >= pageCount - 1} onClick={() => setPage((p) => p + 1)}>
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
