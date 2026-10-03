"use client";

import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { BookOpen, RefreshCw, Printer, ArrowDownRight, ArrowUpRight, Scale, ArrowUpDown, ArrowUp, ArrowDown } from "lucide-react";
import { format } from "date-fns";

type SortKey = 'date' | 'voucherNumber' | 'voucherType' | 'narration' | 'debit' | 'credit' | 'runningBalance';
type SortDir = 'asc' | 'desc' | null;

function SortIcon({ col, sortKey, sortDir }: { col: SortKey; sortKey: SortKey | null; sortDir: SortDir }) {
  if (sortKey !== col) return <ArrowUpDown className="inline ml-1 h-3 w-3 text-muted-foreground/40 group-hover:text-foreground transition-colors" />;
  if (sortDir === 'asc')  return <ArrowUp   className="inline ml-1 h-3 w-3 text-primary" />;
  if (sortDir === 'desc') return <ArrowDown  className="inline ml-1 h-3 w-3 text-primary" />;
  return <ArrowUpDown className="inline ml-1 h-3 w-3 text-muted-foreground/40" />;
}

interface Account {
  code: string;
  name: string;
  category: string;
  normalBalance: string;
}

interface LedgerLine {
  id: number;
  voucherNumber: string;
  voucherType: string;
  date: string;
  referenceId: string;
  narration: string;
  lineDescription: string;
  debit: number;
  credit: number;
}

