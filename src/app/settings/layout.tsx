"use client";

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  Building, 
  Receipt, 
  Users, 
  MapPin, 
  Sliders, 
  LayoutDashboard, 
  Package,
  Settings as SettingsIcon,
  ShieldAlert,
  Calendar,
  Hash,
  Tag,
  Bell,
  Archive
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '@/hooks/use-auth';
import { Badge } from '@/components/ui/badge';

interface SettingsTab {
  label: string;
  href: string;
  icon: React.ReactNode;
  exact?: boolean;
}

const SETTINGS_TABS: SettingsTab[] = [
  { label: 'Overview Hub', href: '/settings', icon: <LayoutDashboard className="h-4 w-4" />, exact: true },
  { label: 'Company Profile', href: '/settings/company', icon: <Building className="h-4 w-4" /> },
  { label: 'Tax & VAT', href: '/settings/tax', icon: <Receipt className="h-4 w-4" /> },
  { label: 'Document Numbering', href: '/settings/numbering', icon: <Hash className="h-4 w-4" /> },
  { label: 'Pricing & Discounts', href: '/settings/pricing', icon: <Tag className="h-4 w-4" /> },
  { label: 'Alerts & Thresholds', href: '/settings/alerts', icon: <Bell className="h-4 w-4" /> },
  { label: 'Users & Roles', href: '/settings/users', icon: <Users className="h-4 w-4" /> },
  { label: 'Branches / Locations', href: '/settings/locations', icon: <MapPin className="h-4 w-4" /> },
  { label: 'Fiscal Year & Lock', href: '/settings/fiscal-year', icon: <Calendar className="h-4 w-4" /> },
  { label: 'Category Builder', href: '/settings/categories', icon: <Sliders className="h-4 w-4" /> },
  { label: 'Product Master', href: '/items-setup', icon: <Package className="h-4 w-4" /> },
  { label: 'Production Reset', href: '/settings/production-reset', icon: <Archive className="h-4 w-4" /> },
];

export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { role, hasPermission } = useAuth();
  const canViewSettings = hasPermission('settings', 'view');

  return (
    <div className="flex-1 space-y-6 p-4 md:p-8 pt-6">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b pb-5">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
              <SettingsIcon className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-3xl font-extrabold tracking-tight">System Settings & Setup</h1>
              <p className="text-sm text-muted-foreground mt-0.5">
                Centralized management for company identity, taxation, team access, and vertical retail configurations.
              </p>
            </div>
          </div>
        </div>

        {/* Role status badge */}
        <div className="flex items-center gap-2">
          {!canViewSettings ? (
            <Badge variant="outline" className="text-amber-700 bg-amber-50 border-amber-500/30 flex items-center gap-1">
              <ShieldAlert className="h-3.5 w-3.5" />
              <span>Restricted Access ({role.toUpperCase()})</span>
            </Badge>
          ) : (
            <Badge variant="secondary" className="font-mono text-xs">
              Role: {role.toUpperCase()}
            </Badge>
          )}
        </div>
      </div>

      {/* Persistent Settings Navigation Sub-Bar */}
      <div className="border-b bg-muted/20 -mx-4 md:-mx-8 px-4 md:px-8">
        <nav className="flex space-x-2 overflow-x-auto py-2">
          {SETTINGS_TABS.map((tab) => {
            const isActive = tab.exact 
              ? pathname === tab.href 
              : pathname === tab.href || pathname.startsWith(tab.href + '/');

            return (
              <Link
                key={tab.href}
                href={tab.href}
                className={cn(
                  "flex items-center gap-2 px-3.5 py-2 rounded-md text-xs font-semibold whitespace-nowrap transition-colors",
                  isActive
                    ? "bg-background text-primary shadow-sm border border-border/60"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Main Content Pane */}
      <div>{children}</div>
    </div>
  );
}
