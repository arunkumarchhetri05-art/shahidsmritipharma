"use client";

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Search, Plus, RefreshCw, ShoppingCart, ArrowLeftRight,
  TrendingDown, Package, ReceiptText, Wallet, Eye,
  ArrowUp, ArrowDown, ArrowUpDown
} from 'lucide-react';
import { useAppData } from '@/hooks/use-app-data';
import { PurchaseBillModal } from '@/components/purchase-order/purchase-bill-modal';

interface PurchaseRecord {
  id: string;
  date: string;
  supplierName?: string;
  supplierPan?: string;
  supplierContact?: string;
  subtotal?: number | string;
  discount?: number | string;
  vat?: number | string;
  total?: number | string;
  isPurchaseReturn?: boolean;
  itemCount?: number;
  items?: any[];
}

type FilterTab = 'all' | 'purchases' | 'returns';
type SortKey = 'id' | 'type' | 'date' | 'supplierName' | 'supplierPan' | 'itemCount' | 'subtotal' | 'vat' | 'total';
type SortDir = 'asc' | 'desc' | null;

function formatAmt(val: number | string | undefined, curr: string): string {
  const n = parseFloat(String(val ?? 0)) || 0;
  return `${curr} ${n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function formatNumber(val: number | string | undefined): string {
  const n = parseFloat(String(val ?? 0)) || 0;
  return n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function SortIcon({ col, sortKey, sortDir }: { col: SortKey; sortKey: SortKey | null; sortDir: SortDir }) {
  if (sortKey !== col) return <ArrowUpDown className="inline ml-1 h-3 w-3 text-slate-300 group-hover:text-slate-500 transition-colors" />;
  if (sortDir === 'asc')  return <ArrowUp   className="inline ml-1 h-3 w-3 text-blue-500" />;
  if (sortDir === 'desc') return <ArrowDown  className="inline ml-1 h-3 w-3 text-blue-500" />;
  return <ArrowUpDown className="inline ml-1 h-3 w-3 text-slate-300" />;
}

export default function PurchaseHistoryPage() {
  const { companyInfo } = useAppData();
  const router = useRouter();
  const [records, setRecords] = useState<PurchaseRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState<FilterTab>('all');
  const [selectedPOId, setSelectedPOId] = useState<string | null>(null);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [sortKey, setSortKey] = useState<SortKey | null>('id');
  const [sortDir, setSortDir] = useState<SortDir>('asc');

  const currency = companyInfo?.currency || 'Rs';

  const fetchData = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/purchase-orders');
      if (response.ok) {
        const data = await response.json();
        const sorted = [...data].sort(
          (a: PurchaseRecord, b: PurchaseRecord) =>
            new Date(b.date).getTime() - new Date(a.date).getTime()
        );
        setRecords(sorted);
      }
    } catch (err) {
      console.error('Error fetching purchase records:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  // ── Derived stats ──────────────────────────────────────────────────────────
  const purchases = records.filter(r => !r.isPurchaseReturn && !String(r.id).startsWith('PR-'));
  const returns   = records.filter(r =>  r.isPurchaseReturn ||  String(r.id).startsWith('PR-'));

  const totalSpent    = purchases.reduce((s, r) => s + (parseFloat(String(r.total))  || 0), 0);
  const totalReturned = returns  .reduce((s, r) => s + (parseFloat(String(r.total))  || 0), 0);
  const totalVAT      = purchases.reduce((s, r) => s + (parseFloat(String(r.vat))    || 0), 0);
  const netPayable    = totalSpent - totalReturned;

  const tabs: { key: FilterTab; label: string; count: number }[] = [
    { key: 'all',       label: 'All Transactions',  count: records.length   },
    { key: 'purchases', label: 'Purchases',          count: purchases.length },
    { key: 'returns',   label: 'Purchase Returns',   count: returns.length   },
  ];

  // ── Sort handler: asc → desc → null (default date-desc) ───────────────────
  const handleSort = useCallback((key: SortKey) => {
    setSortKey(prev => {
      if (prev !== key) { setSortDir('asc'); return key; }
      setSortDir(d => d === 'asc' ? 'desc' : d === 'desc' ? null : 'asc');
      return prev;
    });
  }, []);

  const filtered = records
    .filter(r => {
      const isReturn = r.isPurchaseReturn || String(r.id).startsWith('PR-');
      if (activeTab === 'purchases' && isReturn)   return false;
      if (activeTab === 'returns'   && !isReturn)  return false;
      if (!search) return true;
      const q = search.toLowerCase();
      return r.id.toLowerCase().includes(q) || (r.supplierName || '').toLowerCase().includes(q);
    })
    .sort((a, b) => {
      if (!sortKey || !sortDir) return 0; // keep default fetch order (date desc)
      const dir = sortDir === 'asc' ? 1 : -1;
      switch (sortKey) {
        case 'id':           return dir * a.id.localeCompare(b.id);
        case 'type': {
          const aR = (a.isPurchaseReturn || String(a.id).startsWith('PR-')) ? 1 : 0;
          const bR = (b.isPurchaseReturn || String(b.id).startsWith('PR-')) ? 1 : 0;
          return dir * (aR - bR);
        }
        case 'date':         return dir * (new Date(a.date).getTime() - new Date(b.date).getTime());
        case 'supplierName': return dir * (a.supplierName || '').localeCompare(b.supplierName || '');
        case 'supplierPan':  return dir * (a.supplierPan  || '').localeCompare(b.supplierPan  || '');
        case 'itemCount': {
          const aC = a.itemCount ?? a.items?.length ?? 0;
          const bC = b.itemCount ?? b.items?.length ?? 0;
          return dir * (Number(aC) - Number(bC));
        }
        case 'subtotal':     return dir * ((parseFloat(String(a.subtotal)) || 0) - (parseFloat(String(b.subtotal)) || 0));
        case 'vat':          return dir * ((parseFloat(String(a.vat))      || 0) - (parseFloat(String(b.vat))      || 0));
        case 'total':        return dir * ((parseFloat(String(a.total))    || 0) - (parseFloat(String(b.total))    || 0));
        default:             return 0;
      }
    });

  // ── KPI cards ─────────────────────────────────────────────────────────────
  const kpiCards = [
    {
      label: 'Total Purchases',
      value: String(purchases.length),
      sub:   `${formatAmt(totalSpent, currency)} spent`,
      icon:  ShoppingCart,
      grad:  'from-blue-500 to-indigo-600',
      bg:    'bg-blue-50',
      text:  'text-blue-700',
    },
    {
      label: 'Purchase Returns',
      value: String(returns.length),
      sub:   `${formatAmt(totalReturned, currency)} returned`,
      icon:  ArrowLeftRight,
      grad:  'from-amber-500 to-orange-600',
      bg:    'bg-amber-50',
      text:  'text-amber-700',
    },
    {
      label: 'Net Payable',
      value: formatAmt(netPayable, currency),
      sub:   'After returns deducted',
      icon:  Wallet,
      grad:  'from-emerald-500 to-teal-600',
      bg:    'bg-emerald-50',
      text:  'text-emerald-700',
    },
    {
      label: 'Total VAT Paid',
      value: formatAmt(totalVAT, currency),
      sub:   `Across ${purchases.length} purchases`,
      icon:  ReceiptText,
      grad:  'from-violet-500 to-purple-600',
      bg:    'bg-violet-50',
      text:  'text-violet-700',
    },
  ];

  return (
    <div className="flex-1 space-y-6 p-4 md:p-8 pt-6 bg-slate-50/50 min-h-screen">
      {/* ── Page Header ─────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Purchase History
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Complete record of purchases, returns, VAT, and supplier payments
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={fetchData}
            disabled={loading}
            className="border-slate-200 text-slate-600 hover:bg-slate-100 h-9"
          >
            <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>

          <Button
            size="sm"
            onClick={() => router.push('/purchase-order')}
            className="bg-blue-600 hover:bg-blue-700 text-white shadow-sm h-9 px-4"
          >
            <Plus className="h-4 w-4 mr-1.5" />
            New Purchase
          </Button>
        </div>
      </div>

      {/* ── KPI Stat Cards ──────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {kpiCards.map(c => {
          const Icon = c.icon;
          return (
            <div
              key={c.label}
              className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm flex items-start justify-between"
            >
              <div>
                <p className="text-xs font-semibold text-slate-500 tracking-wide uppercase">{c.label}</p>
                <p className="text-2xl font-bold text-slate-900 mt-1.5">{c.value}</p>
                <p className="text-xs text-slate-400 mt-1">{c.sub}</p>
              </div>
              <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${c.grad} flex items-center justify-center text-white shadow-sm shrink-0`}>
                <Icon className="h-5 w-5" />
              </div>
            </div>
          );
        })}
      </div>

      {/* ── Main Table Card ─────────────────────────────────────────────── */}
      <Card className="border-slate-200/80 shadow-sm rounded-2xl overflow-hidden bg-white">
        <CardHeader className="p-4 sm:p-5 border-b border-slate-100">
          <div className="flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
            {/* Filter Tabs */}
            <div className="flex items-center bg-slate-100/80 p-1 rounded-xl gap-1 self-start">
              {tabs.map(tab => (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all duration-150 flex items-center gap-1.5 ${
                    activeTab === tab.key
                      ? 'bg-white shadow-sm text-slate-900 border border-slate-200'
                      : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  {tab.label}
                  <span className={`inline-flex items-center justify-center rounded-full text-[10px] min-w-[18px] h-[18px] px-1 font-bold ${
                    activeTab === tab.key
                      ? tab.key === 'returns' ? 'bg-amber-100 text-amber-700' : 'bg-blue-100 text-blue-700'
                      : 'bg-slate-200 text-slate-500'
                  }`}>
                    {tab.count}
                  </span>
                </button>
              ))}
            </div>

            {/* Search */}
            <div className="relative w-full sm:w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
              <Input
                placeholder="Search by bill no. or supplier name..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="pl-9 h-9 text-xs bg-slate-50 border-slate-200 rounded-xl"
              />
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-20 text-slate-400">
              <RefreshCw className="h-6 w-6 animate-spin mb-3" />
              <p className="text-sm font-medium">Loading transactions...</p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-slate-400">
              <Package className="h-12 w-12 mb-4 opacity-20" />
              <p className="text-sm font-semibold text-slate-500">No records found</p>
              <p className="text-xs mt-1">
                {search ? 'Try a different search term.' : 'Create your first purchase to get started.'}
              </p>
              {!search && (
                <Button size="sm" className="mt-4 bg-blue-600 text-white hover:bg-blue-700" onClick={() => router.push('/purchase-order')}>
                  <Plus className="h-3.5 w-3.5 mr-1.5" />Create Purchase
                </Button>
              )}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50 border-b border-slate-100">
                  {([
                    { key: 'id'          as SortKey, label: 'Bill No.',  cls: 'pl-6 text-left'  },
                    { key: 'type'        as SortKey, label: 'Type',      cls: 'text-left'        },
                    { key: 'date'        as SortKey, label: 'Date',      cls: 'text-left'        },
                    { key: 'supplierName'as SortKey, label: 'Supplier',  cls: 'text-left'        },
                    { key: 'supplierPan' as SortKey, label: 'PAN',       cls: 'text-left'        },
                    { key: 'itemCount'   as SortKey, label: 'Items',         cls: 'text-center'      },
                    { key: 'subtotal'    as SortKey, label: 'Subtotal (Rs.)',cls: 'text-right'       },
                    { key: 'vat'         as SortKey, label: 'VAT (Rs.)',     cls: 'text-right'       },
                    { key: 'total'       as SortKey, label: 'Total (Rs.)',   cls: 'text-right pr-6'  },
                  ] as { key: SortKey; label: string; cls: string }[]).map(col => (
                    <TableHead
                      key={col.key}
                      onClick={() => handleSort(col.key)}
                      className={`group text-[11px] font-bold text-slate-500 uppercase tracking-wider cursor-pointer select-none whitespace-nowrap hover:text-blue-600 transition-colors ${
                        col.cls
                      } ${
                        sortKey === col.key ? 'text-blue-600 bg-blue-50/60' : ''
                      }`}
                    >
                      {col.label}
                      <SortIcon col={col.key} sortKey={sortKey} sortDir={sortDir} />
                    </TableHead>
                  ))}
                  <TableHead className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Actions</TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {filtered.map(r => {
                  const isReturn = r.isPurchaseReturn || String(r.id).startsWith('PR-');
                  return (
                    <TableRow
                      key={r.id}
                      className={`border-b border-slate-100 transition-colors ${
                        isReturn
                          ? 'bg-amber-50/20 hover:bg-amber-50/50'
                          : 'hover:bg-slate-50/80'
                      }`}
                    >
                      {/* Bill No */}
                      <TableCell className="pl-6 font-mono text-xs font-bold text-slate-900">
                        {r.id}
                      </TableCell>

                      {/* Type Badge */}
                      <TableCell>
                        {isReturn ? (
                          <Badge variant="outline" className="text-[10px] font-semibold border-amber-300 text-amber-700 bg-amber-50 gap-1 px-2 py-0.5">
                            <ArrowLeftRight className="h-2.5 w-2.5" />Return
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-[10px] font-semibold border-blue-200 text-blue-700 bg-blue-50 gap-1 px-2 py-0.5">
                            <ShoppingCart className="h-2.5 w-2.5" />Purchase
                          </Badge>
                        )}
                      </TableCell>

                      {/* Date */}
                      <TableCell className="text-xs text-slate-600 whitespace-nowrap">
                        {new Date(r.date).toLocaleDateString('en-GB', {
                          day: '2-digit', month: 'short', year: 'numeric'
                        })}
                      </TableCell>

                      {/* Supplier */}
                      <TableCell className="text-xs font-semibold text-slate-800 max-w-[140px] truncate">
                        {r.supplierName || '—'}
                      </TableCell>

                      {/* PAN */}
                      <TableCell className="font-mono text-xs text-slate-500">
                        {r.supplierPan || '—'}
                      </TableCell>

                      {/* Item count */}
                      <TableCell className="text-center">
                        <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-slate-100 text-slate-700 text-[10px] font-bold">
                          {r.itemCount ?? r.items?.length ?? '—'}
                        </span>
                      </TableCell>

                      {/* Subtotal */}
                      <TableCell className="text-right font-mono text-xs text-slate-700">
                        {formatNumber(r.subtotal)}
                      </TableCell>

                      {/* VAT */}
                      <TableCell className="text-right font-mono text-xs text-violet-700">
                        {parseFloat(String(r.vat || 0)) > 0 ? formatNumber(r.vat) : '—'}
                      </TableCell>

                      {/* Total */}
                      <TableCell className={`text-right font-mono text-xs font-bold pr-6 ${isReturn ? 'text-amber-700' : 'text-slate-900'}`}>
                        {formatNumber(r.total)}
                      </TableCell>

                      {/* Actions */}
                      <TableCell>
                        <div className="flex items-center gap-1.5">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 px-2 text-xs font-medium text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                            onClick={() => {
                              setSelectedPOId(r.id);
                              setIsViewModalOpen(true);
                            }}
                          >
                            <Eye className="h-3.5 w-3.5 mr-1" />View
                          </Button>

                          {!isReturn && (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 px-2 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                              onClick={() => router.push(`/purchase-order?edit=${r.id}`)}
                            >
                              Edit
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Bill View Modal */}
      <PurchaseBillModal
        orderId={selectedPOId}
        isOpen={isViewModalOpen}
        onClose={() => {
          setIsViewModalOpen(false);
          setSelectedPOId(null);
        }}
        onEdit={(id) => router.push(`/purchase-order?edit=${id}`)}
      />
    </div>
  );
}