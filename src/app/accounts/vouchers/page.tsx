"use client";

import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle 
} from "@/components/ui/dialog";
import { 
  FileText, 
  Search, 
  Plus, 
  RefreshCw, 
  Eye, 
  Printer, 
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Filter
} from "lucide-react";
import Link from "next/link";
import { format } from "date-fns";

type SortKey = 'voucherNumber' | 'voucherType' | 'date' | 'referenceId' | 'narration' | 'totalAmount';
type SortDir = 'asc' | 'desc' | null;

function SortIcon({ col, sortKey, sortDir }: { col: SortKey; sortKey: SortKey | null; sortDir: SortDir }) {
  if (sortKey !== col) return <ArrowUpDown className="inline ml-1 h-3 w-3 text-muted-foreground/40 group-hover:text-foreground transition-colors" />;
  if (sortDir === 'asc')  return <ArrowUp   className="inline ml-1 h-3 w-3 text-primary" />;
  if (sortDir === 'desc') return <ArrowDown  className="inline ml-1 h-3 w-3 text-primary" />;
  return <ArrowUpDown className="inline ml-1 h-3 w-3 text-muted-foreground/40" />;
}

interface JournalEntry {
  id?: number;
  voucherId?: string;
  accountCode: string;
  accountName: string;
  debit: number;
  credit: number;
  description?: string;
}

interface JournalVoucher {
  id: string;
  voucherNumber: string;
  voucherType: string;
  date: string;
  referenceId?: string;
  narration?: string;
  totalAmount: number;
  createdBy?: string;
  entries?: JournalEntry[];
}

