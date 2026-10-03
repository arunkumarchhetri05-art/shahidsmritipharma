"use client";

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Search, Plus, RefreshCw, FileText, ArrowLeftRight, ArrowUp, ArrowDown, ArrowUpDown, Eye } from 'lucide-react';
import { useAppData } from '@/hooks/use-app-data';

interface SaleRecord {
  id: string;
  date: string;
  subtotal: number | string;
  tax: number | string;
  total: number | string;
  customerInfo?: string;
  doctorName?: string;
  isSalesReturn?: boolean;
  itemCount?: number;
  items?: any[];
}

type FilterTab = 'all' | 'sales' | 'returns';
type SortKey = 'id' | 'type' | 'date' | 'customerInfo' | 'itemCount' | 'subtotal' | 'tax' | 'total';
type SortDir = 'asc' | 'desc' | null;

function SortIcon({ col, sortKey, sortDir }: { col: SortKey; sortKey: SortKey | null; sortDir: SortDir }) {
  if (sortKey !== col) return <ArrowUpDown className="inline ml-1 h-3 w-3 text-slate-300 group-hover:text-slate-500 transition-colors" />;
  if (sortDir === 'asc')  return <ArrowUp   className="inline ml-1 h-3 w-3 text-emerald-600" />;
  if (sortDir === 'desc') return <ArrowDown  className="inline ml-1 h-3 w-3 text-emerald-600" />;
  return <ArrowUpDown className="inline ml-1 h-3 w-3 text-slate-300" />;
}

