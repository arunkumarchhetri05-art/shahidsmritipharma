"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { 
  LayoutDashboard, 
  ClipboardList, 
  FileBarChart, 
  Warehouse, 
  MapPin, 
  Truck, 
  FileText, 
  ShoppingCart, 
  Users, 
  Building, 
  HandCoins, 
  Activity, 
  DatabaseBackup, 
  Plug, 
  FileCode, 
  BarChart3, 
  Calendar, 
  ListChecks, 
  PackageCheck, 
  UserCheck, 
  FileSpreadsheet, 
  Settings,
  Receipt,
  Tags,
  FileBarChartIcon,
  CalendarClock,
  Sparkles,
  ChevronDown,
  ChevronRight,
  Landmark,
  BookOpen,
  Scale,
  TrendingUp,
  Layers,
  FileCheck,
  Sliders
} from "lucide-react";
import { useLanguage } from "@/hooks/use-language";
import { useAuth } from "@/hooks/use-auth";
import type { Role } from "@/lib/auth-permissions";
import { useSidebar } from "@/components/ui/sidebar";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

export interface NavItemConfig {
  key: string;
  label: string;
  href: string;
  icon: React.ReactNode;
  module?: 'inventory' | 'sales' | 'purchases' | 'reports' | 'settings' | 'users';
  action?: 'view' | 'create' | 'edit' | 'delete';
  roles?: Role[];
  children?: Array<{
    key: string;
    label: string;
    href: string;
    icon: React.ReactNode;
  }>;
}

export interface MenuGroupConfig {
  id: string;
  title?: string; // Optional for Dashboard
  items: NavItemConfig[];
}

