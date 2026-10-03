"use client";

import React, { useState, useEffect, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Scale,
  RefreshCw,
  Printer,
  CheckCircle2,
  AlertCircle,
  Search,
  ArrowDownRight,
  ArrowUpRight,
  FileText,
  ExternalLink,
  BookOpen,
  DollarSign,
  TrendingUp,
  TrendingDown,
  Layers,
  ChevronRight,
  Eye,
  Info,
  ArrowUpDown,
  ArrowUp,
  ArrowDown
} from "lucide-react";
import { format } from "date-fns";
import Link from "next/link";

type TBSortKey = 'code' | 'name' | 'category' | 'debit' | 'credit';
type TBSortDir = 'asc' | 'desc' | null;

function TBSortIcon({ col, sortKey, sortDir }: { col: TBSortKey; sortKey: TBSortKey | null; sortDir: TBSortDir }) {
  if (sortKey !== col) return <ArrowUpDown className="inline ml-1 h-3 w-3 text-muted-foreground/40 group-hover:text-foreground transition-colors" />;
  if (sortDir === 'asc')  return <ArrowUp   className="inline ml-1 h-3 w-3 text-primary" />;
  if (sortDir === 'desc') return <ArrowDown  className="inline ml-1 h-3 w-3 text-primary" />;
  return <ArrowUpDown className="inline ml-1 h-3 w-3 text-muted-foreground/40" />;
}

export interface TrialBalanceRow {
  code: string;
  name: string;
  category: string;
  totalDebit?: number;
  totalCredit?: number;
  debitBalance?: number;
  creditBalance?: number;
  debit?: number;
  credit?: number;
}

export interface LedgerEntry {
  id: number;
  voucherNumber: string;
  voucherType: string;
  date: string;
  referenceId?: string;
  narration: string;
  debit: number;
  credit: number;
  balance?: number;
}

export interface AccountLedgerData {
  account: {
    code: string;
    name: string;
    category: string;
    normalBalance: "DEBIT" | "CREDIT";
    description?: string;
  } | null;
  entries: LedgerEntry[];
  totalDebit: number;
  totalCredit: number;
  closingBalance: number;
}

export interface VoucherDetails {
  id: string;
  voucherNumber: string;
  voucherType: string;
  date: string;
  referenceId?: string;
  narration?: string;
  totalAmount: number;
  createdBy?: string;
  entries: Array<{
    id: number;
    accountCode: string;
    accountName: string;
    debit: number;
    credit: number;
    description?: string;
  }>;
}

