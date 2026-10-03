"use client";

import React, { useState } from 'react';
import { RotateCcw, Loader2, ShieldAlert, CheckCircle2, Trash2, PackageCheck, Hash } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';

type Counts = Record<string, number>;

const LABELS: Record<string, string> = {
  sales: 'Sales bills',
  purchase_orders: 'Purchase orders',
  grns: 'Goods received (GRN)',
  journal_vouchers: 'Accounting vouchers',
  stock_movements: 'Stock in/out records',
};

/**
 * Setup → "Reset Transactions"
 * Deletes all sales, purchases and accounting records, restores opening stock
 * and restarts every document number at 1 (next bill INV-00001).
 */
export function ResetTransactionsCard() {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [counts, setCounts] = useState<Counts | null>(null);
  const [confirmText, setConfirmText] = useState('');
  const [loading, setLoading] = useState(false);
  const [running, setRunning] = useState(false);

  const openDialog = async () => {
    setOpen(true);
    setConfirmText('');
    setCounts(null);
    setLoading(true);
    try {
      const res = await fetch('/api/admin/reset-transactions');
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || json.message || 'Not allowed');
      setCounts(json.data);
    } catch (e: any) {
      toast({ variant: 'destructive', title: 'Cannot load summary', description: e.message });
      setOpen(false);
    } finally {
      setLoading(false);
    }
  };

  const runReset = async () => {
    setRunning(true);
    try {
      const res = await fetch('/api/admin/reset-transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ confirm: 'RESET' }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || json.message || 'Reset failed');
      toast({
        title: 'Transactions reset',
        description: `All records cleared, opening stock restored. Next bill: ${json.data.nextBillNumber}`,
      });
      setOpen(false);
      setTimeout(() => window.location.reload(), 900);
    } catch (e: any) {
      toast({ variant: 'destructive', title: 'Reset failed — nothing was changed', description: e.message });
    } finally {
      setRunning(false);
    }
  };

  const total = counts ? Object.values(counts).reduce((a, b) => a + b, 0) : 0;

  return (
    <>
      <Card className="border-rose-200 bg-gradient-to-r from-rose-50/80 to-white shadow-sm">
        <CardHeader className="pb-3">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-lg bg-rose-100">
              <RotateCcw className="h-6 w-6 text-rose-600" />
            </div>
            <div className="flex-1">
              <CardTitle className="text-lg font-bold">Reset Transactions</CardTitle>
              <CardDescription className="text-xs">
                Delete all sales, purchases and accounting records and go back to the opening state.
                Company setup, users, items and <strong>opening stock</strong> are kept. Bill numbers restart at <strong>INV-00001</strong>.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2 text-[11px] text-muted-foreground">
            <span className="inline-flex items-center gap-1 rounded bg-white border px-2 py-1"><Trash2 className="h-3 w-3 text-rose-500" /> Sales · Purchases · Vouchers</span>
            <span className="inline-flex items-center gap-1 rounded bg-white border px-2 py-1"><PackageCheck className="h-3 w-3 text-emerald-600" /> Opening stock restored</span>
            <span className="inline-flex items-center gap-1 rounded bg-white border px-2 py-1"><Hash className="h-3 w-3 text-blue-600" /> Numbering from 1</span>
          </div>
          <Button id="reset-transactions-btn" variant="destructive" onClick={openDialog} className="shrink-0">
            <RotateCcw className="h-4 w-4 mr-2" />
            Reset Transactions
          </Button>
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={(v) => !running && setOpen(v)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-rose-700">
              <ShieldAlert className="h-5 w-5" /> Reset all transactions?
            </DialogTitle>
            <DialogDescription>
              This permanently deletes the records below. A backup is saved on the server first.
            </DialogDescription>
          </DialogHeader>

          {loading ? (
            <div className="flex items-center justify-center py-6 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin mr-2" /> Checking records…
            </div>
          ) : counts ? (
            <div className="space-y-3">
              <div className="rounded-md border divide-y text-sm">
                {Object.entries(counts).map(([k, v]) => (
                  <div key={k} className="flex justify-between px-3 py-1.5">
                    <span>{LABELS[k] || k}</span>
                    <span className={`font-mono font-semibold ${v ? 'text-rose-600' : 'text-muted-foreground'}`}>{v}</span>
                  </div>
                ))}
              </div>
              <div className="rounded-md bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs text-emerald-800 flex gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                Kept: company info, users, settings, items, customers, suppliers and opening stock.
              </div>
              {total === 0 && (
                <p className="text-xs text-muted-foreground">There are no transactions now. Running it again only restarts the numbering.</p>
              )}
              <div className="space-y-1.5">
                <label htmlFor="reset-confirm-input" className="text-xs font-medium">
                  Type <span className="font-mono font-bold text-rose-600">RESET</span> to confirm
                </label>
                <Input
                  id="reset-confirm-input"
                  value={confirmText}
                  onChange={(e) => setConfirmText(e.target.value)}
                  placeholder="RESET"
                  autoComplete="off"
                  disabled={running}
                />
              </div>
            </div>
          ) : null}

          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)} disabled={running}>Cancel</Button>
            <Button
              id="reset-confirm-btn"
              variant="destructive"
              onClick={runReset}
              disabled={confirmText.trim().toUpperCase() !== 'RESET' || running || loading}
            >
              {running ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <RotateCcw className="h-4 w-4 mr-2" />}
              {running ? 'Resetting…' : 'Reset Now'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
