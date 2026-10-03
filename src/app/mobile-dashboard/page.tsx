'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { 
  Package, 
  ShoppingCart, 
  Truck, 
  FileBarChart,
  Plus,
  TrendingUp,
  AlertTriangle
} from 'lucide-react';
import { useLanguage } from '@/hooks/use-language';
import Link from 'next/link';

export default function MobileDashboard() {
  const { t } = useLanguage();
  
  // Mock data for demonstration
  const stats = [
    { title: t('total_revenue_today'), value: 'Rs. 12,500', change: '+12%', icon: <TrendingUp className="h-4 w-4" /> },
    { title: t('sales_invoices_today'), value: '24', change: '+8%', icon: <ShoppingCart className="h-4 w-4" /> },
    { title: t('low_stock_items'), value: '3', change: '-2', icon: <AlertTriangle className="h-4 w-4" /> },
  ];
  
  const quickActions = [
    { title: t('new_sale'), href: '/sales', icon: <ShoppingCart className="h-6 w-6" />, color: 'bg-blue-500' },
    { title: t('purchase_order'), href: '/purchase-order', icon: <Truck className="h-6 w-6" />, color: 'bg-green-500' },
    { title: t('inventory'), href: '/inventory', icon: <Package className="h-6 w-6" />, color: 'bg-purple-500' },
    { title: t('reports'), href: '/reports', icon: <FileBarChart className="h-6 w-6" />, color: 'bg-orange-500' },
  ];
  
  return (
    <div className="space-y-6">
      <div className="text-center py-4">
        <h1 className="text-2xl font-bold">{t('dashboard')}</h1>
        <p className="text-muted-foreground">{t('dashboard_subtitle')}</p>
      </div>
      
      {/* Stats Cards */}
      <div className="grid grid-cols-1 gap-4">
        {stats.map((stat, index) => (
          <Card key={index}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
              {stat.icon}
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stat.value}</div>
              <p className="text-xs text-muted-foreground">{stat.change}</p>
            </CardContent>
          </Card>
        ))}
      </div>
      
      {/* Quick Actions */}
      <div className="space-y-4">
        <h2 className="text-lg font-semibold">{t('quick_actions')}</h2>
        <div className="grid grid-cols-2 gap-4">
          {quickActions.map((action, index) => (
            <Link key={index} href={action.href}>
              <Card className="hover:bg-muted transition-colors cursor-pointer">
                <CardContent className="flex flex-col items-center justify-center p-6 space-y-2">
                  <div className={`${action.color} p-3 rounded-full text-white`}>
                    {action.icon}
                  </div>
                  <span className="text-sm font-medium text-center">{action.title}</span>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </div>
      
      {/* Recent Activity */}
      <div className="space-y-4">
        <h2 className="text-lg font-semibold">{t('recent_activity')}</h2>
        <Card>
          <CardContent className="p-0">
            <div className="divide-y">
              {[1, 2, 3].map((item) => (
                <div key={item} className="p-4 flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="bg-muted p-2 rounded-full">
                      <ShoppingCart className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-sm font-medium">INV-2023-{item.toString().padStart(3, '0')}</p>
                      <p className="text-xs text-muted-foreground">2 hours ago</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-medium">Rs. 2,500</p>
                    <p className="text-xs text-muted-foreground">Cash</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}