export default function LedgerPage() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [selectedAccountCode, setSelectedAccountCode] = useState<string>("1010"); // Default Cash in Hand
  const [sortKey, setSortKey] = useState<SortKey | null>('voucherNumber');
  const [sortDir, setSortDir] = useState<SortDir>('asc');

  const handleSort = (key: SortKey) => {
    setSortKey(prev => {
      if (prev !== key) { setSortDir('asc'); return key; }
      setSortDir(d => d === 'asc' ? 'desc' : d === 'desc' ? null : 'asc');
      return prev;
    });
  };
  const [ledgerData, setLedgerData] = useState<{
    account: Account | null;
    entries: LedgerLine[];
    totalDebit: number;
    totalCredit: number;
    closingBalance: number;
  }>({
    account: null,
    entries: [],
    totalDebit: 0,
    totalCredit: 0,
    closingBalance: 0,
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    async function loadAccounts() {
      try {
        const res = await fetch("/api/accounting/chart-of-accounts");
        if (res.ok) {
          const data = await res.json();
          setAccounts(data);
          if (data.length > 0 && !selectedAccountCode) {
            setSelectedAccountCode(data[0].code);
          }
        }
      } catch (err) {
        console.error("Failed to load accounts", err);
      }
    }
    loadAccounts();
  }, []);

  const fetchLedger = async (code: string) => {
    if (!code) return;
    try {
      setLoading(true);
      const res = await fetch(`/api/accounting/ledger?accountCode=${code}`);
      if (res.ok) {
        const data = await res.json();
        setLedgerData(data);
      }
    } catch (err) {
      console.error("Failed to fetch ledger", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedAccountCode) {
      fetchLedger(selectedAccountCode);
    }
  }, [selectedAccountCode]);

  // Compute running balances
  let running = 0;
  const isDebitNormal = ledgerData.account?.normalBalance === "DEBIT";

  const entriesWithRunningBalance = (ledgerData.entries || []).map((entry) => {
    const deb = Number(entry.debit) || 0;
    const cred = Number(entry.credit) || 0;
    if (isDebitNormal) {
      running += deb - cred;
    } else {
      running += cred - deb;
    }
    return {
      ...entry,
      runningBalance: running,
    };
  });

  const sortedEntries = [...entriesWithRunningBalance].sort((a, b) => {
    if (!sortKey || !sortDir) return 0;
    const dir = sortDir === 'asc' ? 1 : -1;
    switch (sortKey) {
      case 'date':
        return dir * (new Date(a.date).getTime() - new Date(b.date).getTime());
      case 'voucherNumber':
        return dir * a.voucherNumber.localeCompare(b.voucherNumber, undefined, { numeric: true });
      case 'voucherType':
        return dir * a.voucherType.localeCompare(b.voucherType);
      case 'narration':
        return dir * (a.lineDescription || a.narration || '').localeCompare(b.lineDescription || b.narration || '');
      case 'debit':
        return dir * ((Number(a.debit) || 0) - (Number(b.debit) || 0));
      case 'credit':
        return dir * ((Number(a.credit) || 0) - (Number(b.credit) || 0));
      case 'runningBalance':
        return dir * (a.runningBalance - b.runningBalance);
      default:
        return 0;
    }
  });

  return (
    <div className="flex-1 space-y-6 p-4 md:p-8 pt-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight flex items-center gap-2">
            <BookOpen className="h-8 w-8 text-primary" />
            General Ledger
          </h2>
          <p className="text-muted-foreground">
            Detailed ledger statement with chronologically ordered debits, credits, and running balance.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => fetchLedger(selectedAccountCode)}
            disabled={loading}
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <Button variant="outline" size="sm" onClick={() => window.print()}>
            <Printer className="h-4 w-4 mr-2" />
            Print Ledger
          </Button>
        </div>
      </div>

      {/* Account Selector */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col md:flex-row md:items-center gap-4">
            <div className="flex-1 space-y-1">
              <label className="text-xs font-semibold text-muted-foreground">Select Ledger Account Head</label>
              <Select value={selectedAccountCode} onValueChange={setSelectedAccountCode}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Choose an account..." />
                </SelectTrigger>
                <SelectContent className="max-h-80">
                  {accounts.map((acc) => (
                    <SelectItem key={acc.code} value={acc.code}>
                      <span className="font-mono font-bold text-primary mr-2">[{acc.code}]</span>
                      {acc.name} - ({acc.category})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-muted-foreground">Total Debits</p>
              <h3 className="text-2xl font-bold font-mono text-blue-600 mt-1">
                NPR {Number(ledgerData.totalDebit || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </h3>
            </div>
            <ArrowUpRight className="h-8 w-8 text-blue-500/30" />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-muted-foreground">Total Credits</p>
              <h3 className="text-2xl font-bold font-mono text-emerald-600 mt-1">
                NPR {Number(ledgerData.totalCredit || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </h3>
            </div>
            <ArrowDownRight className="h-8 w-8 text-emerald-500/30" />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-muted-foreground">Closing Balance</p>
              <h3 className="text-2xl font-bold font-mono text-primary mt-1">
                NPR {Math.abs(Number(ledgerData.closingBalance || 0)).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                <span className="text-xs ml-1 font-normal text-muted-foreground">
                  ({isDebitNormal ? (ledgerData.closingBalance >= 0 ? "Dr" : "Cr") : ledgerData.closingBalance >= 0 ? "Cr" : "Dr"})
                </span>
              </h3>
            </div>
            <Scale className="h-8 w-8 text-primary/30" />
          </CardContent>
        </Card>
      </div>

      {/* Ledger Table */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>
                {ledgerData.account ? `${ledgerData.account.name} [${ledgerData.account.code}]` : "Account Ledger"}
              </CardTitle>
              <CardDescription>
                {ledgerData.account?.category} • Normal Balance: {ledgerData.account?.normalBalance}
              </CardDescription>
            </div>
            <Badge variant="outline" className="font-mono">
              {entriesWithRunningBalance.length} Entries
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="border rounded-md overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-muted/50 text-muted-foreground uppercase text-xs">
                <tr>
                  <th className="px-4 py-3 font-semibold">
                    <button
                      type="button"
                      onClick={() => handleSort('date')}
                      className="group flex items-center gap-1 hover:text-foreground transition-colors uppercase font-semibold text-xs"
                    >
                      Date
                      <SortIcon col="date" sortKey={sortKey} sortDir={sortDir} />
                    </button>
                  </th>
                  <th className="px-4 py-3 font-semibold">
                    <button
                      type="button"
                      onClick={() => handleSort('voucherNumber')}
                      className="group flex items-center gap-1 hover:text-foreground transition-colors uppercase font-semibold text-xs"
                    >
                      Voucher #
                      <SortIcon col="voucherNumber" sortKey={sortKey} sortDir={sortDir} />
                    </button>
                  </th>
                  <th className="px-4 py-3 font-semibold">
                    <button
                      type="button"
                      onClick={() => handleSort('voucherType')}
                      className="group flex items-center gap-1 hover:text-foreground transition-colors uppercase font-semibold text-xs"
                    >
                      Type
                      <SortIcon col="voucherType" sortKey={sortKey} sortDir={sortDir} />
                    </button>
                  </th>
                  <th className="px-4 py-3 font-semibold">
                    <button
                      type="button"
                      onClick={() => handleSort('narration')}
                      className="group flex items-center gap-1 hover:text-foreground transition-colors uppercase font-semibold text-xs"
                    >
                      Particulars / Narration
                      <SortIcon col="narration" sortKey={sortKey} sortDir={sortDir} />
                    </button>
                  </th>
                  <th className="px-4 py-3 font-semibold text-right">
                    <button
                      type="button"
                      onClick={() => handleSort('debit')}
                      className="group flex items-center justify-end gap-1 ml-auto hover:text-foreground transition-colors uppercase font-semibold text-xs"
                    >
                      Debit (Rs.)
                      <SortIcon col="debit" sortKey={sortKey} sortDir={sortDir} />
                    </button>
                  </th>
                  <th className="px-4 py-3 font-semibold text-right">
                    <button
                      type="button"
                      onClick={() => handleSort('credit')}
                      className="group flex items-center justify-end gap-1 ml-auto hover:text-foreground transition-colors uppercase font-semibold text-xs"
                    >
                      Credit (Rs.)
                      <SortIcon col="credit" sortKey={sortKey} sortDir={sortDir} />
                    </button>
                  </th>
                  <th className="px-4 py-3 font-semibold text-right">
                    <button
                      type="button"
                      onClick={() => handleSort('runningBalance')}
                      className="group flex items-center justify-end gap-1 ml-auto hover:text-foreground transition-colors uppercase font-semibold text-xs"
                    >
                      Balance (Rs.)
                      <SortIcon col="runningBalance" sortKey={sortKey} sortDir={sortDir} />
                    </button>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">
                      Loading ledger transactions...
                    </td>
                  </tr>
                ) : sortedEntries.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">
                      No transactions recorded for this account.
                    </td>
                  </tr>
                ) : (
                  sortedEntries.map((entry) => (
                    <tr key={entry.id} className="hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-3 text-muted-foreground text-xs">
                        {entry.date ? format(new Date(entry.date), "dd-MMM-yyyy") : "-"}
                      </td>
                      <td className="px-4 py-3 font-mono font-bold text-primary">{entry.voucherNumber}</td>
                      <td className="px-4 py-3">
                        <Badge variant="secondary" className="text-xs">
                          {entry.voucherType}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-xs max-w-sm">
                        <div className="font-medium text-foreground">{entry.lineDescription || entry.narration}</div>
                        {entry.referenceId && (
                          <div className="text-[11px] text-muted-foreground font-mono">Ref: {entry.referenceId}</div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-medium text-blue-600">
                        {Number(entry.debit) > 0
                          ? Number(entry.debit).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
                          : "-"}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-medium text-emerald-600">
                        {Number(entry.credit) > 0
                          ? Number(entry.credit).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
                          : "-"}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-bold text-foreground">
                        {Math.abs(entry.runningBalance).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        <span className="text-[11px] ml-1 font-normal text-muted-foreground">
                          {entry.runningBalance >= 0 ? (isDebitNormal ? "Dr" : "Cr") : isDebitNormal ? "Cr" : "Dr"}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
              <tfoot className="bg-muted/40 font-bold border-t">
                <tr>
                  <td colSpan={4} className="px-4 py-3 text-right">Totals:</td>
                  <td className="px-4 py-3 text-right font-mono text-blue-600">
                    {Number(ledgerData.totalDebit || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-emerald-600">
                    {Number(ledgerData.totalCredit || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-primary">
                    {Math.abs(Number(ledgerData.closingBalance || 0)).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
