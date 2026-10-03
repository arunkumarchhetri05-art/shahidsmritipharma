"use client";

import { useLanguage } from "@/hooks/use-language";
import { useAppData } from "@/hooks/use-app-data";
import {
  TrendingUp, TrendingDown, ShoppingCart, Package, AlertTriangle,
  Truck, FileText, Building, ClipboardList, Warehouse, BookCopy,
  HelpCircle, LogOut, BarChart3, ArrowRight, Activity,
  Receipt, IndianRupee, PackageOpen, Users,
} from "lucide-react";
import { SalesChart } from "@/components/dashboard/sales-chart";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ResetDataDialog } from "@/components/dashboard/reset-data-dialog";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";

// Format NPR currency properly
function formatNPR(amount: number | string | undefined, currency = 'NPR'): string {
  const num = parseFloat(String(amount ?? 0)) || 0;
  return `${currency} ${num.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export default function DashboardPage() {
  const { t } = useLanguage();
  const { sales, inventory, companyInfo } = useAppData();
  const currency = companyInfo?.currency || 'NPR';

  // ── KPI Calculations ──────────────────────────────────────────────────────
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  const allSales = sales.filter(s => !s.isSalesReturn);
  const allReturns = sales.filter(s => s.isSalesReturn);

  const todaysSales = allSales.filter(s => new Date(s.date) >= today);
  const yesterdaySales = allSales.filter(s => {
    const d = new Date(s.date);
    return d >= yesterday && d < today;
  });

  const totalRevenue = allSales.reduce((sum, s) => sum + (parseFloat(String(s.total)) || 0), 0);
  const todayRevenue = todaysSales.reduce((sum, s) => sum + (parseFloat(String(s.total)) || 0), 0);
  const yesterdayRevenue = yesterdaySales.reduce((sum, s) => sum + (parseFloat(String(s.total)) || 0), 0);
  const revenueChange = yesterdayRevenue > 0
    ? ((todayRevenue - yesterdayRevenue) / yesterdayRevenue) * 100
    : todayRevenue > 0 ? 100 : 0;

  const totalStockQty = inventory.reduce((sum, i) => sum + (Number(i.stock) || 0), 0);
  const lowStockItems = inventory.filter(i => {
    const s = Number(i.stock) || 0;
    return s > 0 && s < (i.minStockLevel || 10);
  }).length;
  const outOfStockItems = inventory.filter(i => (Number(i.stock) || 0) === 0).length;

  const totalReturnValue = allReturns.reduce((sum, s) => sum + (parseFloat(String(s.total)) || 0), 0);
  const netRevenue = totalRevenue - totalReturnValue;

  // ── Quick Actions ──────────────────────────────────────────────────────────
  const quickActions = [
    { href: "/company-setup",    label: "Company Setup",       icon: Building,       color: "from-violet-500 to-purple-600",  bg: "bg-violet-50",  text: "text-violet-700"  },
    { href: "/items-setup",      label: "Items Setup",         icon: ClipboardList,  color: "from-blue-500 to-blue-600",      bg: "bg-blue-50",    text: "text-blue-700"    },
    { href: "/opening-stock",    label: "Opening Stock",       icon: PackageOpen,    color: "from-cyan-500 to-teal-600",      bg: "bg-cyan-50",    text: "text-cyan-700"    },
    { href: "/purchase-order",   label: "Purchase Entry",      icon: Truck,          color: "from-orange-500 to-amber-600",   bg: "bg-orange-50",  text: "text-orange-700"  },
    { href: "/inventory",        label: "Stock / Inventory",   icon: Warehouse,      color: "from-green-500 to-emerald-600",  bg: "bg-green-50",   text: "text-green-700"   },
    { href: "/sales",            label: "Sales / POS",         icon: ShoppingCart,   color: "from-rose-500 to-pink-600",      bg: "bg-rose-50",    text: "text-rose-700"    },
    { href: "/purchase-history", label: "Purchase History",    icon: BookCopy,       color: "from-indigo-500 to-indigo-600",  bg: "bg-indigo-50",  text: "text-indigo-700"  },
    { href: "/sales-history",    label: "Sales History",       icon: Receipt,        color: "from-pink-500 to-fuchsia-600",   bg: "bg-pink-50",    text: "text-pink-700"    },
    { href: "/reports",          label: "Reports",             icon: FileText,       color: "from-slate-500 to-slate-700",    bg: "bg-slate-50",   text: "text-slate-700"   },
    { href: "/customers",        label: "Customers",           icon: Users,          color: "from-sky-500 to-sky-600",        bg: "bg-sky-50",     text: "text-sky-700"     },
    { href: "/suppliers",        label: "Suppliers",           icon: Truck,          color: "from-amber-500 to-yellow-600",   bg: "bg-amber-50",   text: "text-amber-700"   },
    { href: "#",                 label: "About",               icon: HelpCircle,     color: "from-gray-400 to-gray-500",      bg: "bg-gray-50",    text: "text-gray-600"    },
  ];

  // ── KPI Cards config ───────────────────────────────────────────────────────
  const kpiCards = [
    {
      title: "Total Revenue (All Time)",
      value: formatNPR(netRevenue, currency),
      sub: `${allSales.length} invoices`,
      icon: IndianRupee,
      gradient: "from-emerald-500 to-teal-600",
      badge: allReturns.length > 0 ? `${allReturns.length} returns` : null,
      badgeClass: "bg-amber-100 text-amber-700",
      trend: null,
    },
    {
      title: "Today's Revenue",
      value: formatNPR(todayRevenue, currency),
      sub: `${todaysSales.length} sales today`,
      icon: TrendingUp,
      gradient: "from-blue-500 to-indigo-600",
      trend: revenueChange,
      badge: null,
      badgeClass: "",
    },
    {
      title: "Stock Units",
      value: totalStockQty.toLocaleString('en-IN'),
      sub: `${inventory.length} item types`,
      icon: Package,
      gradient: "from-violet-500 to-purple-600",
      trend: null,
      badge: outOfStockItems > 0 ? `${outOfStockItems} out of stock` : null,
      badgeClass: "bg-red-100 text-red-700",
    },
    {
      title: "Low Stock Alerts",
      value: String(lowStockItems),
      sub: outOfStockItems > 0 ? `${outOfStockItems} completely empty` : "All stocked fine",
      icon: AlertTriangle,
      gradient: lowStockItems > 0 ? "from-rose-500 to-red-600" : "from-green-500 to-emerald-600",
      trend: null,
      badge: lowStockItems > 0 ? "Attention needed" : "All clear",
      badgeClass: lowStockItems > 0 ? "bg-red-100 text-red-700" : "bg-green-100 text-green-700",
    },
  ];

  const recentAll = [...sales]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 8);

  return (
    <div className="flex-1 space-y-6 p-4 md:p-8 pt-6 bg-slate-50/50 min-h-screen">

      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            {companyInfo?.name || "Shahid Smiriti Ayurvedic Pharmacy"}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5 flex items-center gap-1.5">
            <Activity className="h-3.5 w-3.5 text-emerald-500" />
            <span>
              Dashboard · {new Date().toLocaleDateString('en-GB', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' })}
            </span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          {process.env.NODE_ENV === 'development' && <ResetDataDialog variant="button" />}
        </div>
      </div>

      {/* ── KPI Stat Cards ──────────────────────────────────────────────────── */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          const isPositive = (card.trend ?? 0) >= 0;
          return (
            <div
              key={card.title}
              className="relative overflow-hidden rounded-2xl bg-white border border-slate-100 shadow-sm hover:shadow-md transition-all duration-200"
            >
              {/* Gradient accent bar */}
              <div className={`absolute top-0 left-0 right-0 h-1 bg-gradient-to-r ${card.gradient}`} />
              <div className="p-5 pt-6">
                <div className="flex items-start justify-between mb-3">
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">{card.title}</p>
                  <div className={`p-2 rounded-xl bg-gradient-to-br ${card.gradient}`}>
                    <Icon className="h-4 w-4 text-white" />
                  </div>
                </div>
                <div className="text-2xl font-black text-slate-900 tracking-tight mb-1">
                  {card.value}
                </div>
                <div className="flex items-center justify-between mt-2">
                  <span className="text-xs text-slate-500">{card.sub}</span>
                  {card.trend !== null && card.trend !== undefined && (
                    <span className={`flex items-center gap-0.5 text-[11px] font-semibold ${isPositive ? 'text-emerald-600' : 'text-red-500'}`}>
                      {isPositive ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                      {Math.abs(card.trend).toFixed(1)}%
                    </span>
                  )}
                  {card.badge && (
                    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${card.badgeClass}`}>
                      {card.badge}
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* ── Quick Actions ───────────────────────────────────────────────────── */}
      <div className="rounded-2xl bg-white border border-slate-100 shadow-sm p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-base font-bold text-slate-800">Quick Actions</h2>
            <p className="text-xs text-slate-500">Jump to any module instantly</p>
          </div>
          <BarChart3 className="h-5 w-5 text-slate-400" />
        </div>
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-12 gap-3">
          {quickActions.map((action) => {
            const Icon = action.icon;
            return (
              <Link
                key={action.label}
                href={action.href}
                className="group flex flex-col items-center gap-2 p-3 rounded-xl hover:bg-slate-50 border border-transparent hover:border-slate-200 transition-all duration-200"
              >
                <div className={`p-3 rounded-xl bg-gradient-to-br ${action.color} shadow-sm group-hover:shadow-md transition-shadow duration-200`}>
                  <Icon className="h-5 w-5 text-white" />
                </div>
                <span className="text-[10px] font-semibold text-center text-slate-600 group-hover:text-slate-900 leading-tight">
                  {action.label}
                </span>
              </Link>
            );
          })}
        </div>
      </div>

      {/* ── Chart + Recent Sales ────────────────────────────────────────────── */}
      <div className="grid gap-4 lg:grid-cols-7">
        {/* Sales Chart */}
        <div className="lg:col-span-4 rounded-2xl bg-white border border-slate-100 shadow-sm p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-800">Sales Overview</h2>
              <p className="text-xs text-slate-500">Today's sales by time</p>
            </div>
            <Badge variant="outline" className="text-xs border-emerald-200 text-emerald-700 bg-emerald-50">
              {todaysSales.length} transactions
            </Badge>
          </div>
          <SalesChart data={todaysSales} />
        </div>

        {/* Recent Transactions */}
        <div className="lg:col-span-3 rounded-2xl bg-white border border-slate-100 shadow-sm p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-800">Recent Transactions</h2>
              <p className="text-xs text-slate-500">Latest 8 sales &amp; returns</p>
            </div>
            <Link href="/sales-history" className="text-[11px] font-semibold text-blue-600 hover:text-blue-800 flex items-center gap-1">
              View All <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          {recentAll.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <ShoppingCart className="h-10 w-10 text-slate-200 mb-3" />
              <p className="text-sm font-medium text-slate-400">No transactions yet</p>
              <p className="text-xs text-slate-400 mt-1">Make your first sale to see it here.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {recentAll.map((sale) => {
                const customerName = (sale.customerInfo || '').split(',')[0].trim() || 'Walk-in Customer';
                const fallback = customerName.charAt(0).toUpperCase();
                const total = parseFloat(String(sale.total)) || 0;
                const isReturn = sale.isSalesReturn || String(sale.id).startsWith('SR-');
                return (
                  <div key={sale.id} className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-slate-50 transition-colors">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                      isReturn
                        ? 'bg-rose-100 text-rose-700'
                        : 'bg-emerald-100 text-emerald-700'
                    }`}>
                      {fallback}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-slate-800 truncate">{customerName}</p>
                      <p className="text-[10px] text-slate-400 flex items-center gap-1">
                        <span className="font-mono">{sale.id}</span>
                        <span>·</span>
                        <span>{new Date(sale.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      </p>
                    </div>
                    <div className={`text-xs font-bold tabular-nums ${isReturn ? 'text-rose-600' : 'text-emerald-700'}`}>
                      {isReturn ? '-' : '+'}{formatNPR(total, currency)}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* ── Bottom Summary Row ──────────────────────────────────────────────── */}
      <div className="grid gap-4 md:grid-cols-3">
        {/* Inventory Health */}
        <div className="rounded-2xl bg-white border border-slate-100 shadow-sm p-5">
          <div className="flex items-center gap-2 mb-4">
            <div className="p-2 rounded-xl bg-violet-100">
              <Package className="h-4 w-4 text-violet-600" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-800">Inventory Health</h3>
              <p className="text-xs text-slate-500">{inventory.length} total items</p>
            </div>
          </div>
          <div className="space-y-3">
            {[
              { label: 'In Stock',       val: inventory.filter(i => (Number(i.stock)||0) > 0).length,  color: 'bg-emerald-500' },
              { label: 'Low Stock',      val: lowStockItems,                                              color: 'bg-amber-400'   },
              { label: 'Out of Stock',   val: outOfStockItems,                                           color: 'bg-red-500'     },
            ].map(row => (
              <div key={row.label} className="flex items-center gap-3">
                <div className={`w-2.5 h-2.5 rounded-full ${row.color} shrink-0`} />
                <span className="text-xs text-slate-600 flex-1">{row.label}</span>
                <span className="text-sm font-bold text-slate-800 tabular-nums">{row.val}</span>
                <div className="w-24 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full ${row.color} rounded-full`}
                    style={{ width: inventory.length > 0 ? `${Math.min(100, (row.val / inventory.length) * 100)}%` : '0%' }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Sales Summary */}
        <div className="rounded-2xl bg-white border border-slate-100 shadow-sm p-5">
          <div className="flex items-center gap-2 mb-4">
            <div className="p-2 rounded-xl bg-emerald-100">
              <Receipt className="h-4 w-4 text-emerald-600" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-800">Sales Summary</h3>
              <p className="text-xs text-slate-500">All time figures</p>
            </div>
          </div>
          <div className="space-y-3">
            {[
              { label: 'Gross Sales',     val: formatNPR(totalRevenue, currency),     color: 'text-emerald-700' },
              { label: 'Returns',         val: `- ${formatNPR(totalReturnValue, currency)}`, color: 'text-rose-600' },
              { label: 'Net Revenue',     val: formatNPR(netRevenue, currency),        color: 'text-blue-700 font-black' },
              { label: 'Today Revenue',   val: formatNPR(todayRevenue, currency),      color: 'text-slate-700' },
            ].map(row => (
              <div key={row.label} className="flex items-center justify-between">
                <span className="text-xs text-slate-500">{row.label}</span>
                <span className={`text-xs font-semibold tabular-nums ${row.color}`}>{row.val}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Business Info */}
        <div className="rounded-2xl bg-gradient-to-br from-slate-800 to-slate-900 text-white p-5">
          <div className="flex items-center gap-2 mb-4">
            <div className="p-2 rounded-xl bg-white/10">
              <Building className="h-4 w-4 text-white" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">Business Info</h3>
              <p className="text-xs text-slate-400">Company snapshot</p>
            </div>
          </div>
          <div className="space-y-2.5">
            {[
              { label: 'Company',   val: companyInfo?.name || '—' },
              { label: 'PAN / VAT', val: companyInfo?.pan || '—' },
              { label: 'Currency',  val: companyInfo?.currency || 'NPR' },
              { label: 'Address',   val: companyInfo?.address || '—' },
            ].map(row => (
              <div key={row.label} className="flex gap-2">
                <span className="text-[10px] text-slate-400 w-20 shrink-0 pt-0.5">{row.label}</span>
                <span className="text-xs font-semibold text-white leading-tight break-all">{row.val}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