export default function TrialBalancePage() {
  const [data, setData] = useState<{
    rows: TrialBalanceRow[];
    totalDebit: number;
    totalCredit: number;
    isBalanced: boolean;
    difference: number;
  }>({
    rows: [],
    totalDebit: 0,
    totalCredit: 0,
    isBalanced: true,
    difference: 0,
  });
  const [loading, setLoading] = useState(true);

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState("");
  const [hideZeroBalances, setHideZeroBalances] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");
  const [sortKey, setSortKey] = useState<TBSortKey | null>("code");
  const [sortDir, setSortDir] = useState<TBSortDir>("asc");

  const handleSort = (key: TBSortKey) => {
    setSortKey(prev => {
      if (prev !== key) { setSortDir('asc'); return key; }
      setSortDir(d => d === 'asc' ? 'desc' : d === 'desc' ? null : 'asc');
      return prev;
    });
  };

  // Ledger Drilldown Modal State
  const [selectedAccount, setSelectedAccount] = useState<TrialBalanceRow | null>(null);
  const [isLedgerOpen, setIsLedgerOpen] = useState(false);
  const [ledgerLoading, setLedgerLoading] = useState(false);
  const [ledgerData, setLedgerData] = useState<AccountLedgerData | null>(null);
  const [ledgerSearch, setLedgerSearch] = useState("");
  const [ledgerTypeFilter, setLedgerTypeFilter] = useState("ALL");

  // Nested Voucher View Modal State
  const [selectedVoucher, setSelectedVoucher] = useState<VoucherDetails | null>(null);
  const [isVoucherModalOpen, setIsVoucherModalOpen] = useState(false);
  const [voucherLoading, setVoucherLoading] = useState(false);

  const fetchTrialBalance = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/accounting/trial-balance");
      if (res.ok) {
        const json = await res.json();
        setData(json);
      }
    } catch (e) {
      console.error("Failed to load trial balance", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTrialBalance();
  }, []);

  // Fetch individual Account Ledger when modal is opened
  const handleOpenLedger = async (row: TrialBalanceRow) => {
    setSelectedAccount(row);
    setIsLedgerOpen(true);
    setLedgerLoading(true);
    setLedgerSearch("");
    setLedgerTypeFilter("ALL");

    try {
      const res = await fetch(`/api/accounting/ledger?accountCode=${row.code}`);
      if (res.ok) {
        const json = await res.json();
        setLedgerData(json);
      } else {
        setLedgerData(null);
      }
    } catch (err) {
      console.error("Failed to load account ledger", err);
      setLedgerData(null);
    } finally {
      setLedgerLoading(false);
    }
  };

  // Inspect full voucher details from ledger
  const handleInspectVoucher = async (voucherNumber: string) => {
    setVoucherLoading(true);
    setIsVoucherModalOpen(true);
    try {
      const res = await fetch("/api/accounting/vouchers");
      if (res.ok) {
        const allVouchers: VoucherDetails[] = await res.json();
        const found = allVouchers.find((v) => v.voucherNumber === voucherNumber);
        if (found) {
          setSelectedVoucher(found);
        } else {
          setSelectedVoucher(null);
        }
      }
    } catch (err) {
      console.error("Failed to fetch voucher details", err);
      setSelectedVoucher(null);
    } finally {
      setVoucherLoading(false);
    }
  };

  const getVoucherTypeBadge = (type: string) => {
    switch (type) {
      case "PURCHASE":
        return <Badge className="bg-blue-600 hover:bg-blue-700 text-white font-mono text-[10px]">PURCHASE</Badge>;
      case "PURCHASE_RETURN":
        return <Badge className="bg-amber-600 hover:bg-amber-700 text-white font-mono text-[10px]">PURCHASE RETURN</Badge>;
      case "SALES":
        return <Badge className="bg-emerald-600 hover:bg-emerald-700 text-white font-mono text-[10px]">SALES</Badge>;
      case "SALES_RETURN":
        return <Badge className="bg-purple-600 hover:bg-purple-700 text-white font-mono text-[10px]">SALES RETURN</Badge>;
      case "PAYMENT":
        return <Badge className="bg-orange-600 hover:bg-orange-700 text-white font-mono text-[10px]">PAYMENT</Badge>;
      case "RECEIPT":
        return <Badge className="bg-teal-600 hover:bg-teal-700 text-white font-mono text-[10px]">RECEIPT</Badge>;
      default:
        return <Badge variant="secondary" className="font-mono text-[10px]">{type}</Badge>;
    }
  };

  const getCategoryBadge = (category: string) => {
    switch (category) {
      case "ASSET":
        return <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800 text-[11px]">ASSET</Badge>;
      case "LIABILITY":
        return <Badge variant="outline" className="bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800 text-[11px]">LIABILITY</Badge>;
      case "EQUITY":
        return <Badge variant="outline" className="bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/40 dark:text-purple-300 dark:border-purple-800 text-[11px]">EQUITY</Badge>;
      case "REVENUE":
        return <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800 text-[11px]">REVENUE</Badge>;
      case "EXPENSE":
        return <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800 text-[11px]">EXPENSE</Badge>;
      default:
        return <Badge variant="outline" className="text-[11px]">{category}</Badge>;
    }
  };

  // Filter trial balance rows
  const filteredRows = useMemo(() => {
    return (data.rows || []).filter((row) => {
      const dr = Number(row.debitBalance ?? row.debit ?? 0);
      const cr = Number(row.creditBalance ?? row.credit ?? 0);
      const hasBalance = dr > 0 || cr > 0;

      if (hideZeroBalances && !hasBalance) return false;

      if (selectedCategory !== "ALL" && row.category !== selectedCategory) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesCode = row.code.toLowerCase().includes(q);
        const matchesName = row.name.toLowerCase().includes(q);
        const matchesCategory = row.category.toLowerCase().includes(q);
        return matchesCode || matchesName || matchesCategory;
      }

      return true;
    });
  }, [data.rows, hideZeroBalances, selectedCategory, searchQuery]);

  const sortedRows = useMemo(() => {
    return [...filteredRows].sort((a, b) => {
      if (!sortKey || !sortDir) return 0;
      const dir = sortDir === "asc" ? 1 : -1;
      switch (sortKey) {
        case "code":
          return dir * a.code.localeCompare(b.code, undefined, { numeric: true });
        case "name":
          return dir * a.name.localeCompare(b.name);
        case "category":
          return dir * a.category.localeCompare(b.category);
        case "debit": {
          const aDr = Number(a.debitBalance ?? a.debit ?? 0);
          const bDr = Number(b.debitBalance ?? b.debit ?? 0);
          return dir * (aDr - bDr);
        }
        case "credit": {
          const aCr = Number(a.creditBalance ?? a.credit ?? 0);
          const bCr = Number(b.creditBalance ?? b.credit ?? 0);
          return dir * (aCr - bCr);
        }
        default:
          return 0;
      }
    });
  }, [filteredRows, sortKey, sortDir]);

  // Filter ledger entries within modal
  const filteredLedgerEntries = useMemo(() => {
    if (!ledgerData || !ledgerData.entries) return [];

    return ledgerData.entries.filter((entry) => {
      const matchesType = ledgerTypeFilter === "ALL" || entry.voucherType === ledgerTypeFilter;
      if (!matchesType) return false;

      if (ledgerSearch.trim()) {
        const q = ledgerSearch.toLowerCase();
        const matchesNum = entry.voucherNumber.toLowerCase().includes(q);
        const matchesNarration = (entry.narration || "").toLowerCase().includes(q);
        const matchesRef = (entry.referenceId || "").toLowerCase().includes(q);
        return matchesNum || matchesNarration || matchesRef;
      }

      return true;
    });
  }, [ledgerData, ledgerSearch, ledgerTypeFilter]);

  // Compute category totals for top metric cards
  const categoryTotals = useMemo(() => {
    const totals: Record<string, { debit: number; credit: number; net: number }> = {
      ASSET: { debit: 0, credit: 0, net: 0 },
      LIABILITY: { debit: 0, credit: 0, net: 0 },
      EQUITY: { debit: 0, credit: 0, net: 0 },
      REVENUE: { debit: 0, credit: 0, net: 0 },
      EXPENSE: { debit: 0, credit: 0, net: 0 },
    };

    (data.rows || []).forEach((r) => {
      const dr = Number(r.debitBalance ?? r.debit ?? 0);
      const cr = Number(r.creditBalance ?? r.credit ?? 0);
      if (totals[r.category]) {
        totals[r.category].debit += dr;
        totals[r.category].credit += cr;
        totals[r.category].net += (dr - cr);
      }
    });

    return totals;
  }, [data.rows]);

  return (
    <div className="flex-1 space-y-6 p-4 md:p-8 pt-6">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight flex items-center gap-2.5">
            <Scale className="h-8 w-8 text-primary" />
            Trial Balance
          </h2>
          <p className="text-muted-foreground mt-1">
            Summary statement of all debit and credit balances ensuring mathematical accuracy of the general ledger.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={fetchTrialBalance} disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <Button variant="outline" size="sm" onClick={() => window.print()}>
            <Printer className="h-4 w-4 mr-2" />
            Print Report
          </Button>
        </div>
      </div>

      {/* Balance Verification Banner */}
      <Card className={data.isBalanced ? "border-emerald-500/30 bg-emerald-500/5 shadow-sm" : "border-rose-500/30 bg-rose-500/5 shadow-sm"}>
        <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-full ${data.isBalanced ? "bg-emerald-500/10 text-emerald-600" : "bg-rose-500/10 text-rose-600"}`}>
              {data.isBalanced ? <CheckCircle2 className="h-6 w-6" /> : <AlertCircle className="h-6 w-6" />}
            </div>
            <div>
              <h4 className="font-semibold text-sm">
                {data.isBalanced ? "Books are Perfectly Balanced" : "Trial Balance Discrepancy Detected!"}
              </h4>
              <p className="text-xs text-muted-foreground">
                {data.isBalanced
                  ? "Total debits exactly equal total credits across all general ledger accounts."
                  : `Discrepancy of NPR ${data.difference?.toFixed(2)} between total debits and credits.`}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right">
              <span className="text-xs text-muted-foreground">Balanced Sum</span>
              <p className="font-mono font-bold text-sm text-foreground">
                NPR {Number(data.totalDebit || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </p>
            </div>
            <Badge variant={data.isBalanced ? "default" : "destructive"} className="text-xs font-mono uppercase px-3 py-1">
              {data.isBalanced ? "BALANCED" : "DISCREPANCY"}
            </Badge>
          </div>
        </CardContent>
      </Card>

      {/* Accounting Category Quick Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <Card className="cursor-pointer hover:border-blue-400 transition-all shadow-xs" onClick={() => setSelectedCategory(selectedCategory === "ASSET" ? "ALL" : "ASSET")}>
          <CardContent className="p-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-muted-foreground uppercase">Assets</span>
              <Badge variant="outline" className="text-[10px] bg-blue-50 text-blue-700">Dr</Badge>
            </div>
            <p className="font-mono font-bold text-base text-blue-600 mt-1">
              NPR {categoryTotals.ASSET.debit.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </p>
          </CardContent>
        </Card>

        <Card className="cursor-pointer hover:border-rose-400 transition-all shadow-xs" onClick={() => setSelectedCategory(selectedCategory === "LIABILITY" ? "ALL" : "LIABILITY")}>
          <CardContent className="p-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-muted-foreground uppercase">Liabilities</span>
              <Badge variant="outline" className="text-[10px] bg-rose-50 text-rose-700">Cr</Badge>
            </div>
            <p className="font-mono font-bold text-base text-rose-600 mt-1">
              NPR {categoryTotals.LIABILITY.credit.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </p>
          </CardContent>
        </Card>

        <Card className="cursor-pointer hover:border-purple-400 transition-all shadow-xs" onClick={() => setSelectedCategory(selectedCategory === "EQUITY" ? "ALL" : "EQUITY")}>
          <CardContent className="p-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-muted-foreground uppercase">Equity</span>
              <Badge variant="outline" className="text-[10px] bg-purple-50 text-purple-700">Cr</Badge>
            </div>
            <p className="font-mono font-bold text-base text-purple-600 mt-1">
              NPR {categoryTotals.EQUITY.credit.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </p>
          </CardContent>
        </Card>

        <Card className="cursor-pointer hover:border-emerald-400 transition-all shadow-xs" onClick={() => setSelectedCategory(selectedCategory === "REVENUE" ? "ALL" : "REVENUE")}>
          <CardContent className="p-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-muted-foreground uppercase">Revenue</span>
              <Badge variant="outline" className="text-[10px] bg-emerald-50 text-emerald-700">Cr</Badge>
            </div>
            <p className="font-mono font-bold text-base text-emerald-600 mt-1">
              NPR {categoryTotals.REVENUE.credit.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </p>
          </CardContent>
        </Card>

        <Card className="cursor-pointer hover:border-amber-400 transition-all shadow-xs" onClick={() => setSelectedCategory(selectedCategory === "EXPENSE" ? "ALL" : "EXPENSE")}>
          <CardContent className="p-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-muted-foreground uppercase">Expenses</span>
              <Badge variant="outline" className="text-[10px] bg-amber-50 text-amber-700">Dr</Badge>
            </div>
            <p className="font-mono font-bold text-base text-amber-600 mt-1">
              NPR {categoryTotals.EXPENSE.debit.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Main Trial Balance Card with Interactive Filters */}
      <Card className="shadow-sm">
        <CardHeader className="pb-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <CardTitle className="text-xl flex items-center gap-2">
                Trial Balance Report
                <Badge variant="secondary" className="font-normal text-xs">
                  {filteredRows.length} Accounts
                </Badge>
              </CardTitle>
              <CardDescription className="flex items-center gap-1.5 mt-1">
                <span>As of {format(new Date(), "dd MMMM yyyy")}</span>
                <span>•</span>
                <span className="text-primary font-medium flex items-center gap-1">
                  <Info className="h-3.5 w-3.5" />
                  Click any account row, code, or description to drill down into its General Ledger
                </span>
              </CardDescription>
            </div>

            {/* Controls: Search, Category Filter, and Zero-Balance Switch */}
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative w-48 sm:w-60">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search code or title..."
                  className="pl-8 text-xs h-9"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>

              <div className="flex items-center space-x-2 bg-muted/40 px-3 py-1.5 rounded-md border text-xs">
                <Switch
                  id="hide-zero"
                  checked={hideZeroBalances}
                  onCheckedChange={setHideZeroBalances}
                />
                <Label htmlFor="hide-zero" className="text-xs cursor-pointer select-none">
                  Hide Zero Balances
                </Label>
              </div>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          <div className="border rounded-lg overflow-x-auto shadow-xs">
            <table className="w-full text-sm text-left">
              <thead className="bg-muted/70 text-muted-foreground uppercase text-xs border-b">
                <tr>
                  <th className="px-4 py-3.5 font-semibold w-24">
                    <button
                      type="button"
                      onClick={() => handleSort('code')}
                      className="group flex items-center gap-1 hover:text-foreground transition-colors uppercase font-semibold text-xs"
                    >
                      Code
                      <TBSortIcon col="code" sortKey={sortKey} sortDir={sortDir} />
                    </button>
                  </th>
                  <th className="px-4 py-3.5 font-semibold">
                    <button
                      type="button"
                      onClick={() => handleSort('name')}
                      className="group flex items-center gap-1 hover:text-foreground transition-colors uppercase font-semibold text-xs"
                    >
                      Account Title
                      <TBSortIcon col="name" sortKey={sortKey} sortDir={sortDir} />
                    </button>
                  </th>
                  <th className="px-4 py-3.5 font-semibold w-32">
                    <button
                      type="button"
                      onClick={() => handleSort('category')}
                      className="group flex items-center gap-1 hover:text-foreground transition-colors uppercase font-semibold text-xs"
                    >
                      Category
                      <TBSortIcon col="category" sortKey={sortKey} sortDir={sortDir} />
                    </button>
                  </th>
                  <th className="px-4 py-3.5 font-semibold text-right w-44">
                    <button
                      type="button"
                      onClick={() => handleSort('debit')}
                      className="group flex items-center justify-end gap-1 ml-auto hover:text-foreground transition-colors uppercase font-semibold text-xs"
                    >
                      Debit Balance (Rs.)
                      <TBSortIcon col="debit" sortKey={sortKey} sortDir={sortDir} />
                    </button>
                  </th>
                  <th className="px-4 py-3.5 font-semibold text-right w-44">
                    <button
                      type="button"
                      onClick={() => handleSort('credit')}
                      className="group flex items-center justify-end gap-1 ml-auto hover:text-foreground transition-colors uppercase font-semibold text-xs"
                    >
                      Credit Balance (Rs.)
                      <TBSortIcon col="credit" sortKey={sortKey} sortDir={sortDir} />
                    </button>
                  </th>
                  <th className="px-4 py-3.5 font-semibold text-center w-28">Ledger Drilldown</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-12 text-center text-muted-foreground">
                      <RefreshCw className="h-6 w-6 animate-spin mx-auto mb-2 text-primary" />
                      Loading trial balance general ledger accounts...
                    </td>
                  </tr>
                ) : sortedRows.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-12 text-center text-muted-foreground">
                      <p className="font-medium">No accounts match the current filter criteria.</p>
                      <Button
                        variant="link"
                        size="sm"
                        onClick={() => {
                          setSearchQuery("");
                          setHideZeroBalances(false);
                          setSelectedCategory("ALL");
                        }}
                      >
                        Reset filters
                      </Button>
                    </td>
                  </tr>
                ) : (
                  sortedRows.map((row) => {
                    const dr = Number(row.debitBalance ?? row.debit ?? 0);
                    const cr = Number(row.creditBalance ?? row.credit ?? 0);
                    const hasTransactions = dr > 0 || cr > 0;

                    return (
                      <tr
                        key={row.code}
                        onClick={() => handleOpenLedger(row)}
                        className={`group cursor-pointer transition-colors ${
                          hasTransactions
                            ? "hover:bg-primary/5 hover:border-l-4 hover:border-l-primary"
                            : "hover:bg-muted/30 text-muted-foreground/80 hover:text-foreground"
                        }`}
                        title="Click to view detailed General Ledger and vouchers"
                      >
                        {/* Account Code */}
                        <td className="px-4 py-3.5 font-mono font-bold text-primary group-hover:underline flex items-center gap-1.5">
                          <span>{row.code}</span>
                        </td>

                        {/* Account Name */}
                        <td className="px-4 py-3.5 font-medium text-foreground">
                          <div className="flex items-center gap-2">
                            <span>{row.name}</span>
                            {hasTransactions && (
                              <span className="inline-flex items-center text-[10px] text-primary/70 bg-primary/10 px-1.5 py-0.5 rounded opacity-0 group-hover:opacity-100 transition-opacity">
                                View Entries
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Category */}
                        <td className="px-4 py-3.5">
                          {getCategoryBadge(row.category)}
                        </td>

                        {/* Debit Balance */}
                        <td className="px-4 py-3.5 text-right font-mono font-semibold text-blue-600 dark:text-blue-400">
                          {dr > 0 ? (
                            <span className="inline-flex items-center gap-1">
                              <ArrowDownRight className="h-3.5 w-3.5 text-blue-500 opacity-60" />
                              {dr.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </span>
                          ) : (
                            <span className="text-muted-foreground/50">-</span>
                          )}
                        </td>

                        {/* Credit Balance */}
                        <td className="px-4 py-3.5 text-right font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                          {cr > 0 ? (
                            <span className="inline-flex items-center gap-1">
                              <ArrowUpRight className="h-3.5 w-3.5 text-emerald-500 opacity-60" />
                              {cr.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </span>
                          ) : (
                            <span className="text-muted-foreground/50">-</span>
                          )}
                        </td>

                        {/* Action Drilldown Button */}
                        <td className="px-4 py-3.5 text-center">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 px-2 text-xs text-muted-foreground group-hover:text-primary group-hover:bg-primary/10 transition-colors"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleOpenLedger(row);
                            }}
                          >
                            <BookOpen className="h-3.5 w-3.5 mr-1" />
                            Ledger
                            <ChevronRight className="h-3.5 w-3.5 ml-0.5 opacity-60" />
                          </Button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>

              {/* Grand Total Footer */}
              <tfoot className="bg-muted/80 font-bold border-t-2 text-sm">
                <tr>
                  <td colSpan={3} className="px-4 py-3.5 text-right uppercase tracking-wider text-xs font-semibold text-muted-foreground">
                    Grand Total Balance:
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono text-blue-600 dark:text-blue-400 font-bold text-base">
                    NPR {Number(data.totalDebit || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono text-emerald-600 dark:text-emerald-400 font-bold text-base">
                    NPR {Number(data.totalCredit || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </td>
                  <td className="px-4 py-3.5 text-center">
                    <Badge variant={data.isBalanced ? "default" : "destructive"} className="text-[10px] font-mono uppercase">
                      {data.isBalanced ? "MATCHED" : "DIFF"}
                    </Badge>
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* ========================================================================= */}
      {/* 1. GENERAL LEDGER DRILLDOWN MODAL                                         */}
      {/* ========================================================================= */}
      <Dialog open={isLedgerOpen} onOpenChange={setIsLedgerOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          {selectedAccount && (
            <div className="space-y-5">
              {/* Modal Header */}
              <DialogHeader>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-lg text-primary px-2 py-0.5 bg-primary/10 rounded">
                        {selectedAccount.code}
                      </span>
                      <DialogTitle className="text-xl font-bold">
                        {selectedAccount.name}
                      </DialogTitle>
                    </div>
                    <DialogDescription asChild>
                      <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                        <span>Category:</span>
                        {getCategoryBadge(selectedAccount.category)}
                        <span>•</span>
                        <span>
                          Normal Balance:{" "}
                          <strong className="text-foreground">
                            {ledgerData?.account?.normalBalance || (["ASSET", "EXPENSE"].includes(selectedAccount.category) ? "DEBIT" : "CREDIT")}
                          </strong>
                        </span>
                      </div>
                    </DialogDescription>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button variant="outline" size="sm" onClick={() => window.print()}>
                      <Printer className="h-3.5 w-3.5 mr-1.5" />
                      Print
                    </Button>
                    <Button variant="secondary" size="sm" asChild>
                      <Link href={`/accounts/ledger`} target="_blank">
                        <ExternalLink className="h-3.5 w-3.5 mr-1.5" />
                        Open Full Ledger
                      </Link>
                    </Button>
                  </div>
                </div>
              </DialogHeader>

              {/* Account Quick Metrics inside modal */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <Card className="bg-muted/30 shadow-none border">
                  <CardContent className="p-3">
                    <span className="text-[11px] font-semibold text-muted-foreground uppercase flex items-center justify-between">
                      Total Inward (Dr)
                      <ArrowDownRight className="h-3.5 w-3.5 text-blue-600" />
                    </span>
                    <p className="font-mono font-bold text-base text-blue-600 mt-1">
                      NPR {Number(ledgerData?.totalDebit || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </p>
                  </CardContent>
                </Card>

                <Card className="bg-muted/30 shadow-none border">
                  <CardContent className="p-3">
                    <span className="text-[11px] font-semibold text-muted-foreground uppercase flex items-center justify-between">
                      Total Outward (Cr)
                      <ArrowUpRight className="h-3.5 w-3.5 text-emerald-600" />
                    </span>
                    <p className="font-mono font-bold text-base text-emerald-600 mt-1">
                      NPR {Number(ledgerData?.totalCredit || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </p>
                  </CardContent>
                </Card>

                <Card className="bg-muted/30 shadow-none border">
                  <CardContent className="p-3">
                    <span className="text-[11px] font-semibold text-muted-foreground uppercase flex items-center justify-between">
                      Closing Balance
                      <Scale className="h-3.5 w-3.5 text-primary" />
                    </span>
                    <p className="font-mono font-bold text-base text-primary mt-1">
                      NPR {Number(ledgerData?.closingBalance || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </p>
                  </CardContent>
                </Card>

                <Card className="bg-muted/30 shadow-none border">
                  <CardContent className="p-3">
                    <span className="text-[11px] font-semibold text-muted-foreground uppercase flex items-center justify-between">
                      Transactions
                      <FileText className="h-3.5 w-3.5 text-muted-foreground" />
                    </span>
                    <p className="font-mono font-bold text-base text-foreground mt-1">
                      {ledgerData?.entries?.length || 0} Entries
                    </p>
                  </CardContent>
                </Card>
              </div>

              {/* Search and Filters inside Ledger Modal */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-1">
                <div className="relative w-full sm:w-72">
                  <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
                  <Input
                    placeholder="Search narration, ref, voucher..."
                    className="pl-8 text-xs h-8"
                    value={ledgerSearch}
                    onChange={(e) => setLedgerSearch(e.target.value)}
                  />
                </div>

                {/* Filter by Voucher Type */}
                <div className="flex items-center gap-1 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
                  {["ALL", "PURCHASE", "PURCHASE_RETURN", "SALES"].map((type) => (
                    <Button
                      key={type}
                      variant={ledgerTypeFilter === type ? "default" : "outline"}
                      size="sm"
                      className="h-7 text-[11px] px-2.5"
                      onClick={() => setLedgerTypeFilter(type)}
                    >
                      {type.replace("_", " ")}
                    </Button>
                  ))}
                </div>
              </div>

              {/* Detailed Transactions Table */}
              <div className="border rounded-md overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-muted/60 text-muted-foreground uppercase text-[11px] border-b">
                    <tr>
                      <th className="px-3 py-2.5 font-semibold w-24">Date</th>
                      <th className="px-3 py-2.5 font-semibold w-36">Voucher Number</th>
                      <th className="px-3 py-2.5 font-semibold w-28">Type</th>
                      <th className="px-3 py-2.5 font-semibold">Narration / Memo</th>
                      <th className="px-3 py-2.5 font-semibold text-right w-28">Debit (Rs.)</th>
                      <th className="px-3 py-2.5 font-semibold text-right w-28">Credit (Rs.)</th>
                      <th className="px-3 py-2.5 font-semibold text-right w-32">Balance (Rs.)</th>
                      <th className="px-3 py-2.5 font-semibold text-center w-16">View</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {ledgerLoading ? (
                      <tr>
                        <td colSpan={8} className="px-4 py-8 text-center text-muted-foreground">
                          <RefreshCw className="h-5 w-5 animate-spin mx-auto mb-2 text-primary" />
                          Loading ledger transactions...
                        </td>
                      </tr>
                    ) : filteredLedgerEntries.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="px-4 py-8 text-center text-muted-foreground">
                          <BookOpen className="h-8 w-8 mx-auto mb-2 text-muted-foreground/40" />
                          <p className="font-semibold text-foreground text-sm">No transaction entries found</p>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            This account has zero journal movements matching the current filter.
                          </p>
                        </td>
                      </tr>
                    ) : (
                      filteredLedgerEntries.map((entry, idx) => (
                        <tr key={idx} className="hover:bg-muted/25 transition-colors">
                          <td className="px-3 py-2.5 font-mono text-muted-foreground whitespace-nowrap">
                            {entry.date ? format(new Date(entry.date), "yyyy-MM-dd") : "-"}
                          </td>
                          <td className="px-3 py-2.5 font-mono font-bold text-primary">
                            <button
                              type="button"
                              onClick={() => handleInspectVoucher(entry.voucherNumber)}
                              className="hover:underline flex items-center gap-1 text-primary cursor-pointer text-left"
                              title="Click to view full voucher journal entries"
                            >
                              <FileText className="h-3 w-3 opacity-70" />
                              {entry.voucherNumber}
                            </button>
                          </td>
                          <td className="px-3 py-2.5">
                            {getVoucherTypeBadge(entry.voucherType)}
                          </td>
                          <td className="px-3 py-2.5 text-foreground max-w-xs truncate" title={entry.narration}>
                            {entry.narration || "-"}
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono font-medium text-blue-600">
                            {Number(entry.debit) > 0 ? Number(entry.debit).toLocaleString(undefined, { minimumFractionDigits: 2 }) : "-"}
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono font-medium text-emerald-600">
                            {Number(entry.credit) > 0 ? Number(entry.credit).toLocaleString(undefined, { minimumFractionDigits: 2 }) : "-"}
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono font-bold text-foreground">
                            NPR {Number(entry.balance || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </td>
                          <td className="px-3 py-2.5 text-center">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-6 w-6 p-0 text-muted-foreground hover:text-primary"
                              onClick={() => handleInspectVoucher(entry.voucherNumber)}
                              title="View Voucher"
                            >
                              <Eye className="h-3.5 w-3.5" />
                            </Button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                  {filteredLedgerEntries.length > 0 && (
                    <tfoot className="bg-muted/50 font-bold border-t text-xs">
                      <tr>
                        <td colSpan={4} className="px-3 py-2.5 text-right uppercase tracking-wider text-[10px]">
                          Period Movement Totals:
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono text-blue-600 font-bold">
                          NPR {Number(ledgerData?.totalDebit || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono text-emerald-600 font-bold">
                          NPR {Number(ledgerData?.totalCredit || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono text-primary font-bold">
                          NPR {Number(ledgerData?.closingBalance || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td></td>
                      </tr>
                    </tfoot>
                  )}
                </table>
              </div>

              <DialogFooter className="pt-2 border-t">
                <Button variant="outline" size="sm" onClick={() => setIsLedgerOpen(false)}>
                  Close
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* ========================================================================= */}
      {/* 2. NESTED VOUCHER INSPECTION MODAL (Journal Voucher Double-Entry View)     */}
      {/* ========================================================================= */}
      <Dialog open={isVoucherModalOpen} onOpenChange={setIsVoucherModalOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-lg">
              <FileText className="h-5 w-5 text-primary" />
              Journal Voucher Details
            </DialogTitle>
            <DialogDescription className="text-xs">
              Complete accounting audit trail with all debit and credit legs.
            </DialogDescription>
          </DialogHeader>

          {voucherLoading ? (
            <div className="py-8 text-center text-muted-foreground">
              <RefreshCw className="h-5 w-5 animate-spin mx-auto mb-2 text-primary" />
              Loading voucher entries...
            </div>
          ) : selectedVoucher ? (
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-muted/30 p-3 rounded-lg border">
                <div>
                  <span className="text-muted-foreground block">Voucher No</span>
                  <span className="font-mono font-bold text-sm text-primary">{selectedVoucher.voucherNumber}</span>
                </div>
                <div>
                  <span className="text-muted-foreground block">Voucher Type</span>
                  <div className="mt-0.5">{getVoucherTypeBadge(selectedVoucher.voucherType)}</div>
                </div>
                <div>
                  <span className="text-muted-foreground block">Date</span>
                  <span className="font-mono font-medium">
                    {selectedVoucher.date ? format(new Date(selectedVoucher.date), "yyyy-MM-dd") : "-"}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground block">Total Amount</span>
                  <span className="font-mono font-bold text-foreground">
                    NPR {Number(selectedVoucher.totalAmount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </span>
                </div>
              </div>

              {selectedVoucher.narration && (
                <div className="p-2.5 bg-muted/20 border rounded text-xs text-muted-foreground">
                  <strong className="text-foreground">Narration: </strong>
                  {selectedVoucher.narration}
                </div>
              )}

              <div className="border rounded-md overflow-hidden">
                <table className="w-full text-xs text-left">
                  <thead className="bg-muted/70 uppercase text-[10px]">
                    <tr>
                      <th className="px-3 py-2 font-semibold">Account Code</th>
                      <th className="px-3 py-2 font-semibold">Account Title</th>
                      <th className="px-3 py-2 font-semibold">Line Description</th>
                      <th className="px-3 py-2 font-semibold text-right">Debit (Rs.)</th>
                      <th className="px-3 py-2 font-semibold text-right">Credit (Rs.)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {selectedVoucher.entries && selectedVoucher.entries.length > 0 ? (
                      selectedVoucher.entries.map((entry, idx) => (
                        <tr key={idx} className="hover:bg-muted/20">
                          <td className="px-3 py-2 font-mono font-bold text-primary">{entry.accountCode}</td>
                          <td className="px-3 py-2 font-medium">{entry.accountName}</td>
                          <td className="px-3 py-2 text-muted-foreground">{entry.description || "-"}</td>
                          <td className="px-3 py-2 text-right font-mono font-semibold text-blue-600">
                            {Number(entry.debit) > 0 ? Number(entry.debit).toLocaleString(undefined, { minimumFractionDigits: 2 }) : "-"}
                          </td>
                          <td className="px-3 py-2 text-right font-mono font-semibold text-emerald-600">
                            {Number(entry.credit) > 0 ? Number(entry.credit).toLocaleString(undefined, { minimumFractionDigits: 2 }) : "-"}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={5} className="px-3 py-4 text-center text-muted-foreground">
                          No journal legs found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                  <tfoot className="bg-muted/50 font-bold border-t">
                    <tr>
                      <td colSpan={3} className="px-3 py-2 text-right">Voucher Balanced Total:</td>
                      <td className="px-3 py-2 text-right font-mono text-blue-600">
                        NPR {selectedVoucher.entries.reduce((s, e) => s + Number(e.debit || 0), 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>
                      <td className="px-3 py-2 text-right font-mono text-emerald-600">
                        NPR {selectedVoucher.entries.reduce((s, e) => s + Number(e.credit || 0), 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          ) : (
            <div className="py-6 text-center text-muted-foreground">Voucher details not found.</div>
          )}

          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setIsVoucherModalOpen(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
