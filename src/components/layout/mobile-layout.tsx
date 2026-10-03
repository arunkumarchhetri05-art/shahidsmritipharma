'use client';

import { useState, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { 
  Home, 
  Package, 
  ShoppingCart, 
  Truck, 
  Users, 
  FileBarChart, 
  FileText, 
  Menu,
  Building,
  ClipboardList,
  Warehouse,
  MapPin,
  HandCoins,
  Activity,
  DatabaseBackup,
  Plug,
  FileCode
} from 'lucide-react';
import { useLanguage } from '@/hooks/use-language';
import { CompanyLogo } from '@/components/logo';
import { useAppData } from '@/hooks/use-app-data';
import Link from 'next/link';

const mobileNavItems = [
  { key: "dashboard", href: "/", icon: <Home /> },
  { key: "company_setup", href: "/company-setup", icon: <Building /> },
  { key: "items_setup", href: "/items-setup", icon: <ClipboardList /> },
  { key: "opening_stock", href: "/opening-stock", icon: <Package /> },
  { key: "batch_inventory", href: "/batch-inventory", icon: <Warehouse /> },
  { key: "locations", href: "/locations", icon: <MapPin /> },
  { key: "purchase_order", href: "/purchase-order", icon: <Truck /> },
  { key: "purchase_history", href: "/purchase-history", icon: <FileText /> },
  { key: "stock_order", href: "/inventory", icon: <Warehouse /> },
  { key: "sales_order", href: "/sales", icon: <ShoppingCart /> },
  { key: "sales_history", href: "/sales-history", icon: <FileText /> },
  { key: "suppliers", href: "/suppliers", icon: <Users /> },
  { key: "customers", href: "/customers", icon: <Users /> },
  { key: "users", href: "/users", icon: <Users /> },
  { key: "accounts_receivable", href: "/accounts/receivable", icon: <HandCoins /> },
  { key: "accounts_payable", href: "/accounts/payable", icon: <HandCoins /> },
  { key: "audit_trail", href: "/audit-trail", icon: <Activity /> },
  { key: "backup", href: "/backup", icon: <DatabaseBackup /> },
  { key: "api_integrations", href: "/api-integrations", icon: <Plug /> },
  { key: "edi_manager", href: "/edi-manager", icon: <FileCode /> },
  { key: "reports", href: "/reports", icon: <FileBarChart /> },
];

export function MobileLayout({ children }: { children: React.ReactNode }) {
  const { t } = useLanguage();
  const { companyInfo } = useAppData();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  // Close the mobile menu when the route changes
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  return (
    <div className="flex flex-col min-h-screen">
      {/* Mobile Header */}
      <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur">
        <div className="flex items-center justify-between p-4">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8">
              <CompanyLogo logoUrl={companyInfo?.logo} />
            </div>
            <span className="text-lg font-bold">{companyInfo?.name || t('app_name')}</span>
          </div>
          
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon">
                <Menu className="h-6 w-6" />
                <span className="sr-only">Toggle menu</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-64 p-0">
              <div className="flex h-full flex-col">
                <div className="border-b p-4">
                  <div className="flex items-center gap-2">
                    <div className="h-8 w-8">
                      <CompanyLogo logoUrl={companyInfo?.logo} />
                    </div>
                    <span className="text-lg font-bold">{companyInfo?.name || t('app_name')}</span>
                  </div>
                </div>
                
                <nav className="flex-1 overflow-y-auto py-4">
                  <ul className="space-y-1 px-2">
                    {mobileNavItems.map((item) => (
                      <li key={item.key}>
                        <Link
                          href={item.href}
                          className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                            pathname === item.href
                              ? "bg-primary text-primary-foreground"
                              : "text-muted-foreground hover:bg-muted"
                          }`}
                        >
                          {item.icon}
                          {t(item.key)}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </nav>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 p-4 pb-20">
        {children}
      </main>

      {/* Mobile Navigation Bar */}
      <nav className="fixed bottom-0 left-0 right-0 border-t bg-background md:hidden">
        <div className="grid grid-cols-5 gap-1 p-2">
          <Link
            href="/"
            className={`flex flex-col items-center justify-center gap-1 p-2 rounded-lg ${
              pathname === "/"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground"
            }`}
          >
            <Home className="h-5 w-5" />
            <span className="text-xs">{t('dashboard')}</span>
          </Link>
          
          <Link
            href="/sales"
            className={`flex flex-col items-center justify-center gap-1 p-2 rounded-lg ${
              pathname === "/sales"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground"
            }`}
          >
            <ShoppingCart className="h-5 w-5" />
            <span className="text-xs">{t('sales')}</span>
          </Link>
          
          <Link
            href="/inventory"
            className={`flex flex-col items-center justify-center gap-1 p-2 rounded-lg ${
              pathname === "/inventory"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground"
            }`}
          >
            <Package className="h-5 w-5" />
            <span className="text-xs">{t('inventory')}</span>
          </Link>
          
          <Link
            href="/purchase-order"
            className={`flex flex-col items-center justify-center gap-1 p-2 rounded-lg ${
              pathname === "/purchase-order"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground"
            }`}
          >
            <Truck className="h-5 w-5" />
            <span className="text-xs">{t('purchase_order')}</span>
          </Link>
          
          <Link
            href="/reports"
            className={`flex flex-col items-center justify-center gap-1 p-2 rounded-lg ${
              pathname === "/reports"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground"
            }`}
          >
            <FileBarChart className="h-5 w-5" />
            <span className="text-xs">{t('reports')}</span>
          </Link>
        </div>
      </nav>
    </div>
  );
}