export function SidebarNav() {
  const pathname = usePathname();
  const { t } = useLanguage();
  const { role, hasPermission } = useAuth();
  
  // Safe use of sidebar context
  let isCollapsed = false;
  try {
    const sidebar = useSidebar();
    isCollapsed = sidebar.state === "collapsed";
  } catch {
    isCollapsed = false;
  }

  const [isAccountingOpen, setIsAccountingOpen] = useState(true);

  // Helper to get localized label with explicit fallback
  const getItemLabel = (key: string, defaultLabel: string): string => {
    try {
      const translated = t(key);
      if (!translated || translated === key) {
        return defaultLabel;
      }
      return translated;
    } catch {
      return defaultLabel;
    }
  };

  // 8 Logical Business Categories
  const menuGroups: MenuGroupConfig[] = useMemo(() => [
    // 1. DASHBOARD
    {
      id: "dashboard",
      items: [
        {
          key: "dashboard",
          label: getItemLabel("dashboard", "Dashboard"),
          href: "/",
          icon: <LayoutDashboard className="h-4 w-4 shrink-0" />
        }
      ]
    },

    // 2. SETUP
    {
      id: "setup",
      title: "SETUP",
      items: [
        {
          key: "settings",
          label: getItemLabel("settings", "Settings Hub"),
          href: "/settings",
          icon: <Settings className="h-4 w-4 shrink-0" />,
          module: "settings"
        },
        {
          key: "company_setup",
          label: getItemLabel("company_setup", "Company Setup"),
          href: "/company-setup",
          icon: <Building className="h-4 w-4 shrink-0" />,
          module: "settings"
        },
        {
          key: "category_builder",
          label: getItemLabel("category_builder", "Category Builder"),
          href: "/category-builder",
          icon: <Sliders className="h-4 w-4 shrink-0" />,
          module: "settings"
        },
        {
          key: "items_setup",
          label: getItemLabel("items_setup", "Items Setup"),
          href: "/items-setup",
          icon: <ClipboardList className="h-4 w-4 shrink-0" />,
          module: "inventory"
        },
        {
          key: "locations",
          label: getItemLabel("locations", "Locations"),
          href: "/locations",
          icon: <MapPin className="h-4 w-4 shrink-0" />,
          module: "settings"
        },
        {
          key: "users",
          label: getItemLabel("users", "Users"),
          href: "/users",
          icon: <Users className="h-4 w-4 shrink-0" />,
          module: "users"
        },
        {
          key: "tax_configurations",
          label: getItemLabel("tax_configurations", "Tax Configurations"),
          href: "/tax-configurations",
          icon: <Receipt className="h-4 w-4 shrink-0" />,
          module: "settings"
        },
        {
          key: "tax_categories",
          label: getItemLabel("tax_categories", "Tax Categories"),
          href: "/tax-categories",
          icon: <Tags className="h-4 w-4 shrink-0" />,
          module: "settings"
        }
      ]
    },

    // 3. INVENTORY
    {
      id: "inventory",
      title: "INVENTORY",
      items: [
        {
          key: "opening_stock",
          label: getItemLabel("opening_stock", "Opening Stock"),
          href: "/opening-stock",
          icon: <FileBarChart className="h-4 w-4 shrink-0" />,
          module: "inventory"
        },
        {
          key: "batch_inventory",
          label: getItemLabel("batch_inventory", "Batch Inventory"),
          href: "/batch-inventory",
          icon: <Warehouse className="h-4 w-4 shrink-0" />,
          module: "inventory"
        },
        {
          key: "inventory_analysis",
          label: getItemLabel("inventory_analysis", "Inventory Analysis"),
          href: "/inventory-analysis",
          icon: <BarChart3 className="h-4 w-4 shrink-0" />,
          module: "inventory"
        },
        {
          key: "seasonal_adjustments",
          label: getItemLabel("seasonal_adjustments", "Seasonal Adjustments"),
          href: "/seasonal-adjustments",
          icon: <Calendar className="h-4 w-4 shrink-0" />,
          module: "inventory"
        },
        {
          key: "expiry_management",
          label: getItemLabel("expiry_management", "Expiry Management"),
          href: "/expiry-management",
          icon: <CalendarClock className="h-4 w-4 shrink-0" />,
          module: "inventory"
        }
      ]
    },

    // 4. PURCHASE
    {
      id: "purchase",
      title: "PURCHASE",
      items: [
        {
          key: "purchase_entry",
          label: getItemLabel("purchase_entry", "Purchase Entry"),
          href: "/purchase-order",
          icon: <Truck className="h-4 w-4 shrink-0" />,
          module: "purchases"
        },
        {
          key: "purchase_orders",
          label: getItemLabel("purchase_orders", "Purchase History"),
          href: "/purchase-history",
          icon: <FileText className="h-4 w-4 shrink-0" />,
          module: "purchases"
        },

        {
          key: "suppliers",
          label: getItemLabel("suppliers", "Suppliers"),
          href: "/suppliers",
          icon: <Users className="h-4 w-4 shrink-0" />,
          module: "purchases"
        },
        {
          key: "supplier_management",
          label: getItemLabel("supplier_management", "Supplier Management"),
          href: "/supplier-management",
          icon: <Building className="h-4 w-4 shrink-0" />,
          module: "purchases"
        },
        {
          key: "purchase_requisitions",
          label: getItemLabel("purchase_requisitions", "Purchase Requisitions"),
          href: "/purchase-requisitions",
          icon: <ListChecks className="h-4 w-4 shrink-0" />,
          module: "purchases"
        },
        {
          key: "grn_manager",
          label: getItemLabel("grn_manager", "GRN Manager"),
          href: "/grn-manager",
          icon: <PackageCheck className="h-4 w-4 shrink-0" />,
          module: "purchases"
        }
      ]
    },

    // 5. SALES
    {
      id: "sales",
      title: "SALES",
      items: [
        {
          key: "sales_order",
          label: getItemLabel("sales_order", "Sales Order"),
          href: "/sales",
          icon: <ShoppingCart className="h-4 w-4 shrink-0" />,
          module: "sales"
        },
        {
          key: "sales_history",
          label: getItemLabel("sales_history", "Sales History"),
          href: "/sales-history",
          icon: <FileText className="h-4 w-4 shrink-0" />,
          module: "sales"
        },
        {
          key: "customers",
          label: getItemLabel("customers", "Customers"),
          href: "/customers",
          icon: <Users className="h-4 w-4 shrink-0" />,
          module: "sales"
        },
        {
          key: "customer_management",
          label: getItemLabel("customer_management", "Customer Management"),
          href: "/customer-management",
          icon: <UserCheck className="h-4 w-4 shrink-0" />,
          module: "sales"
        },
        {
          key: "quotations",
          label: getItemLabel("quotations", "Quotations"),
          href: "/quotations",
          icon: <FileSpreadsheet className="h-4 w-4 shrink-0" />,
          module: "sales"
        }
      ]
    },

    // 6. ACCOUNTING
    {
      id: "accounting",
      title: "ACCOUNTING",
      items: [
        {
          key: "accounting_section",
          label: "Accounting Section",
          href: "/accounts",
          icon: <Landmark className="h-4 w-4 shrink-0" />,
          module: "reports",
          children: [
            { key: "chart_of_accounts", label: "Chart of Account", href: "/accounts/chart-of-accounts", icon: <Layers className="h-4 w-4" /> },
            { key: "voucher_entry", label: "Voucher Entry", href: "/accounts/voucher-entry", icon: <BookOpen className="h-4 w-4" /> },
            { key: "voucher_listing", label: "Voucher Listing", href: "/accounts/vouchers", icon: <FileCheck className="h-4 w-4" /> },
            { key: "ledger", label: "Ledger", href: "/accounts/ledger", icon: <FileText className="h-4 w-4" /> },
            { key: "trial_balance", label: "Trial Balance", href: "/accounts/trial-balance", icon: <Scale className="h-4 w-4" /> },
            { key: "profit_loss", label: "Profit & Loss", href: "/accounts/profit-loss", icon: <TrendingUp className="h-4 w-4" /> },
            { key: "balance_sheet", label: "Balance Sheet", href: "/accounts/balance-sheet", icon: <Landmark className="h-4 w-4" /> },
          ]
        },
        {
          key: "accounts_receivable",
          label: getItemLabel("accounts_receivable", "Accounts Receivable"),
          href: "/accounts/receivable",
          icon: <HandCoins className="h-4 w-4 shrink-0" />,
          module: "reports"
        },
        {
          key: "accounts_payable",
          label: getItemLabel("accounts_payable", "Accounts Payable"),
          href: "/accounts/payable",
          icon: <HandCoins className="h-4 w-4 shrink-0" />,
          module: "reports"
        },
        {
          key: "tax_reports",
          label: getItemLabel("tax_reports", "Tax Reports"),
          href: "/tax-reports",
          icon: <FileBarChartIcon className="h-4 w-4 shrink-0" />,
          module: "reports"
        },
        {
          key: "reports",
          label: getItemLabel("reports", "Reports"),
          href: "/reports",
          icon: <FileBarChart className="h-4 w-4 shrink-0" />,
          module: "reports"
        }
      ]
    },

    // 7. ADMINISTRATION
    {
      id: "administration",
      title: "ADMINISTRATION",
      items: [
        {
          key: "audit_trail",
          label: getItemLabel("audit_trail", "Audit Trail"),
          href: "/audit-trail",
          icon: <Activity className="h-4 w-4 shrink-0" />,
          roles: ['admin', 'manager']
        },
        {
          key: "backup",
          label: getItemLabel("backup", "Backup"),
          href: "/backup",
          icon: <DatabaseBackup className="h-4 w-4 shrink-0" />,
          roles: ['admin', 'manager']
        },
        {
          key: "api_integrations",
          label: getItemLabel("api_integrations", "API Integrations"),
          href: "/api-integrations",
          icon: <Plug className="h-4 w-4 shrink-0" />,
          roles: ['admin', 'manager']
        },
        {
          key: "edi_manager",
          label: getItemLabel("edi_manager", "EDI Manager"),
          href: "/edi-manager",
          icon: <FileCode className="h-4 w-4 shrink-0" />,
          roles: ['admin', 'manager']
        }
      ]
    },

    // 8. AI
    {
      id: "ai",
      title: "AI",
      items: [
        {
          key: "ai_suggester",
          label: getItemLabel("ai_suggester", "AI Suggester"),
          href: "/suggest",
          icon: <Sparkles className="h-4 w-4 shrink-0" />
        }
      ]
    }
  ], [t]);

  // Check role-based permission for a specific item
  const canViewItem = (item: NavItemConfig): boolean => {
    if (role === 'admin') return true;
    if (item.roles && !item.roles.includes(role)) return false;
    if (item.module) {
      return hasPermission(item.module, item.action || 'view');
    }
    return true;
  };

  // Precise active route checker (avoids /purchase-order matching /purchase-orders)
  const isRouteActive = (href: string): boolean => {
    if (href === "/") return pathname === "/";
    if (pathname === href) return true;
    return pathname.startsWith(`${href}/`);
  };

  const isAccountingSubActive = pathname.startsWith("/accounts") && 
    !pathname.includes("/receivable") && 
    !pathname.includes("/payable");

  return (
    <aside 
      data-state={isCollapsed ? "collapsed" : "expanded"}
      className={cn(
        "h-screen flex flex-col border-r border-border/40 bg-background/95 backdrop-blur transition-all duration-300 select-none shrink-0",
        isCollapsed ? "w-16" : "w-64"
      )}
    >
      {/* Brand Header */}
      <div className={cn(
        "flex items-center gap-3 p-3 border-b border-border/40 bg-muted/20 shrink-0",
        isCollapsed ? "justify-center px-2" : "px-4"
      )}>
        <Link href="/" className="flex items-center gap-3 overflow-hidden group">
          <div className="relative h-10 w-10 shrink-0 rounded-xl overflow-hidden border border-emerald-500/25 bg-white p-0.5 shadow-xs transition-transform group-hover:scale-105">
            <Image
              src="/logo.png"
              alt="Shahid Smriti Ayurveda Logo"
              width={40}
              height={40}
              className="h-full w-full object-contain"
              priority
            />
          </div>
          {!isCollapsed && (
            <div className="flex flex-col min-w-0">
              <span className="font-bold text-xs tracking-tight text-foreground truncate group-hover:text-primary transition-colors">
                शहिद स्मृती आयुर्वेद
              </span>
              <span className="text-[10px] text-muted-foreground truncate font-medium">
                ePharmacy POS
              </span>
            </div>
          )}
        </Link>
      </div>

      <nav className="flex-1 overflow-y-auto overflow-x-hidden p-2 space-y-3 scrollbar-thin">
        {menuGroups.map((group) => {
          const visibleItems = group.items.filter(canViewItem);
          if (visibleItems.length === 0) return null;

          return (
            <div key={group.id} className="space-y-1">
              {/* Category Header */}
              {group.title && (
                isCollapsed ? (
                  <div className="w-8 mx-auto my-2.5 border-t border-border/50" />
                ) : (
                  <div className="px-3 pt-3 pb-1 text-[11px] font-bold text-muted-foreground/60 uppercase tracking-wider">
                    {group.title}
                  </div>
                )
              )}

              {/* Category Items */}
              <div className="space-y-0.5">
                {visibleItems.map((item) => {
                  // If item has children (like Accounting Section)
                  if (item.children && item.children.length > 0) {
                    if (isCollapsed) {
                      return (
                        <Tooltip key={item.key}>
                          <TooltipTrigger asChild>
                            <Link
                              href="/accounts/chart-of-accounts"
                              className={cn(
                                "flex items-center justify-center h-9 w-9 mx-auto rounded-lg transition-colors",
                                isAccountingSubActive 
                                  ? "bg-primary text-primary-foreground font-semibold shadow-xs" 
                                  : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                              )}
                            >
                              {item.icon}
                              <span className="sr-only">{item.label}</span>
                            </Link>
                          </TooltipTrigger>
                          <TooltipContent side="right" className="font-medium">
                            {item.label}
                          </TooltipContent>
                        </Tooltip>
                      );
                    }

                    return (
                      <div key={item.key} className="pt-0.5">
                        <button
                          type="button"
                          onClick={() => setIsAccountingOpen(!isAccountingOpen)}
                          className={cn(
                            "w-full flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                            isAccountingSubActive 
                              ? "bg-primary/10 text-primary font-semibold" 
                              : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
                          )}
                        >
                          <div className="flex items-center gap-2.5">
                            {item.icon}
                            <span className="text-sm font-medium">{item.label}</span>
                          </div>
                          {isAccountingOpen ? (
                            <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
                          ) : (
                            <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
                          )}
                        </button>

                        {isAccountingOpen && (
                          <div className="ml-4 mt-1 pl-2 border-l border-primary/20 space-y-0.5">
                            {item.children.map((child) => {
                              const isChildActive = pathname === child.href;
                              return (
                                <Link
                                  key={child.key}
                                  href={child.href}
                                  className={cn(
                                    "flex items-center gap-2 rounded-md px-2 py-1.5 text-xs font-medium transition-colors",
                                    isChildActive
                                      ? "bg-accent text-primary font-semibold shadow-xs"
                                      : "text-muted-foreground hover:bg-muted/40 hover:text-foreground"
                                  )}
                                >
                                  {child.icon}
                                  <span>{child.label}</span>
                                </Link>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  }

                  // Normal Menu Item
                  const isActive = isRouteActive(item.href);

                  if (isCollapsed) {
                    return (
                      <Tooltip key={item.key}>
                        <TooltipTrigger asChild>
                          <Link
                            href={item.href}
                            className={cn(
                              "flex items-center justify-center h-9 w-9 mx-auto rounded-lg transition-colors",
                              isActive
                                ? "bg-primary text-primary-foreground font-semibold shadow-xs"
                                : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                            )}
                          >
                            {item.icon}
                            <span className="sr-only">{item.label}</span>
                          </Link>
                        </TooltipTrigger>
                        <TooltipContent side="right" className="font-medium">
                          {item.label}
                        </TooltipContent>
                      </Tooltip>
                    );
                  }

                  return (
                    <Link
                      key={item.key}
                      href={item.href}
                      className={cn(
                        "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                        isActive
                          ? "bg-accent text-primary font-semibold shadow-xs"
                          : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
                      )}
                    >
                      {item.icon}
                      <span className="truncate">{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>
    </aside>
  );
}