export default function VoucherListingPage() {
  const [vouchers, setVouchers] = useState<JournalVoucher[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState("ALL");
  const [selectedVoucher, setSelectedVoucher] = useState<JournalVoucher | null>(null);
  const [sortKey, setSortKey] = useState<SortKey | null>('voucherNumber');
  const [sortDir, setSortDir] = useState<SortDir>('asc');

  const handleSort = (key: SortKey) => {
    setSortKey(prev => {
      if (prev !== key) { setSortDir('asc'); return key; }
      setSortDir(d => d === 'asc' ? 'desc' : d === 'desc' ? null : 'asc');
      return prev;
    });
  };

  const fetchVouchers = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/accounting/vouchers");
      if (res.ok) {
        const data = await res.json();
        setVouchers(data);
      }
    } catch (e) {
      console.error("Failed to load vouchers", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVouchers();
  }, []);

  const getVoucherTypeBadge = (type: string) => {
    switch (type) {
      case "PURCHASE":
        return <Badge className="bg-blue-600 hover:bg-blue-700 text-white">PURCHASE</Badge>;
      case "PURCHASE_RETURN":
        return <Badge className="bg-amber-600 hover:bg-amber-700 text-white">PURCHASE RETURN</Badge>;
      case "SALES":
        return <Badge className="bg-emerald-600 hover:bg-emerald-700 text-white">SALES</Badge>;
      case "SALES_RETURN":
        return <Badge className="bg-purple-600 hover:bg-purple-700 text-white">SALES RETURN</Badge>;
      case "PAYMENT":
        return <Badge className="bg-orange-600 hover:bg-orange-700 text-white">PAYMENT</Badge>;
      case "RECEIPT":
        return <Badge className="bg-teal-600 hover:bg-teal-700 text-white">RECEIPT</Badge>;
      default:
        return <Badge variant="secondary">{type}</Badge>;
    }
  };

  const filteredVouchers = vouchers
    .filter((v) => {
      const matchesSearch =
        v.voucherNumber.toLowerCase().includes(search.toLowerCase()) ||
        (v.referenceId && v.referenceId.toLowerCase().includes(search.toLowerCase())) ||
        (v.narration && v.narration.toLowerCase().includes(search.toLowerCase()));
      const matchesTab = activeTab === "ALL" || v.voucherType === activeTab;
      return matchesSearch && matchesTab;
    })
    .sort((a, b) => {
      if (!sortKey || !sortDir) return 0;
      const dir = sortDir === 'asc' ? 1 : -1;
      switch (sortKey) {
        case 'voucherNumber':
          return dir * a.voucherNumber.localeCompare(b.voucherNumber, undefined, { numeric: true });
        case 'voucherType':
          return dir * a.voucherType.localeCompare(b.voucherType);
        case 'date':
          return dir * (new Date(a.date).getTime() - new Date(b.date).getTime());
        case 'referenceId':
          return dir * (a.referenceId || '').localeCompare(b.referenceId || '');
        case 'narration':
          return dir * (a.narration || '').localeCompare(b.narration || '');
        case 'totalAmount':
          return dir * ((Number(a.totalAmount) || 0) - (Number(b.totalAmount) || 0));
        default:
          return 0;
      }
    });

  return (
    <div className="flex-1 space-y-6 p-4 md:p-8 pt-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight flex items-center gap-2">
            <FileText className="h-8 w-8 text-primary" />
            Voucher Listing
          </h2>
          <p className="text-muted-foreground">
            Audit log of all double-entry purchase, sales, and general journal vouchers.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={fetchVouchers} disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <Link href="/accounts/voucher-entry">
            <Button size="sm">
              <Plus className="h-4 w-4 mr-2" />
              New Voucher
            </Button>
          </Link>
        </div>
      </div>

      {/* Tabs and search bar */}
      <Card>
        <CardContent className="p-4 space-y-4">
          <div className="flex flex-wrap gap-2 border-b pb-3">
            {[
              { id: "ALL", label: "All Vouchers" },
              { id: "PURCHASE", label: "Purchase Vouchers" },
              { id: "PURCHASE_RETURN", label: "Purchase Returns" },
              { id: "SALES", label: "Sales Vouchers" },
              { id: "SALES_RETURN", label: "Sales Returns" },
              { id: "JOURNAL", label: "Manual Journals" },
            ].map((tab) => (
              <Button
                key={tab.id}
                variant={activeTab === tab.id ? "default" : "outline"}
                size="sm"
                onClick={() => setActiveTab(tab.id)}
                className="text-xs"
              >
                {tab.label}
              </Button>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by voucher number, invoice reference, or narration..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Vouchers List */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle>Journal Vouchers</CardTitle>
          <CardDescription>
            Showing {filteredVouchers.length} vouchers recorded in the ledger
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="border rounded-md overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-muted/50 text-muted-foreground uppercase text-xs">
                <tr>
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
                      onClick={() => handleSort('referenceId')}
                      className="group flex items-center gap-1 hover:text-foreground transition-colors uppercase font-semibold text-xs"
                    >
                      Reference
                      <SortIcon col="referenceId" sortKey={sortKey} sortDir={sortDir} />
                    </button>
                  </th>
                  <th className="px-4 py-3 font-semibold">
                    <button
                      type="button"
                      onClick={() => handleSort('narration')}
                      className="group flex items-center gap-1 hover:text-foreground transition-colors uppercase font-semibold text-xs"
                    >
                      Narration
                      <SortIcon col="narration" sortKey={sortKey} sortDir={sortDir} />
                    </button>
                  </th>
                  <th className="px-4 py-3 font-semibold text-right">
                    <button
                      type="button"
                      onClick={() => handleSort('totalAmount')}
                      className="group flex items-center justify-end gap-1 ml-auto hover:text-foreground transition-colors uppercase font-semibold text-xs"
                    >
                      Amount (Rs.)
                      <SortIcon col="totalAmount" sortKey={sortKey} sortDir={sortDir} />
                    </button>
                  </th>
                  <th className="px-4 py-3 font-semibold text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">
                      Loading accounting vouchers...
                    </td>
                  </tr>
                ) : filteredVouchers.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">
                      No vouchers found. Perform transactions in Purchase Entry or Sales to see auto-generated vouchers here.
                    </td>
                  </tr>
                ) : (
                  filteredVouchers.map((v) => (
                    <tr key={v.id} className="hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-3 font-mono font-bold text-primary">{v.voucherNumber}</td>
                      <td className="px-4 py-3">{getVoucherTypeBadge(v.voucherType)}</td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {v.date ? format(new Date(v.date), "dd-MMM-yyyy") : "-"}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                        {v.referenceId || "-"}
                      </td>
                      <td className="px-4 py-3 max-w-sm truncate text-xs">{v.narration || "-"}</td>
                      <td className="px-4 py-3 text-right font-mono font-semibold text-foreground">
                        {Number(v.totalAmount).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setSelectedVoucher(v)}
                          className="h-8 px-2 text-xs flex items-center gap-1 mx-auto"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          View Entries
                        </Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* View Voucher Details Dialog */}
      <Dialog open={!!selectedVoucher} onOpenChange={(open) => !open && setSelectedVoucher(null)}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle className="flex items-center justify-between pr-6">
              <span>Voucher Details: {selectedVoucher?.voucherNumber}</span>
              {selectedVoucher && getVoucherTypeBadge(selectedVoucher.voucherType)}
            </DialogTitle>
          </DialogHeader>

          {selectedVoucher && (
            <div className="space-y-4 pt-2">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-3 bg-muted/40 rounded-lg text-xs">
                <div>
                  <span className="text-muted-foreground">Date:</span>
                  <p className="font-semibold mt-0.5">
                    {selectedVoucher.date ? format(new Date(selectedVoucher.date), "dd-MMM-yyyy") : "-"}
                  </p>
                </div>
                <div>
                  <span className="text-muted-foreground">Reference:</span>
                  <p className="font-semibold font-mono mt-0.5">{selectedVoucher.referenceId || "N/A"}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Created By:</span>
                  <p className="font-semibold mt-0.5">{selectedVoucher.createdBy || "System"}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Total:</span>
                  <p className="font-semibold font-mono text-primary mt-0.5">
                    NPR {Number(selectedVoucher.totalAmount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </p>
                </div>
              </div>

              {selectedVoucher.narration && (
                <div className="text-xs bg-muted/20 p-2.5 rounded border">
                  <span className="font-semibold text-muted-foreground">Narration: </span>
                  {selectedVoucher.narration}
                </div>
              )}

              <div>
                <h4 className="text-xs font-semibold uppercase text-muted-foreground mb-2">
                  Accounting Entries (Debit & Credit)
                </h4>
                <div className="border rounded-md overflow-hidden">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-muted/60 uppercase">
                      <tr>
                        <th className="px-3 py-2 font-semibold">Account Code</th>
                        <th className="px-3 py-2 font-semibold">Account Title</th>
                        <th className="px-3 py-2 font-semibold">Description</th>
                        <th className="px-3 py-2 font-semibold text-right">Debit (NPR)</th>
                        <th className="px-3 py-2 font-semibold text-right">Credit (NPR)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {selectedVoucher.entries && selectedVoucher.entries.length > 0 ? (
                        selectedVoucher.entries.map((entry, idx) => (
                          <tr key={idx} className="hover:bg-muted/20">
                            <td className="px-3 py-2 font-mono font-medium text-primary">
                              {entry.accountCode}
                            </td>
                            <td className="px-3 py-2 font-medium">{entry.accountName}</td>
                            <td className="px-3 py-2 text-muted-foreground">{entry.description || "-"}</td>
                            <td className="px-3 py-2 text-right font-mono font-semibold">
                              {Number(entry.debit) > 0
                                ? Number(entry.debit).toLocaleString(undefined, { minimumFractionDigits: 2 })
                                : "-"}
                            </td>
                            <td className="px-3 py-2 text-right font-mono font-semibold text-emerald-600">
                              {Number(entry.credit) > 0
                                ? Number(entry.credit).toLocaleString(undefined, { minimumFractionDigits: 2 })
                                : "-"}
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={5} className="px-3 py-4 text-center text-muted-foreground">
                            No journal lines found.
                          </td>
                        </tr>
                      )}
                    </tbody>
                    <tfoot className="bg-muted/40 font-bold border-t">
                      <tr>
                        <td colSpan={3} className="px-3 py-2 text-right">Totals:</td>
                        <td className="px-3 py-2 text-right font-mono text-blue-600">
                          NPR{" "}
                          {(selectedVoucher.entries || [])
                            .reduce((sum, e) => sum + Number(e.debit || 0), 0)
                            .toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td className="px-3 py-2 text-right font-mono text-emerald-600">
                          NPR{" "}
                          {(selectedVoucher.entries || [])
                            .reduce((sum, e) => sum + Number(e.credit || 0), 0)
                            .toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
