"use client";

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  Building, 
  Receipt, 
  Users, 
  MapPin, 
  Sliders, 
  Package, 
  ArrowRight, 
  ShieldCheck, 
  CheckCircle2, 
  SlidersHorizontal, 
  Layers,
  Sparkles,
  Info,
  Calendar,
  Hash,
  Tag,
  Bell,
  Archive
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/hooks/use-auth';
import { useAppData } from '@/hooks/use-app-data';
import { ResetTransactionsCard } from '@/components/settings/reset-transactions-card';

export default function SettingsHubPage() {
  const { role, hasPermission } = useAuth();
  const { companyInfo } = useAppData();

  const [categoriesCount, setCategoriesCount] = useState<number>(6);
  const [attributesCount, setAttributesCount] = useState<number>(8);
  const [usersCount, setUsersCount] = useState<number>(1);
  const [locationsCount, setLocationsCount] = useState<number>(0);
  const [taxConfig, setTaxConfig] = useState<any>(null);
  const [activeFY, setActiveFY] = useState<any>(null);

  useEffect(() => {
    // Load summary counts for the hub dashboard
    const fetchCounts = async () => {
      try {
        const [catRes, attrRes, userRes, locRes, taxRes, fyRes] = await Promise.all([
          fetch('/api/category-settings').catch(() => null),
          fetch('/api/items/attributes').catch(() => null),
          fetch('/api/users').catch(() => null),
          fetch('/api/locations').catch(() => null),
          fetch('/api/tax/configuration').catch(() => null),
          fetch('/api/fiscal-years').catch(() => null),
        ]);

        if (catRes?.ok) {
          const d = await catRes.json();
          setCategoriesCount(d.data?.length || 0);
        }
        if (attrRes?.ok) {
          const d = await attrRes.json();
          setAttributesCount(d.data?.length || 0);
        }
        if (userRes?.ok) {
          const d = await userRes.json();
          setUsersCount(Array.isArray(d) ? d.length : 1);
        }
        if (locRes?.ok) {
          const d = await locRes.json();
          setLocationsCount(Array.isArray(d) ? d.length : 0);
        }
        if (taxRes?.ok) {
          const d = await taxRes.json();
          setTaxConfig(d.data);
        }
        if (fyRes?.ok) {
          const d = await fyRes.json();
          if (d.success && Array.isArray(d.data)) {
            const current = d.data.find((f: any) => f.isCurrent);
            setActiveFY(current || d.data[0]);
          }
        }
      } catch (err) {
        console.error('Error loading hub summary:', err);
      }
    };

    fetchCounts();
  }, []);

  const sections = [
    {
      title: "Company Setup",
      description: "Business identity, official name, PAN/VAT registration, currency, and branded logo.",
      href: "/settings/company",
      icon: <Building className="h-6 w-6 text-blue-600" />,
      badge: companyInfo?.name || "Configured",
      badgeColor: "bg-blue-500/10 text-blue-700 border-blue-500/20",
      status: `PAN: ${companyInfo?.pan || 'Not Set'} | Currency: ${companyInfo?.currency || 'Rs'}`
    },
    {
      title: "Tax & VAT Configuration",
      description: "Tax registration toggle, VAT rate slabs, tax-inclusive vs exclusive pricing display mode.",
      href: "/settings/tax",
      icon: <Receipt className="h-6 w-6 text-emerald-600" />,
      badge: taxConfig?.isVatRegistered ? `VAT Registered (${taxConfig?.defaultRate || 13}%)` : "Exempt / Non-VAT",
      badgeColor: "bg-emerald-500/10 text-emerald-700 border-emerald-500/20",
      status: taxConfig?.pricesInclusive ? "Display: Tax Inclusive" : "Display: Tax Exclusive"
    },
    {
      title: "Users, Roles & Permissions",
      description: "Team user accounts, role assignments, and interactive system-wide Permission Matrix editor.",
      href: "/settings/users",
      icon: <Users className="h-6 w-6 text-violet-600" />,
      badge: `${usersCount} Active Users`,
      badgeColor: "bg-violet-500/10 text-violet-700 border-violet-500/20",
      status: "6 System Roles | Editable Matrix"
    },
    {
      title: "Branches & Locations",
      description: "Multi-branch store network, physical warehouses, address records, and local tax mappings.",
      href: "/settings/locations",
      icon: <MapPin className="h-6 w-6 text-amber-600" />,
      badge: `${locationsCount} Branches`,
      badgeColor: "bg-amber-500/10 text-amber-700 border-amber-500/20",
      status: "Multi-Location Ready"
    },
    {
      title: "Fiscal Year & Lock",
      description: "Accounting calendar, period sealing/closing to block backdated entries, and balance carry-forward.",
      href: "/settings/fiscal-year",
      icon: <Calendar className="h-6 w-6 text-emerald-600" />,
      badge: activeFY ? `${activeFY.name} (${activeFY.isClosed ? 'Locked' : 'Open'})` : "Active Calendar",
      badgeColor: activeFY?.isClosed ? "bg-amber-500/10 text-amber-700 border-amber-500/20" : "bg-emerald-500/10 text-emerald-700 border-emerald-500/20",
      status: activeFY ? `${activeFY.startDate} to ${activeFY.endDate}` : "Annual Fiscal Calendar"
    },
    {
      title: "Document Numbering",
      description: "Standardized sequence prefixes, starting numbers, and fiscal year auto-resets across Invoices, POs, and GRNs.",
      href: "/settings/numbering",
      icon: <Hash className="h-6 w-6 text-teal-600" />,
      badge: "5 Document Types",
      badgeColor: "bg-teal-500/10 text-teal-700 border-teal-500/20",
      status: "Configurable per Branch"
    },
    {
      title: "Pricing & Discount Tiers",
      description: "Customer price categories (Retail, Wholesale, Dealer), promotional campaigns, and strict precedence resolution.",
      href: "/settings/pricing",
      icon: <Tag className="h-6 w-6 text-indigo-600" />,
      badge: "Precedence Engine",
      badgeColor: "bg-indigo-500/10 text-indigo-700 border-indigo-500/20",
      status: "Tiers | Overrides | Campaigns"
    },
    {
      title: "Alerts & Thresholds",
      description: "System-wide default low-stock triggers with item-level fallbacks and category-gated expiry lead time alerts.",
      href: "/settings/alerts",
      icon: <Bell className="h-6 w-6 text-amber-600" />,
      badge: "Automated Triggers",
      badgeColor: "bg-amber-500/10 text-amber-700 border-amber-500/20",
      status: "Low-Stock & Expiry Windows"
    },
    {
      title: "Deployment & Vertical Setup",
      description: "Super Admin deployment wizard to select business vertical (Pharmacy, Ayurvedic, Cafe, Grocery, Hardware, Electronics) and manage Unit Master.",
      href: "/setup-wizard",
      icon: <Layers className="h-6 w-6 text-purple-600" />,
      badge: "Super Admin",
      badgeColor: "bg-purple-500/10 text-purple-700 border-purple-500/20",
      status: "6 Business Types | Unit Master"
    },
    {
      title: "Category & Attribute Builder",
      description: "Vertical merchandise profiles with dynamic EAV schema builder.",
      href: "/settings/categories",
      icon: <Sliders className="h-6 w-6 text-rose-600" />,
      badge: `${categoriesCount} Verticals | ${attributesCount} Attributes`,
      badgeColor: "bg-rose-500/10 text-rose-700 border-rose-500/20",
      status: "Batch, Variant & Serial Toggles"
    },
    {
      title: "Product Master Catalog",
      description: "Adaptive item entry form dynamically rendering fields tailored to each category's vertical profile.",
      href: "/items-setup",
      icon: <Package className="h-6 w-6 text-cyan-600" />,
      badge: "Universal Catalog",
      badgeColor: "bg-cyan-500/10 text-cyan-700 border-cyan-500/20",
      status: "Adaptive Form & Variant Matrix"
    },
    {
      title: "Production Reset & Deployment",
      description: "Flush test transactions, reset document counters to 1, and make database pristine for client production delivery.",
      href: "/settings/production-reset",
      icon: <Archive className="h-6 w-6 text-rose-600" />,
      badge: "Admin Protected",
      badgeColor: "bg-rose-500/10 text-rose-700 border-rose-500/20",
      status: "Pre-Reset Backup & Dry-Run Guard"
    },
  ];

  return (
    <div className="space-y-6">
      {/* Overview Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {sections.map((sec) => (
          <Card key={sec.href} className="border shadow-sm hover:shadow-md transition-all flex flex-col justify-between group">
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between gap-2">
                <div className="p-2.5 rounded-lg bg-muted/60 group-hover:bg-primary/10 transition-colors">
                  {sec.icon}
                </div>
                <Badge variant="outline" className={`text-xs font-semibold ${sec.badgeColor}`}>
                  {sec.badge}
                </Badge>
              </div>
              <CardTitle className="text-lg font-bold pt-2">{sec.title}</CardTitle>
              <CardDescription className="text-xs line-clamp-2">
                {sec.description}
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-0 space-y-4">
              <div className="text-xs text-muted-foreground font-mono bg-muted/40 px-2.5 py-1.5 rounded">
                {sec.status}
              </div>
              <Link href={sec.href} className="block">
                <Button variant="outline" size="sm" className="w-full justify-between group-hover:border-primary/40 group-hover:text-primary">
                  <span>Manage {sec.title.split(' ')[0]}</span>
                  <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
                </Button>
              </Link>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Reset Transactions (admin only) */}
      {hasPermission('production_reset', 'execute') && <ResetTransactionsCard />}

      {/* Information Box */}
      <div className="rounded-lg border bg-gradient-to-r from-muted/30 to-muted/10 p-4 flex items-center justify-between text-xs text-muted-foreground">
        <div className="flex items-center gap-2">
          <Info className="h-4 w-4 text-primary shrink-0" />
          <span>
            <strong>Phase 3 Architecture:</strong> All settings modules are wired directly to verified backend services with client and server permission checks.
          </span>
        </div>
        <Badge variant="secondary" className="text-[11px] font-mono">
          Phase 3 — Group 1 Complete
        </Badge>
      </div>
    </div>
  );
}