export default function SalesHistoryPage() {
  const { companyInfo } = useAppData();
  const router = useRouter();
  const [sales, setSales] = useState<SaleRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState<FilterTab>('all');
  const [sortKey, setSortKey] = useState<SortKey | null>('id');
  const [sortDir, setSortDir] = useState<SortDir>('asc');

  const fetchSales = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/sales');
      if (response.ok) {
        const data = await response.json();
        const sorted = [...data].sort(
          (a: SaleRecord, b: SaleRecord) =>
            new Date(b.date).getTime() - new Date(a.date).getTime()
        );
        setSales(sorted);
      }
    } catch (err) {
      console.error('Error fetching sales:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchSales(); }, []);

  const currency = companyInfo?.currency || 'Rs';

  const handleSort = useCallback((key: SortKey) => {
    setSortKey(prev => {
      if (prev !== key) { setSortDir('asc'); return key; }
      setSortDir(d => d === 'asc' ? 'desc' : d === 'desc' ? null : 'asc');
      return prev;
    });
  }, []);

  const filteredSales = sales
    .filter(s => {
      if (activeTab === 'sales' && s.isSalesReturn) return false;
      if (activeTab === 'returns' && !s.isSalesReturn) return false;
      if (!search) return true;
      const q = search.toLowerCase();
      return s.id.toLowerCase().includes(q) || (s.customerInfo || '').toLowerCase().includes(q);
    })
    .sort((a, b) => {
      if (!sortKey || !sortDir) return 0;
      const dir = sortDir === 'asc' ? 1 : -1;
      switch (sortKey) {
        case 'id':           return dir * a.id.localeCompare(b.id);
        case 'type': {
          const aR = a.isSalesReturn ? 1 : 0;
          const bR = b.isSalesReturn ? 1 : 0;
          return dir * (aR - bR);
        }
        case 'date':         return dir * (new Date(a.date).getTime() - new Date(b.date).getTime());
        case 'customerInfo': return dir * (a.customerInfo || '').localeCompare(b.customerInfo || '');
        case 'itemCount': {
          const aC = a.itemCount ?? a.items?.length ?? 0;
          const bC = b.itemCount ?? b.items?.length ?? 0;
          return dir * (Number(aC) - Number(bC));
        }
        case 'subtotal':     return dir * ((parseFloat(String(a.subtotal)) || 0) - (parseFloat(String(b.subtotal)) || 0));
        case 'tax':          return dir * ((parseFloat(String(a.tax))      || 0) - (parseFloat(String(b.tax))      || 0));
        case 'total':        return dir * ((parseFloat(String(a.total))    || 0) - (parseFloat(String(b.total))    || 0));
        default:             return 0;
      }
    });

  const totalSales = sales.filter(s => !s.isSalesReturn).length;
  const totalReturns = sales.filter(s => s.isSalesReturn).length;
  const totalRevenue = sales.filter(s => !s.isSalesReturn).reduce((sum, s) => sum + (parseFloat(String(s.total)) || 0), 0);
  const totalRefunds = sales.filter(s => s.isSalesReturn).reduce((sum, s) => sum + (parseFloat(String(s.total)) || 0), 0);

  const tabs: { key: FilterTab; label: string; count: number }[] = [
    { key: 'all', label: 'All Transactions', count: sales.length },
    { key: 'sales', label: 'Sales', count: totalSales },
    { key: 'returns', label: 'Returns', count: totalReturns },
  ];

  return (
    <div className="flex-1 space-y-6 p-4 md:p-8 pt-6 bg-slate-50/50 min-h-screen">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">Sales History</h2>
          <p className="text-sm text-slate-500 mt-1">All sales invoices and return transactions</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={fetchSales} disabled={loading} className="border-slate-200 text-slate-600 hover:bg-slate-100 h-9">
            <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${loading ? 'animate-spin' : ''}`} />Refresh
          </Button>
          <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm h-9 px-4" onClick={() => router.push('/sales')}>
            <Plus className="h-4 w-4 mr-1.5" />New Sale
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Total Invoices', value: String(totalSales), cls: 'bg-emerald-50 border-emerald-200 text-emerald-700' },
          { label: 'Total Returns', value: String(totalReturns), cls: 'bg-rose-50 border-rose-200 text-rose-700' },
          { label: 'Gross Revenue', value: `${currency} ${totalRevenue.toFixed(2)}`, cls: 'bg-blue-50 border-blue-200 text-blue-700' },
          { label: 'Total Refunded', value: `${currency} ${totalRefunds.toFixed(2)}`, cls: 'bg-orange-50 border-orange-200 text-orange-700' },
        ].map(s => (
          <div key={s.label} className={`rounded-2xl border p-4 bg-white shadow-sm ${s.cls}`}>
            <p className="text-xs text-muted-foreground font-semibold uppercase tracking-wider">{s.label}</p>
            <p className="text-xl sm:text-2xl font-bold mt-1.5">{s.value}</p>
          </div>
        ))}
      </div>

      <Card className="border-slate-200/80 shadow-sm rounded-2xl overflow-hidden bg-white">
        <CardHeader className="p-4 sm:p-5 border-b border-slate-100">
          <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
            <div className="flex rounded-xl border bg-slate-100/80 p-1 gap-1">
              {tabs.map(tab => (
                <button key={tab.key} onClick={() => setActiveTab(tab.key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
                    activeTab === tab.key ? 'bg-white shadow-sm text-slate-900 border border-slate-200' : 'text-slate-500 hover:text-slate-700'
                  }`}>
                  {tab.label}
                  <span className={`inline-flex items-center justify-center rounded-full text-[10px] min-w-[18px] h-[18px] px-1 font-bold ${
                    activeTab === tab.key ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'
                  }`}>{tab.count}</span>
                </button>
              ))}
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
              <Input placeholder="Search by bill no. or customer..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9 h-9 text-xs bg-slate-50 border-slate-200 rounded-xl" />
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="flex items-center justify-center py-16 text-sm text-muted-foreground">
              <RefreshCw className="h-5 w-5 animate-spin mr-2 text-emerald-600" />Loading...
            </div>
          ) : filteredSales.length === 0 ? (
            <div className="text-center py-16 text-muted-foreground">
              <FileText className="h-10 w-10 mx-auto mb-3 opacity-30" />
              <p className="text-sm font-medium">No transactions found</p>
              <p className="text-xs mt-1">{search ? 'Try a different search.' : 'Create your first sale to get started.'}</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50 border-b border-slate-100">
                  {([
                    { key: 'id'          as SortKey, label: 'Bill No.',  cls: 'pl-6 text-left' },
                    { key: 'type'        as SortKey, label: 'Type',      cls: 'text-left' },
                    { key: 'date'        as SortKey, label: 'Date',      cls: 'text-left' },
                    { key: 'customerInfo'as SortKey, label: 'Customer',  cls: 'text-left' },
                    { key: 'itemCount'   as SortKey, label: 'Items',         cls: 'text-center' },
                    { key: 'subtotal'    as SortKey, label: 'Subtotal (Rs.)',cls: 'text-right' },
                    { key: 'tax'         as SortKey, label: 'Tax (Rs.)',     cls: 'text-right' },
                    { key: 'total'       as SortKey, label: 'Total (Rs.)',   cls: 'text-right pr-6' },
                  ] as { key: SortKey; label: string; cls: string }[]).map(col => (
                    <TableHead
                      key={col.key}
                      onClick={() => handleSort(col.key)}
                      className={`group text-[11px] font-bold text-slate-500 uppercase tracking-wider cursor-pointer select-none whitespace-nowrap hover:text-emerald-600 transition-colors ${
                        col.cls
                      } ${
                        sortKey === col.key ? 'text-emerald-600 bg-emerald-50/60' : ''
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
                {filteredSales.map(sale => {
                  const customerName = (sale.customerInfo || '').split(',')[0] || 'Walk-in Customer';
                  const total = parseFloat(String(sale.total)) || 0;
                  const subtotal = parseFloat(String(sale.subtotal)) || 0;
                  const tax = parseFloat(String(sale.tax)) || 0;
                  const isReturn = sale.isSalesReturn;
                  return (
                    <TableRow key={sale.id} className={isReturn ? 'bg-rose-50/20 hover:bg-rose-50/50' : 'hover:bg-slate-50/80'}>
                      <TableCell className="pl-6 font-mono text-xs font-bold text-slate-900">{sale.id}</TableCell>
                      <TableCell>
                        {isReturn ? (
                          <Badge variant="outline" className="text-[10px] font-semibold border-rose-300 text-rose-700 bg-rose-50 gap-1 px-2 py-0.5">
                            <ArrowLeftRight className="h-2.5 w-2.5" />Return
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-[10px] font-semibold border-emerald-300 text-emerald-700 bg-emerald-50 gap-1 px-2 py-0.5">
                            <FileText className="h-2.5 w-2.5" />Sale
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-xs text-slate-600 whitespace-nowrap">{new Date(sale.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</TableCell>
                      <TableCell className="text-xs font-semibold text-slate-800 max-w-[140px] truncate">{customerName}</TableCell>
                      <TableCell className="text-xs text-center">
                        <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-slate-100 text-slate-700 text-[10px] font-bold">
                          {sale.itemCount ?? (sale as any).items?.length ?? '—'}
                        </span>
                      </TableCell>
                      <TableCell className="text-xs text-right font-mono text-slate-700">{subtotal.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</TableCell>
                      <TableCell className="text-xs text-right font-mono text-violet-700">{tax > 0 ? tax.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '—'}</TableCell>
                      <TableCell className="text-xs text-right font-mono font-bold pr-6 text-slate-900">{total.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</TableCell>
                      <TableCell>
                        <Button variant="ghost" size="sm" className="h-7 px-2 text-xs font-medium text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50" onClick={() => router.push(`/sales/${sale.id}/print`)}>
                          <Eye className="h-3.5 w-3.5 mr-1" />View
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
      {filteredSales.length > 0 && (
        <p className="text-xs text-muted-foreground text-right">Showing {filteredSales.length} of {sales.length} transactions</p>
      )}
    </div>
  );
}